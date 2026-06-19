import { createClient } from '@supabase/supabase-js'
import { config } from 'dotenv'

config({ path: '.env.local' })

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
)

const { data: races, error } = await supabase
  .from('races')
  .select('id, name, location, gpx_url, race_date')
  .order('created_at', { ascending: false })
  .limit(5)

if (error) { console.error('races error:', error); process.exit(1) }

for (const race of races) {
  console.log(`\n--- Race: ${race.name}`)
  console.log(`  location: "${race.location}"`)
  console.log(`  gpx_url:  ${race.gpx_url ?? 'none'}`)
  console.log(`  race_date: ${race.race_date}`)

  const { data: brief } = await supabase
    .from('race_briefs')
    .select('id, weather_json, course_analysis_json')
    .eq('race_id', race.id)
    .maybeSingle()

  if (!brief) { console.log('  brief: NONE'); continue }

  const det = brief.course_analysis_json?.deterministic
  console.log(`  deterministic keys: ${det ? Object.keys(det).join(', ') : 'NULL'}`)
  console.log(`  start_lat: ${det?.start_lat ?? 'MISSING'}`)
  console.log(`  start_lon: ${det?.start_lon ?? 'MISSING'}`)
  console.log(`  weather_json: ${brief.weather_json
    ? JSON.stringify(brief.weather_json).slice(0, 150)
    : 'null'}`)
}
