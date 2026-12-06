// Deployment URLs are operator settings. There is no shared production target.
export function publicUrl(value) {
  if (typeof value !== 'string' || !value || /[\s\u0000-\u001f\u007f]/.test(value)) return null
  try {
    const url = new URL(value)
    if (url.protocol !== 'https:' || !url.hostname || url.username || url.password || url.hash) return null
    return url.href
  } catch { return null }
}

/** The open pilot rows appear only when its website is configured. */
export function pilotEnabled(env) { return publicUrl(env.PILOT_WEBSITE_URL) !== null }

export function targets(env) {
  return {
    website: publicUrl(env.WEBSITE_URL),
    api: publicUrl(env.API_HEALTH_URL),
    dedicated: publicUrl(env.SECONDARY_HEALTH_URL),
    ...(pilotEnabled(env) ? {
      'pilot-website': publicUrl(env.PILOT_WEBSITE_URL),
      'pilot-accounts': publicUrl(env.PILOT_ACCOUNTS_HEALTH_URL),
      'pilot-api': publicUrl(env.PILOT_API_HEALTH_URL),
    } : {}),
  }
}
