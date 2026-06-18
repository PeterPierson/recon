import type { LatLon } from './types'

const NOMINATIM_URL = 'https://nominatim.openstreetmap.org/search'
const USER_AGENT = 'Recon/1.0 (ridewithrecon.com)'

// Nominatim returns lat/lon as strings; parse them.
export async function geocodeLocation(locationText: string): Promise<LatLon | null> {
  const url = new URL(NOMINATIM_URL)
  url.searchParams.set('q', locationText)
  url.searchParams.set('countrycodes', 'us')
  url.searchParams.set('format', 'json')
  url.searchParams.set('limit', '1')
  url.searchParams.set('addressdetails', '0')

  try {
    const res = await fetch(url.toString(), {
      headers: { 'User-Agent': USER_AGENT },
      // Cache for 24 h in Next.js data cache to stay well within 1 req/s limit
      next: { revalidate: 86400 },
    })
    if (!res.ok) return null

    const results = await res.json()
    const first = Array.isArray(results) ? results[0] : null
    if (!first?.lat || !first?.lon) return null

    return { lat: parseFloat(first.lat), lon: parseFloat(first.lon) }
  } catch {
    return null
  }
}
