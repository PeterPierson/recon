import type { LatLon } from './types'

export async function geocodeLocation(locationText: string): Promise<LatLon | null> {
  const url = new URL('https://geocoding-api.open-meteo.com/v1/search')
  url.searchParams.set('name', locationText)
  url.searchParams.set('count', '1')
  url.searchParams.set('language', 'en')
  url.searchParams.set('format', 'json')

  const res = await fetch(url.toString(), { next: { revalidate: 86400 } })
  if (!res.ok) return null

  const json = await res.json()
  const result = json?.results?.[0]
  if (!result?.latitude || !result?.longitude) return null

  return { lat: result.latitude, lon: result.longitude }
}
