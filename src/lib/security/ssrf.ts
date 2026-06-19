import { lookup } from 'node:dns/promises'
import { isIP } from 'node:net'

// Block private/internal address ranges to prevent SSRF.
// Covers: loopback, RFC1918 private, link-local (including cloud metadata 169.254.169.254),
// and IPv6 equivalents.
const PRIVATE_RANGES = [
  /^127\./,                          // 127.0.0.0/8 loopback
  /^10\./,                           // 10.0.0.0/8
  /^172\.(1[6-9]|2\d|3[01])\./,     // 172.16.0.0/12
  /^192\.168\./,                     // 192.168.0.0/16
  /^169\.254\./,                     // 169.254.0.0/16 link-local + cloud metadata
  /^0\./,                            // 0.0.0.0/8
  /^::1$/,                           // IPv6 loopback
  /^fc[0-9a-f]{2}:/i,               // IPv6 unique local fc00::/7
  /^fe[89ab][0-9a-f]:/i,            // IPv6 link-local fe80::/10
]

function isPrivateAddr(addr: string): boolean {
  return PRIVATE_RANGES.some((r) => r.test(addr))
}

/**
 * Validate that a URL is safe to fetch server-side.
 * Allows only http/https and blocks all private/internal IP ranges.
 * Note: DNS rebinding window exists between resolution and fetch —
 * acceptable for this use case; a dedicated proxy would eliminate it entirely.
 */
export async function validatePublicUrl(
  rawUrl: string,
): Promise<{ url: string } | { error: string }> {
  let parsed: URL
  try {
    parsed = new URL(rawUrl)
  } catch {
    return { error: 'Invalid URL.' }
  }

  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    return { error: 'URL must use http or https.' }
  }

  const { hostname } = parsed

  // Bare IP literal — check without DNS lookup
  if (isIP(hostname)) {
    return isPrivateAddr(hostname)
      ? { error: 'URL must point to a public internet address.' }
      : { url: rawUrl }
  }

  let addrs: string[]
  try {
    const results = await lookup(hostname, { all: true })
    addrs = results.map((r) => r.address)
  } catch {
    return { error: `Could not resolve hostname: ${hostname}` }
  }

  for (const addr of addrs) {
    if (isPrivateAddr(addr)) {
      return { error: 'URL must point to a public internet address.' }
    }
  }

  return { url: rawUrl }
}
