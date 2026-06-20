import * as cheerio from 'cheerio'
import { validatePublicUrl } from '@/lib/security/ssrf'

const USER_AGENT =
  'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36'

const FETCH_TIMEOUT_MS = 25_000
const MAX_TEXT_CHARS = 12_000
const SHELL_TEXT_THRESHOLD = 300

const THIRD_PARTY_VIEWER_PATTERNS: Array<{
  pattern: RegExp
  platform: 'ridewithgps' | 'komoot' | 'strava'
}> = [
  { pattern: /ridewithgps\.com\/routes\//, platform: 'ridewithgps' },
  { pattern: /komoot\.com\/tour\//, platform: 'komoot' },
  { pattern: /strava\.com\/routes\//, platform: 'strava' },
]

export interface ThirdPartyViewer {
  platform: 'ridewithgps' | 'komoot' | 'strava'
  url: string
}

export type FetchResult =
  | {
      status: 'ok'
      text: string
      gpxLinks: string[]
      thirdPartyViewers: ThirdPartyViewer[]
    }
  | { status: 'shell' }
  | { status: 'error'; reason: string }

// Architecture seam: a future headless-browser fetcher would export a function with this
// same signature — (url: string) => Promise<FetchResult> — and importRaceAction would
// call it after a 'shell' result from this static tier, with no changes to extraction or UI.
//
// TODO (deferred): intermountaincup.com is fully JS-rendered — static fetch returns a shell
// and falls back to manual entry. This is the primary concrete motivation for the headless
// tier. When built, it slots in here: importRaceAction detects a 'shell' result and retries
// with the headless fetcher before giving up. No other code changes needed.
export async function fetchRacePage(url: string): Promise<FetchResult> {
  const t0 = performance.now()
  const ssrf = await validatePublicUrl(url)
  const t1 = performance.now()

  if ('error' in ssrf) {
    return { status: 'error', reason: ssrf.error }
  }

  let response: Response
  try {
    response = await fetch(url, {
      headers: { 'User-Agent': USER_AGENT },
      signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
    })
  } catch (err) {
    const t2 = performance.now()
    const msg = err instanceof Error ? err.message : String(err)
    console.error(
      `[fetchRacePage] FAILED ${url} — DNS validation: ${(t1 - t0).toFixed(0)}ms, fetch: ${(t2 - t1).toFixed(0)}ms (budget: ${FETCH_TIMEOUT_MS}ms), error: ${msg}`,
    )
    return { status: 'error', reason: `Network error: ${msg}` }
  }
  const t2 = performance.now()
  console.log(
    `[fetchRacePage] ${url} — DNS validation: ${(t1 - t0).toFixed(0)}ms, fetch: ${(t2 - t1).toFixed(0)}ms, HTTP ${response.status}`,
  )

  if (!response.ok) {
    return { status: 'error', reason: `HTTP ${response.status} from ${url}` }
  }

  const contentType = response.headers.get('content-type') ?? ''
  if (!contentType.includes('text/html')) {
    return { status: 'error', reason: `Expected HTML but got "${contentType}"` }
  }

  const html = await response.text()
  const $ = cheerio.load(html)

  // Strip chrome that adds noise without useful race data
  $('script, style, nav, header, footer, [role="navigation"], [role="banner"], noscript, iframe').remove()

  // Extract and collect all resolved link hrefs before further DOM manipulation
  const gpxLinks: string[] = []
  const thirdPartyViewers: ThirdPartyViewer[] = []

  $('a[href]').each((_, el) => {
    const raw = $(el).attr('href')
    if (!raw) return

    // Resolve relative URLs against the page URL (handles /, ../, and relative paths)
    let resolved: string
    try {
      resolved = new URL(raw, url).href
    } catch {
      return // malformed href — skip
    }

    // GPX: direct download link
    if (/\.gpx(\?|$)/i.test(resolved) || /\/gpx\/download/i.test(resolved)) {
      if (!gpxLinks.includes(resolved)) gpxLinks.push(resolved)
      return
    }

    // Third-party viewer
    for (const { pattern, platform } of THIRD_PARTY_VIEWER_PATTERNS) {
      if (pattern.test(resolved)) {
        if (!thirdPartyViewers.some((v) => v.url === resolved)) {
          thirdPartyViewers.push({ platform, url: resolved })
        }
        return
      }
    }
  })

  // Extract visible text, collapse whitespace, cap length
  const rawText = $.root().text()
  const text = rawText
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, MAX_TEXT_CHARS)

  if (text.length < SHELL_TEXT_THRESHOLD) {
    return { status: 'shell' }
  }

  return { status: 'ok', text, gpxLinks, thirdPartyViewers }
}
