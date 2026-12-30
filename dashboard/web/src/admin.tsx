import { useCallback, useEffect, useRef, useState, type ChangeEvent, type FormEvent } from 'react'
import { PostStatus } from './post-status'
import { PostTitle } from './post-title'
import { AdminVideoPreview } from './admin-video-preview'
import { modules } from './contents'
import { Categories } from './categories'
import { SelfieHistory } from './selfie'
import { api, inline, type AdminHealth, type Post } from './api'
import { moment, when } from './format'
import { Link, navigate } from './routes'
import { Button, Field, ManualCopy, Message, Panel, input, useCopy } from './ui'
import { IconAdmin, IconArchive, IconArrowRight, IconManage, IconNewPost, IconNotOnList, IconPdf, IconReport, IconSearch, IconStaff, IconVideo } from './PosternIcons'

const ACCEPTED = '.pdf,.jpg,.jpeg,.png,.heic,.heif,.mp4'
const pause = (ms: number) => new Promise(resolve => setTimeout(resolve, ms))

const areas = [
  { name: 'Content', icon: IconPdf },
  { name: 'Categories', icon: IconManage },
  { name: 'People & access', icon: IconStaff },
  { name: 'Service', icon: IconAdmin },
] as const

type Area = typeof areas[number]['name']
type ContentView = { kind: 'list' } | { kind: 'post'; id: string; previousId?: string } | { kind: 'create'; source?: Post }

export function Admin({ selfieEnabled = false, onMetadataChanged, onEnrollForPreview }: { selfieEnabled?: boolean; onMetadataChanged?: () => void; onEnrollForPreview?: () => void }) {
  const [posts, setPosts] = useState<Post[] | null>(null)
  const [area, setArea] = useState<Area>('Content')
  const [view, setView] = useState<ContentView>({ kind: 'list' })
  const [search, setSearch] = useState('')
  const [status, setStatus] = useState('all')
  const [archiveOpen, setArchiveOpen] = useState(false)
  const [error, setError] = useState('')
  const focusAfterChange = useRef('')
  const requestNumber = useRef(0)
  const lastResponse = useRef(0)

  const reload = useCallback(async () => {
    const request = ++requestNumber.current
    try {
      const response = await api.adminPosts()
      if (request < lastResponse.current) return
      lastResponse.current = request
      setPosts(response.posts)
      setError('')
    } catch (failure) {
      if (request < lastResponse.current) return
      lastResponse.current = request
      setError(inline(failure))
    }
  }, [])

  useEffect(() => { void reload() }, [reload])

  const savingMetadata = posts?.some(post => post.category_sync_pending || post.title_sync_pending || post.status === 'publishing')
  useEffect(() => {
    if (!savingMetadata) return
    const timer = window.setInterval(() => { void reload() }, 3000)
    return () => window.clearInterval(timer)
  }, [savingMetadata, reload])

  function show(next: ContentView, focus: string) {
    focusAfterChange.current = focus
    setView(next)
  }

  useEffect(() => {
    if (!focusAfterChange.current || area !== 'Content') return
    const target = document.getElementById(focusAfterChange.current)
    focusAfterChange.current = ''
    if (target && !target.closest('details:not([open])')) target.focus()
    else document.getElementById('admin-post-search')?.focus()
  }, [view, area])

  const active = posts?.filter(candidate => candidate.status !== 'archived') ?? []
  const archived = posts?.filter(candidate => candidate.status === 'archived') ?? []
  const matches = (candidate: Post) => `${candidate.title} ${candidate.category}`.toLowerCase().includes(search.trim().toLowerCase())
  const visible = active.filter(candidate => matches(candidate) && (status === 'all' || candidate.status === status))
  const archivedMatches = archived.filter(matches)
  const post = view.kind === 'post' ? posts?.find(candidate => candidate.id === view.id) : null
  const previous = view.kind === 'post' && view.previousId ? posts?.find(candidate => candidate.id === view.previousId) : null
  const manage = (id: string) => show({ kind: 'post', id }, 'admin-post-title')

  async function metadataChanged() {
    await reload()
    onMetadataChanged?.()
  }

  return (
    <main className="mx-auto w-full max-w-6xl px-4 py-6 sm:px-6 lg:py-9">
      <h1 className="mb-5 text-3xl font-semibold tracking-tight sm:mb-7">Admin</h1>
      <div className="grid items-start gap-5 lg:grid-cols-[12rem_minmax(0,1fr)] lg:gap-8">
        <nav aria-label="Admin sections" className="grid grid-cols-2 gap-1 rounded-2xl border border-neutral-200 bg-white p-1.5 sm:grid-cols-4 lg:sticky lg:top-20 lg:grid-cols-1 dark:border-neutral-800 dark:bg-neutral-900">
          {areas.map(({ name, icon: Icon }) => <button key={name} type="button" aria-current={area === name ? 'page' : undefined} onClick={() => setArea(name)}
            className={`flex min-h-11 items-center gap-2.5 rounded-xl px-3 py-2.5 text-left text-sm font-semibold focus-visible:outline-2 focus-visible:outline-offset-2 ${area === name ? 'bg-neutral-900 text-white dark:bg-neutral-100 dark:text-neutral-900' : 'text-neutral-600 hover:bg-neutral-100 dark:text-neutral-300 dark:hover:bg-neutral-800'}`}>
            <Icon className="size-[18px] shrink-0" />{name}
          </button>)}
        </nav>
        <div className="min-w-0">
          {error ? <div className="mb-4"><Message text={error} /><Button variant="quiet" onClick={reload}>Retry loading posts</Button></div> : null}
          <div hidden={area !== 'Content'}>
            {view.kind === 'list' ? <div className="space-y-4">
              <Panel className="space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <h2 className="text-2xl font-semibold tracking-tight">Posts ({active.length})</h2>
                  <Button id="admin-new-post" onClick={() => show({ kind: 'create' }, 'admin-draft-title')}><IconNewPost className="size-5" />New post</Button>
                </div>
                <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_minmax(11rem,35%)]">
                  <Field label="Find a post"><span className="relative block"><IconSearch className="pointer-events-none absolute left-4 top-1/2 size-5 -translate-y-1/2 text-neutral-500 dark:text-neutral-400" /><input id="admin-post-search" type="search" className={`${input} pl-12`} value={search} onChange={event => setSearch(event.target.value)} placeholder="Search title or category" /></span></Field>
                  <Field label="Post status"><select className={input} value={status} onChange={event => setStatus(event.target.value)}>
                    <option value="all">All active posts ({active.length})</option>
                    <option value="published">Published ({active.filter(p => p.status === 'published').length})</option>
                    <option value="draft">Drafts ({active.filter(p => p.status === 'draft').length})</option>
                    <option value="publishing">Publishing ({active.filter(p => p.status === 'publishing').length})</option>
                  </select></Field>
                </div>
                {posts === null ? <p className="text-sm text-neutral-500 dark:text-neutral-400">Loading…</p> : <>
                  <PostRows posts={visible} onSelect={manage} />
                  {!visible.length ? <p className="text-sm text-neutral-500 dark:text-neutral-400">{active.length ? 'No active posts match these filters.' : 'No active posts yet.'}</p> : null}
                </>}
              </Panel>
              <Panel>
                <details open={search.trim() ? archivedMatches.length > 0 : archiveOpen} onToggle={event => {
                  if (!search.trim()) setArchiveOpen(event.currentTarget.open)
                }}>
                  <summary className="cursor-pointer py-1 text-base font-semibold"><IconArchive className="mr-2 inline size-5 align-[-3px]" />Archived ({search.trim() ? `${archivedMatches.length} of ${archived.length}` : archived.length})</summary>
                  <p className="my-3 text-sm text-neutral-600 dark:text-neutral-300">Archived posts are hidden from readers and excluded from current training progress.</p>
                  <PostRows posts={archivedMatches} onSelect={manage} />
                  {!archivedMatches.length ? <p className="text-sm text-neutral-500 dark:text-neutral-400">{archived.length ? 'No archived posts match your search.' : 'No archived posts.'}</p> : null}
                </details>
              </Panel>
            </div> : null}

            {view.kind === 'create' ? <NewPost source={view.source} categories={modules(posts ?? []).map(group => group.name)}
              onCancel={() => view.source ? show({ kind: 'post', id: view.source.id }, 'admin-new-revision') : show({ kind: 'list' }, 'admin-new-post')}
              onCreated={created => {
                // A list fetched before the create response can omit the new draft.
                lastResponse.current = ++requestNumber.current
                setPosts(current => [created, ...(current ?? []).filter(candidate => candidate.id !== created.id)])
                show({ kind: 'post', id: created.id, previousId: view.source?.id }, 'admin-post-title')
                void reload()
              }} /> : null}

            {view.kind === 'post' ? <div className="space-y-3">
              {post ? <Preparation key={post.id} onBack={() => show({ kind: 'list' }, `admin-manage-${view.id}`)} post={post} active={area === 'Content'} onEnrollForPreview={onEnrollForPreview} onChanged={reload} onRenamed={metadataChanged}
                onNewRevision={() => show({ kind: 'create', source: post }, 'admin-draft-title')} /> : <>
                <Message text="This post is no longer in the catalog." />
                <Button variant="secondary" onClick={() => show({ kind: 'list' }, 'admin-post-search')}>Back to posts</Button>
              </>}
              {post?.status === 'published' && previous?.status === 'published' ? <Panel className="space-y-2">
                <h3 className="font-semibold">Previous revision</h3>
                <p className="break-words text-sm">“{previous.title}” is still published. Check the new files before archiving the previous post.</p>
                <Button variant="secondary" onClick={() => manage(previous.id)}>Manage previous post<IconArrowRight className="size-4" /></Button>
              </Panel> : null}
            </div> : null}
          </div>

          <div hidden={area !== 'Categories'}>
            {posts ? <Categories posts={posts} onChanged={metadataChanged} /> : <p>Loading categories…</p>}
          </div>
          {area === 'People & access' ? <div className="space-y-4">
            <Panel className="space-y-4">
              <h2 className="text-2xl font-semibold tracking-tight">People &amp; access</h2>
              <div className="grid gap-3 sm:grid-cols-2">
                <div className="rounded-xl border border-neutral-200 p-4 dark:border-neutral-700">
                  <Link to="/admin/progress" className="flex min-h-11 items-center gap-2 font-semibold hover:underline"><IconStaff className="size-5 shrink-0" />Staff progress<IconArrowRight className="ml-auto size-4 shrink-0" /></Link>
                  <p className="text-sm text-neutral-600 dark:text-neutral-300">View progress by person, module, or document.</p>
                </div>
                <div className="rounded-xl border border-neutral-200 p-4 dark:border-neutral-700">
                  <Link to="/admin/denials" className="flex min-h-11 items-center gap-2 font-semibold hover:underline"><IconNotOnList className="size-5 shrink-0" />Denied sign-ins<IconArrowRight className="ml-auto size-4 shrink-0" /></Link>
                  <p className="text-sm text-neutral-600 dark:text-neutral-300">Tried to sign in but not on the list</p>
                </div>
              </div>
            </Panel>
            {selfieEnabled ? <SelfieHistory /> : null}
          </div> : null}
          {area === 'Service' ? <Health /> : null}
        </div>
      </div>
    </main>
  )
}

function PostRows({ posts, onSelect }: { posts: Post[]; onSelect: (id: string) => void }) {
  return <div className="divide-y divide-neutral-200 border-t border-neutral-200 dark:divide-neutral-800 dark:border-neutral-800">{posts.map(post => {
    const Icon = post.items[0]?.kind === 'video' ? IconVideo : IconPdf
    const titleId = `admin-row-${post.id}`
    return <article key={post.id} aria-labelledby={titleId} className="flex flex-wrap items-center gap-x-4 gap-y-2 py-4 last:pb-0">
      <div className="flex min-w-0 basis-full items-start gap-3 sm:flex-1">
        <span className="hidden size-10 shrink-0 items-center justify-center rounded-xl bg-neutral-100 text-neutral-600 sm:flex dark:bg-neutral-800 dark:text-neutral-300"><Icon className="size-5" /></span>
        <div className="min-w-0">
          <p id={titleId} className="font-semibold [overflow-wrap:anywhere]">{post.title}</p>
          <p className="mt-1 text-sm text-neutral-600 [overflow-wrap:anywhere] dark:text-neutral-300">{post.category || 'General'} · {post.items.length} {post.items.length === 1 ? 'file' : 'files'}</p>
          {post.error ? <p className="mt-1 text-sm text-amber-900 dark:text-amber-200">{post.error}</p> : null}
        </div>
      </div>
      <div className="flex flex-wrap items-center gap-2 sm:flex-col sm:items-end sm:gap-1">
        <PostStatus status={post.status} /><span className="text-xs text-neutral-500 dark:text-neutral-400">{when(post.published_at ?? post.created_at)}</span>
      </div>
      <div className="ml-auto flex items-center gap-3">
        <Button variant="secondary" id={`admin-manage-${post.id}`} aria-describedby={titleId} onClick={() => onSelect(post.id)}>Manage</Button>
        <Link to={`/admin/posts/${post.id}`} className="inline-flex min-h-11 items-center gap-1.5 text-sm font-medium text-neutral-700 underline dark:text-neutral-300"><IconReport className="size-4" />Report<span className="sr-only"> for {post.title}</span></Link>
      </div>
    </article>
  })}</div>
}

function Health() {
  const [health, setHealth] = useState<AdminHealth | null>(null)
  const [error, setError] = useState('')
  const [attempt, setAttempt] = useState(0)
  useEffect(() => {
    let live = true
    api.health().then(loaded => { if (live) setHealth(loaded) })
      .catch(failure => { if (live) setError(inline(failure) || 'Service status is unavailable.') })
    return () => { live = false }
  }, [attempt])
  return <Panel className="space-y-4">
    <h2 className="text-2xl font-semibold tracking-tight">Service</h2>
    <Message text={error} />
    {error ? <Button variant="secondary" onClick={() => { setError(''); setAttempt(value => value + 1) }}>Retry</Button> : null}
    {!health && !error ? <p className="text-sm">Loading service status…</p> : null}
    {health ? <>
      <dl className="divide-y divide-neutral-200 text-sm dark:divide-neutral-800">
        {Object.entries({ Mode: health.mode, Permissions: health.permissions, Audit: health.audit, Backup: health.backup, Storage: health.storage }).map(([label, value]) =>
          <div key={label} className="flex items-baseline justify-between gap-4 py-3"><dt className="text-neutral-600 dark:text-neutral-300">{label}</dt><dd className="font-medium">{value}</dd></div>
        )}
      </dl>
      <p className="text-sm text-neutral-600 dark:text-neutral-300">
        Last export {moment(health.last_export_at)} · {health.pending_events} event(s) waiting
        {health.oldest_unexported_at ? `, oldest ${moment(health.oldest_unexported_at)}` : ''}
      </p>
      <Message text={health.allowlist_error ?? health.export_error ?? (health.recovery_mode ? 'Recovery mode: readers see nothing until the history is restored.' : '')} />
    </> : null}
  </Panel>
}

function NewPost({ source, categories, onCreated, onCancel }: { source?: Post; categories: string[]; onCreated: (post: Post) => void; onCancel: () => void }) {
  const [title, setTitle] = useState(source?.title ?? '')
  const [body, setBody] = useState(source?.body ?? '')
  const [category, setCategory] = useState(source?.category ?? '')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  async function create(event: FormEvent) {
    event.preventDefault()
    if (busy || !title.trim()) return
    setBusy(true)
    setError('')
    try {
      const created = await api.createPost({ title: title.trim(), body: body.trim(), category: category.trim() })
      onCreated(created)
    } catch (failure) {
      setError(inline(failure))
    } finally {
      setBusy(false)
    }
  }

  return (
    <Panel className="space-y-4">
      <h2 className="text-2xl font-semibold tracking-tight">{source ? 'New revision' : 'New post'}</h2>
      {source ? <p className="text-sm text-neutral-600 dark:text-neutral-300">Create a draft for the updated files. After you publish and check the new post, you can archive “{source.title}”.</p> : null}
      <form className="space-y-4" onSubmit={create}>
        <Field label="Title">
          <input id="admin-draft-title" className={input} value={title} maxLength={120} required onChange={event => setTitle(event.target.value)} />
        </Field>
        <Field label="Caption" hint="Plain text describing the content. Nothing confidential here — that belongs inside the PDF.">
          <textarea className={input} rows={3} maxLength={280} value={body} onChange={event => setBody(event.target.value)} />
        </Field>
        <p className="-mt-2 text-right text-xs text-neutral-500 dark:text-neutral-400">{body.length}/280</p>
        <Field label="Category">
          <input className={input} list="admin-categories" value={category} maxLength={200} onChange={event => setCategory(event.target.value)} />
        </Field>
        <datalist id="admin-categories">{categories.map(name => <option key={name} value={name} />)}</datalist>
        <Message text={error} />
        <div className="flex flex-wrap gap-3">
          <Button type="submit" disabled={busy || !title.trim()}><IconNewPost className="size-5" />{busy ? 'Creating…' : 'Create draft'}</Button>
          <Button type="button" variant="secondary" disabled={busy} onClick={onCancel}>Cancel</Button>
        </div>
      </form>
    </Panel>
  )
}

function Preparation({ post, active, onBack, onChanged, onRenamed, onNewRevision, onEnrollForPreview }: {
  post: Post; active: boolean; onBack: () => void; onChanged: () => Promise<void>; onRenamed: () => Promise<void>; onNewRevision: () => void; onEnrollForPreview?: () => void
}) {
  const [progress, setProgress] = useState(-1)
  const [error, setError] = useState('')
  const [publishing, setPublishing] = useState(false)
  const [note, setNote] = useState('')
  const link = `${window.location.origin}/post/${post.id}`
  const { copy, copied, manual } = useCopy(link)
  const mounted = useRef(true)
  useEffect(() => {
    mounted.current = true
    return () => { mounted.current = false }
  }, [])

  const preparing = post.items.some(item => item.derive_status === 'queued' || item.derive_status === 'converting')
  useEffect(() => {
    if (!preparing) return
    const timer = setInterval(() => { void onChanged() }, 2000)
    return () => clearInterval(timer)
  }, [preparing, onChanged])

  async function upload(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return
    setError('')
    setProgress(0)
    try {
      await api.attach(post.id, file, setProgress)
      await onChanged()
    } catch (failure) {
      setError(inline(failure))
    } finally {
      setProgress(-1)
    }
  }

  /** Publication is a queued operation: poll its status URL rather than block (ENG-D4). */
  async function publish() {
    setError('')
    setPublishing(true)
    setNote('Publishing…')
    try {
      const started = await api.publish(post.id)
      await onChanged()
      for (let tries = 0; tries < 120 && mounted.current; tries++) {
        const operation = await api.operation(started.status_url)
        if (operation.status === 'confirmed') {
          setNote('')
          await onChanged()
          return
        }
        if (operation.status === 'cancelled') {
          setError(operation.error ?? 'The publication was cancelled.')
          setNote('')
          await onChanged()
          return
        }
        // A pending operation carries the reason it is retrying, if there is one.
        setNote(operation.error ?? 'Publishing…')
        await pause(1000)
      }
      if (mounted.current) {
        setError('Still publishing. It finishes on its own — check this post again shortly.')
        setNote('')
      }
    } catch (failure) {
      setError(inline(failure))
      setNote('')
    } finally {
      if (mounted.current) setPublishing(false)
    }
  }

  async function archive() {
    if (!window.confirm(`Archive “${post.title}”? Readers lose access to it immediately.`)) return
    setError('')
    try {
      await api.archive(post.id)
      await onChanged()
    } catch (failure) {
      setError(inline(failure))
    }
  }

  const submitting = progress >= 0 || (publishing && post.status === 'draft')
  return <>
    <Button variant="quiet" onClick={onBack} disabled={submitting}><IconArrowRight className="size-4 rotate-180" />Back to posts</Button>
    <Panel className="space-y-4">
      <PostTitle post={post} onChanged={onRenamed} />

      <div className="space-y-3 border-t border-neutral-200 pt-4 dark:border-neutral-800">
        <h3 className="font-semibold">Files</h3>
        {active ? <AdminVideoPreview post={post} onEnroll={onEnrollForPreview} /> : null}
        {post.status === 'draft' ? (
          <div className="space-y-2 rounded-xl border border-dashed border-neutral-300 p-4 dark:border-neutral-700">
            <label htmlFor="admin-upload" className="block text-sm font-semibold">Add a file</label>
            <input id="admin-upload" type="file" accept={ACCEPTED} onChange={upload} disabled={progress >= 0 || publishing} aria-describedby="admin-file-formats" className="block w-full cursor-pointer text-sm file:mr-3 file:cursor-pointer file:rounded-lg file:border file:border-neutral-300 file:px-3 file:py-2 file:font-medium dark:file:border-neutral-600" />
            <p id="admin-file-formats" className="text-xs text-neutral-600 dark:text-neutral-300">PDF or photos up to 100 MB; MP4 video (H.264/AAC) up to 2 GB and 3 hours. Export office documents to PDF first.</p>
            {progress >= 0 ? (
              <div role="progressbar" aria-label="File upload" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(progress * 100)} className="h-2 w-full overflow-hidden rounded bg-neutral-200 dark:bg-neutral-700">
                <div className="h-full bg-neutral-900 dark:bg-neutral-100" style={{ width: `${Math.round(progress * 100)}%` }} />
              </div>
            ) : null}
          </div>
        ) : null}
      </div>

      <Message text={error} />
      {note ? <p className="text-sm text-neutral-600 dark:text-neutral-300">{note}</p> : null}

      <div className="flex flex-wrap gap-3">
        {post.status === 'draft' ? (
          <Button onClick={publish} disabled={!post.items.length || post.items.some(item => item.derive_status !== 'ready') || progress >= 0 || publishing}>Publish</Button>
        ) : null}
        {post.status === 'published' ? (
          <>
            <Button id="admin-new-revision" onClick={onNewRevision}><IconNewPost className="size-5" />New revision</Button>
            <Button variant="secondary" onClick={() => void copy()}>{copied ? 'Link copied' : 'Copy link'}</Button>
          </>
        ) : null}
        <Button variant="quiet" disabled={submitting} onClick={() => navigate(`/admin/posts/${post.id}`)}>Who opened it</Button>
      </div>
      {post.status === 'published' && manual ? <ManualCopy label="Post link — select and copy" text={link} rows={2} /> : null}
      {post.status === 'published' ? (
        <p className="break-all rounded-xl bg-neutral-100 dark:bg-neutral-800 px-4 py-3 font-mono text-xs text-neutral-700 dark:text-neutral-300">{link}</p>
      ) : null}
      {post.status !== 'archived' ? <div className="border-t border-neutral-200 pt-2 dark:border-neutral-800">
        <Button variant="quiet" onClick={archive} disabled={progress >= 0 || publishing}><IconArchive className="size-4" />Archive</Button>
      </div> : null}
    </Panel>
  </>
}
