export type ChecklistCategory =
  | 'nutrition'
  | 'clothing'
  | 'gear'
  | 'spares'
  | 'timeline'

export type ChecklistItemSource = 'deterministic' | 'ai'

export interface ChecklistItem {
  id: string
  category: ChecklistCategory
  label: string
  detail?: string
  source: ChecklistItemSource
  checked: boolean
  removed: boolean
  // AI items only
  evidence?: Array<{ source: string; excerpt: string }>
  confidence?: 'high' | 'medium'
}

export interface CustomItem {
  id: string
  label: string
  category: ChecklistCategory
  checked: boolean
}

export interface TimelineEntry {
  time: string     // e.g. "06:30"
  label: string
  detail: string
}

export interface ChecklistData {
  generated_at: string
  input_signature: string
  start_time: string | null   // HH:MM (24h), user-entered
  items: ChecklistItem[]
  custom_items: CustomItem[]
}
