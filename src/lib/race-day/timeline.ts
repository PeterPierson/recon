export interface TimelineItem {
  label: string
  offset_min: number          // minutes before race start (negative = before T=0)
  absolute_time: string | null  // "6:30 AM" if startTime known, else null
  note?: string
}

// Offsets in minutes before race start (all negative)
interface OffsetSpec {
  label: string
  offset_min: number   // negative
  note?: string
}

function isLong(discipline: string | null): boolean {
  const d = (discipline ?? '').toLowerCase()
  return d.includes('ultra') || d.includes('marathon')
}

export function computeTimeline(
  raceDate: string | null,
  startTimeStr: string | null,   // "HH:MM" or "HH:MM:SS"
  discipline: string | null,
): TimelineItem[] {
  const long = isLong(discipline)

  const specs: OffsetSpec[] = [
    { label: 'Wake up',           offset_min: long ? -210 : -180 },
    { label: 'Breakfast',         offset_min: long ? -210 : -180, note: `Carb-rich, easy to digest. Aim for 3–4 g carbs/kg body weight.` },
    { label: 'Arrive venue',      offset_min: -60 },
    { label: 'Pre-race top-off',  offset_min: -45, note: 'Small gel or bar to top up glycogen. Skip if stomach is sensitive.' },
    { label: 'Warm-up start',     offset_min: long ? -20 : -30, note: long ? 'Light spin, easy effort — conserve for the long day.' : 'Build to race pace briefly. Include 2–3 short accelerations.' },
    { label: 'Staging',           offset_min: -10 },
    { label: 'Race start',        offset_min: 0 },
  ]

  // Resolve absolute start time
  let startDate: Date | null = null
  if (raceDate && startTimeStr) {
    const hhmm = startTimeStr.slice(0, 5)  // "HH:MM"
    const parsed = new Date(`${raceDate}T${hhmm}:00`)
    if (!isNaN(parsed.getTime())) startDate = parsed
  }

  return specs.map((spec) => {
    let absoluteTime: string | null = null
    if (startDate) {
      const t = new Date(startDate.getTime() + spec.offset_min * 60 * 1000)
      absoluteTime = t.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', hour12: true })
    }
    return {
      label: spec.label,
      offset_min: spec.offset_min,
      absolute_time: absoluteTime,
      note: spec.note,
    }
  })
}

export function formatOffset(min: number): string {
  if (min === 0) return 'Start'
  const abs = Math.abs(min)
  const h = Math.floor(abs / 60)
  const m = abs % 60
  const prefix = min < 0 ? 'T−' : 'T+'
  if (h === 0) return `${prefix}${m}m`
  if (m === 0) return `${prefix}${h}h`
  return `${prefix}${h}h ${m}m`
}
