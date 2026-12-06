import { test, expect } from 'bun:test'
import { Database } from 'bun:sqlite'
import { readFileSync } from 'node:fs'
import { AGENTS, PILOT_AGENTS, SERVICES, HEALTH, STALE_MS, healthChecks, nativeHealth, publicStatus, parseHeartbeat, saveChecks } from './model.js'
import { handle, probe, scheduled } from './worker.js'
import { targets } from './config.js'

test('cloud targets come only from explicit deployment settings', () => {
  expect(targets({})).toEqual({ website: null, api: null, dedicated: null })
  expect(targets({ WEBSITE_URL: 'https://web.example.invalid', API_HEALTH_URL: 'https://api.example.invalid:8443/health',
    SECONDARY_HEALTH_URL: 'https://backup.example.invalid/health' })).toEqual({
    website: 'https://web.example.invalid/', api: 'https://api.example.invalid:8443/health', dedicated: 'https://backup.example.invalid/health',
  })
  for (const url of ['http://example.invalid', 'javascript:alert(1)', 'https://token@example.invalid',
    'https://example.invalid/#fragment', 'https://example.invalid:bad', 'https://example.invalid/\n', {}]) {
    expect(targets({ API_HEALTH_URL: url }).api).toBeNull()
  }
})

function database() {
  const sqlite = new Database(':memory:')
  sqlite.exec(readFileSync(new URL('./migrations/0001_status.sql', import.meta.url), 'utf8'))
  return {
    prepare(sql) {
      const statement = { args: [], bind(...args) { this.args = args; return this },
        async all() { return { results: sqlite.query(sql).all(...this.args) } },
        async run() { return sqlite.query(sql).run(...this.args) } }
      return statement
    },
    async batch(statements) { for (const s of statements) await s.run() },
  }
}
const now = 1791400000000
const heartbeat = () => ({ sent_at: now, agents: Object.fromEntries(AGENTS.map(id => [id, 'operational'])) })

test('never reports green before measurements or after their freshness window', () => {
  expect(publicStatus([], now).overall).toBe('unknown')
  const rows = SERVICES.map(s => ({ id: s.id, state: 'operational', checked_at: now }))
  expect(publicStatus(rows, now + STALE_MS - 1).overall).toBe('operational')
  expect(publicStatus(rows, now + STALE_MS).services.every(s => s.state === 'unknown')).toBe(true)
  expect(publicStatus(rows, now - 16000).overall).toBe('unknown')
})

test('previous connection failure is visible but does not mark active services down', () => {
  const rows = SERVICES.map(s => ({ id: s.id, state: s.required === false ? 'outage' : 'operational', checked_at: now }))
  const status = publicStatus(rows, now)
  expect(status.overall).toBe('operational')
  expect(status.services.find(s => s.id === 'dedicated').state).toBe('outage')
})

test('HTTP 200 with paused permissions or delayed backup is degraded', () => {
  const checks = healthChecks({ ...HEALTH, permissions: 'paused', backup: 'delayed' }, now)
  expect(checks.find(c => c.id === 'permissions').state).toBe('degraded')
  expect(checks.find(c => c.id === 'backup').state).toBe('degraded')
  expect(healthChecks({ process: 'up' }, now).filter(c => c.state === 'unknown')).toHaveLength(4)
})

test('probe rejects redirects, generic HTML and oversized health; invalidates dependent checks on failure', async () => {
  for (const response of [new Response('oops', { status: 502 }), new Response('', { status: 302 }),
    new Response('<html>Sign in</html>'), new Response('x'.repeat(5000))]) {
    const checks = await probe('api', 'https://example.invalid/health', now, async () => response)
    expect(checks.find(c => c.id === 'api').state).toBe('outage')
    expect(checks.filter(c => c.state === 'unknown')).toHaveLength(4)
  }
  const checks = await probe('website', 'https://example.invalid', now, async () => new Response('<html>Maintenance</html>'))
  expect(checks[0].state).toBe('outage')
})

test('probe preserves explicit port and does not follow redirects', async () => {
  const url = 'https://example.invalid:8443/health'
  const result = await probe('api', url, now, async (target, options) => {
    expect(target).toBe(url); expect(options.redirect).toBe('manual'); expect(options.signal).toBeDefined()
    return Response.json(HEALTH)
  })
  expect(result.every(r => r.state === 'operational')).toBe(true)
})

test('website is not green when its entry bundle is missing or is an HTML fallback', async () => {
  const html = '<div id="root"></div><script type="module" crossorigin src="/assets/app.js"></script>'
  for (const bundle of [new Response('', { status: 404 }), new Response('<html>fallback</html>', { headers: { 'Content-Type': 'text/html' } })]) {
    let calls = 0
    const checks = await probe('website', 'https://example.invalid/', now, async () => ++calls === 1 ? new Response(html) : bundle)
    expect(checks[0].state).toBe('outage')
  }
  const checks = await probe('website', 'https://example.invalid/', now, async url => url.endsWith('/app.js')
    ? new Response('console.log("app")', { headers: { 'Content-Type': 'application/javascript' } }) : new Response(html))
  expect(checks[0].state).toBe('operational')
  let calls = 0
  await probe('website', 'https://example.invalid/', now, async () => { calls++; return new Response(html.replace('/assets/app.js', 'https://other.invalid/assets/app.js')) })
  expect(calls).toBe(1)
})

test('heartbeat rejects future, stale, incomplete and arbitrary service updates', () => {
  for (const body of [null, { ...heartbeat(), sent_at: now - 91000 }, { ...heartbeat(), sent_at: now + 16000 },
    { ...heartbeat(), agents: { api: 'operational' } }, { ...heartbeat(), agents: { ...heartbeat().agents, website: 'operational' } }]) {
    expect(() => parseHeartbeat(body, now)).toThrow()
  }
  expect(parseHeartbeat(heartbeat(), now)).toHaveLength(4)
})

test('heartbeats require a configured secret and cannot inject arbitrary state into storage', async () => {
  const DB = database(), token = 'test-only-'.repeat(5)
  const request = (auth, body) => new Request('https://status.example/api/heartbeat', {
    method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: auth }, body: JSON.stringify(body),
  })
  expect((await handle(request('Bearer '+token, heartbeat()), { DB })).status).toBe(401)
  expect((await handle(request('Bearer wrong', heartbeat()), { DB, HEARTBEAT_TOKEN: token })).status).toBe(401)
  expect((await handle(request('Bearer '+token, { sent_at: Date.now(), agents: { website: 'operational' } }), { DB, HEARTBEAT_TOKEN: token })).status).toBe(400)
  expect((await DB.prepare('SELECT * FROM checks').all()).results).toHaveLength(0)
  const response = await handle(request('Bearer '+token, { ...heartbeat(), sent_at: Date.now() }), { DB, HEARTBEAT_TOKEN: token })
  expect(response.status).toBe(200)
  expect((await DB.prepare('SELECT * FROM checks').all()).results).toHaveLength(4)
})

test('delayed or duplicate measurements cannot overwrite a newer outage or extend freshness', async () => {
  const db = database()
  await saveChecks(db, [{ id: 'watchdog', state: 'operational', checked_at: now }])
  await saveChecks(db, [{ id: 'watchdog', state: 'outage', checked_at: now + 60000 }])
  await saveChecks(db, [{ id: 'watchdog', state: 'operational', checked_at: now }])
  await saveChecks(db, [{ id: 'watchdog', state: 'operational', checked_at: now + 60000 }])
  expect((await db.prepare('SELECT * FROM checks').all()).results[0]).toEqual({ id: 'watchdog', state: 'outage', checked_at: now + 60000 })
  expect((await db.prepare('SELECT * FROM changes').all()).results).toHaveLength(2)
})

test('status is read-only and fails visibly when storage is unavailable', async () => {
  const response = await handle(new Request('https://status.example/api/status'), { DB: { prepare() { throw Error('private internal detail') } } })
  expect(response.status).toBe(503)
  const data = await response.json()
  expect(data.overall).toBe('unknown')
  expect(JSON.stringify(data)).not.toContain('private internal detail')
  expect(response.headers.get('Cache-Control')).toBe('no-store')
})


test('the active dedicated tunnel is required for overall health', () => {
  const rows = SERVICES.map(s => ({ id: s.id, state: s.id === 'tunnel' ? 'outage' : 'operational', checked_at: now }))
  expect(publicStatus(rows, now).overall).toBe('outage')
})


test('missing probe settings replace old green readings with unknown without network requests', async () => {
  const DB = database()
  await saveChecks(DB, SERVICES.map(service => ({ id: service.id, state: 'operational', checked_at: Date.now() - 1000 })))
  await scheduled({ DB }, async () => { throw Error('unconfigured target must not be fetched') })
  const rows = (await DB.prepare('SELECT * FROM checks').all()).results
  for (const id of ['website', 'api', 'permissions', 'audit', 'backup', 'storage', 'dedicated']) {
    expect(rows.find(row => row.id === id).state).toBe('unknown')
  }
  expect(publicStatus(rows, Date.now()).overall).toBe('unknown')
})


test('configured probe settings are used and page links reject scripts and escape HTML attributes', async () => {
  const DB = database(), seen = []
  await scheduled({ DB, API_HEALTH_URL: 'https://api.example.invalid/health' }, async url => {
    seen.push(url)
    return Response.json(HEALTH)
  })
  expect(seen).toEqual(['https://api.example.invalid/health'])
  const rows = (await DB.prepare('SELECT * FROM checks').all()).results
  expect(rows.find(row => row.id === 'api').state).toBe('operational')
  for (const url of [undefined, 'javascript:alert(1)', 'https://user:secret@example.invalid']) {
    const response = await handle(new Request('https://status.example.invalid/'), { WEBSITE_URL: url })
    expect(await response.text()).not.toContain('Open Postern')
  }
  const response = await handle(new Request('https://status.example.invalid/'), { WEBSITE_URL: "https://example.invalid/?a='&b=2" })
  const html = await response.text()
  expect(html).toContain('&amp;b=2')
  expect(html).not.toContain('href="https://example.invalid/?a=\'')
})


const PILOT = { PILOT_WEBSITE_URL: 'https://pilot.example.invalid/', PILOT_ACCOUNTS_HEALTH_URL: 'https://pilot-accounts.example.invalid/health',
  PILOT_API_HEALTH_URL: 'https://pilot-api.example.invalid/health/native' }

test('open pilot rows appear only when configured and never change overall availability', () => {
  const office = SERVICES.filter(s => !s.pilot)
  expect(publicStatus([], now).services.map(s => s.id)).toEqual(office.map(s => s.id))
  expect(targets({ PILOT_ACCOUNTS_HEALTH_URL: PILOT.PILOT_ACCOUNTS_HEALTH_URL })).not.toHaveProperty('pilot-accounts')
  expect(Object.keys(targets(PILOT))).toEqual(['website', 'api', 'dedicated', 'pilot-website', 'pilot-accounts', 'pilot-api'])
  const rows = SERVICES.map(s => ({ id: s.id, state: s.pilot ? 'outage' : 'operational', checked_at: now }))
  const shown = publicStatus(rows, now, true)
  expect(shown.services.filter(s => s.pilot).every(s => s.state === 'outage' && s.required === false)).toBe(true)
  expect(shown.overall).toBe('operational')
  expect(publicStatus(rows, now, false).services.some(s => s.pilot)).toBe(false)
  expect(AGENTS).not.toContain('pilot-guard')
  expect(PILOT_AGENTS).toEqual(['pilot-machine', 'pilot-guard', 'pilot-backup'])
})

test('native health: sign-in needs {status:"ok"}, content needs {ready:true}; Office health is not green for either', async () => {
  expect(nativeHealth('pilot-accounts', { status: 'ok' }, now)).toEqual([{ id: 'pilot-accounts', state: 'operational', checked_at: now }])
  expect(nativeHealth('pilot-api', { ready: true, content: 'synthetic', training: 'protected-history' }, now)[0].state).toBe('operational')
  for (const [id, body] of [['pilot-accounts', { ready: true }], ['pilot-api', { status: 'ok' }], ['pilot-api', { ready: 'true' }],
    ['pilot-api', HEALTH], ['pilot-accounts', HEALTH], ['pilot-api', null]]) expect(() => nativeHealth(id, body, now)).toThrow()
  const probeWith = (id, response) => probe(id, 'https://pilot.example.invalid/health', now, async () => response)
  expect((await probeWith('pilot-api', Response.json({ ready: true })))).toEqual([{ id: 'pilot-api', state: 'operational', checked_at: now }])
  for (const response of [Response.json({ ready: false }, { status: 503 }), Response.json({ ready: false }), new Response('<html>tunnel</html>', { status: 530 }),
    new Response('', { status: 302 }), Response.json(HEALTH)]) {
    expect(await probeWith('pilot-api', response)).toEqual([{ id: 'pilot-api', state: 'outage', checked_at: now }])
  }
  expect((await probeWith('pilot-accounts', Response.json({ status: 'ok' })))[0].state).toBe('operational')
})

test('scheduled checks probe pilot targets only when the pilot is configured', async () => {
  const seen = [], DB = database()
  const html = '<div id="root"></div><script type="module" src="/assets/app.js"></script>'
  const fetcher = async url => {
    seen.push(url)
    if (url.endsWith('/assets/app.js')) return new Response('console.log(1)', { headers: { 'Content-Type': 'text/javascript' } })
    if (url.startsWith('https://pilot.example.invalid')) return new Response(html)
    return Response.json(url.includes('pilot-accounts') ? { status: 'ok' } : { ready: true })
  }
  await scheduled({ DB, PILOT_ACCOUNTS_HEALTH_URL: PILOT.PILOT_ACCOUNTS_HEALTH_URL, PILOT_API_HEALTH_URL: PILOT.PILOT_API_HEALTH_URL }, fetcher)
  expect(seen).toEqual([])
  expect((await DB.prepare("SELECT * FROM checks WHERE id LIKE 'pilot-%'").all()).results).toHaveLength(0)
  await scheduled({ DB, ...PILOT }, fetcher)
  expect(seen.sort()).toEqual(['https://pilot-accounts.example.invalid/health', 'https://pilot-api.example.invalid/health/native',
    'https://pilot.example.invalid/', 'https://pilot.example.invalid/assets/app.js'])
  const rows = (await DB.prepare("SELECT * FROM checks WHERE id LIKE 'pilot-%'").all()).results
  expect(rows.map(r => [r.id, r.state]).sort()).toEqual([['pilot-accounts', 'operational'], ['pilot-api', 'operational'], ['pilot-website', 'operational']])
  const status = await (await handle(new Request('https://status.example/api/status'), { DB, ...PILOT })).json()
  expect(status.services.find(s => s.id === 'pilot-api').state).toBe('operational')
  const office = await (await handle(new Request('https://status.example/api/status'), { DB })).json()
  expect(office.services.some(s => s.pilot)).toBe(false)
  expect(office.changes.some(c => c.service.startsWith('pilot-'))).toBe(false)
  // Value: protects=hidden pilot changes never crowd Office changes out of the 30-row list; fails_when=the list is cut before hidden
  //   services are dropped; why_new=the check above has no Office change to lose; seam=none; no_claim=D1 query plans (bun:sqlite stand-in)
  const left = database(), change = (service, state, at) =>
    left.prepare('INSERT INTO changes(service, state, changed_at) VALUES (?, ?, ?)').bind(service, state, at).run()
  await change('api', 'outage', Date.now() - 60_000)
  for (let i = 0; i < 30; i++) await change('pilot-website', i % 2 ? 'outage' : 'operational', Date.now() - i * 1000)
  const crowded = await (await handle(new Request('https://status.example/api/status'), { DB: left })).json()
  expect(crowded.changes.map(c => c.service)).toEqual(['api'])
})

test('the pilot heartbeat has its own secret and can write only pilot agents', async () => {
  const office = 'office-only-'.repeat(4), pilot = 'pilot-only-'.repeat(4)
  const beat = (path, token, agents) => new Request('https://status.example' + path, { method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + token },
    body: JSON.stringify({ sent_at: Date.now(), agents: Object.fromEntries(agents.map(id => [id, 'operational'])) }) })
  const DB = database(), env = { DB, ...PILOT, HEARTBEAT_TOKEN: office, PILOT_HEARTBEAT_TOKEN: pilot }
  expect((await handle(beat('/api/pilot/heartbeat', office, PILOT_AGENTS), env)).status).toBe(401)
  expect((await handle(beat('/api/heartbeat', pilot, AGENTS), env)).status).toBe(401)
  expect((await handle(beat('/api/pilot/heartbeat', pilot, AGENTS), env)).status).toBe(400)
  expect((await handle(beat('/api/heartbeat', office, PILOT_AGENTS), env)).status).toBe(400)
  expect((await DB.prepare('SELECT * FROM checks').all()).results).toHaveLength(0)
  // Not configured, or sharing the Office secret: the pilot endpoint refuses everything.
  expect((await handle(beat('/api/pilot/heartbeat', pilot, PILOT_AGENTS), { DB, HEARTBEAT_TOKEN: office, PILOT_HEARTBEAT_TOKEN: pilot })).status).toBe(401)
  expect((await handle(beat('/api/pilot/heartbeat', office, PILOT_AGENTS), { ...env, PILOT_HEARTBEAT_TOKEN: office })).status).toBe(401)
  // Value: protects=a configured pilot with no PILOT_HEARTBEAT_TOKEN accepts no heartbeat; fails_when=a missing pilot secret falls back
  //   to an empty or Office secret; why_new=other rows set both secrets; seam=none; no_claim=Cloudflare secret binding (plain env object)
  expect((await handle(beat('/api/pilot/heartbeat', 'undefined', PILOT_AGENTS), { DB, ...PILOT, HEARTBEAT_TOKEN: office })).status).toBe(401)
  expect((await handle(beat('/api/pilot/heartbeat', office, PILOT_AGENTS), { DB, ...PILOT, HEARTBEAT_TOKEN: office })).status).toBe(401)
  expect((await handle(beat('/api/pilot/heartbeat', pilot, PILOT_AGENTS), env)).status).toBe(200)
  const rows = (await DB.prepare('SELECT id FROM checks ORDER BY id').all()).results.map(r => r.id)
  expect(rows).toEqual(['pilot-backup', 'pilot-guard', 'pilot-machine'])
})
