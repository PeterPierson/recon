'use server'

import { redirect } from 'next/navigation'
import { revalidatePath } from 'next/cache'
import { createClient } from '@/lib/supabase/server'
import type { ChecklistData, CustomItem } from '@/lib/checklist/types'
import type { Json } from '@/lib/database.types'

type SupabaseClient = Awaited<ReturnType<typeof createClient>>

const EMPTY_CHECKLIST: ChecklistData = {
  items: [],
  custom_items: [],
  start_time: null,
  generated_at: '',
  input_signature: '',
}

async function loadChecklist(briefId: string): Promise<{
  supabase: SupabaseClient
  brief: { id: string; race_id: string; checklist_json: Json | null }
  stored: ChecklistData
  raceId: string
} | null> {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) redirect('/auth/login')

  const { data: brief } = await supabase
    .from('race_briefs')
    .select('id, race_id, checklist_json')
    .eq('id', briefId)
    .single()

  if (!brief) return null

  const { data: race } = await supabase
    .from('races')
    .select('id')
    .eq('id', brief.race_id)
    .eq('user_id', user.id)
    .single()

  if (!race) return null

  return {
    supabase,
    brief,
    stored: (brief.checklist_json as ChecklistData | null) ?? EMPTY_CHECKLIST,
    raceId: brief.race_id,
  }
}

async function saveChecklist(
  ctx: NonNullable<Awaited<ReturnType<typeof loadChecklist>>>,
  updated: ChecklistData,
): Promise<void> {
  await ctx.supabase
    .from('race_briefs')
    .update({ checklist_json: updated as unknown as Json })
    .eq('id', ctx.brief.id)
  revalidatePath(`/races/${ctx.raceId}`)
}

export async function toggleChecklistItemAction(
  briefId: string,
  itemId: string,
  checked: boolean,
): Promise<void> {
  const ctx = await loadChecklist(briefId)
  if (!ctx) return
  await saveChecklist(ctx, {
    ...ctx.stored,
    items: ctx.stored.items.map(i => (i.id === itemId ? { ...i, checked } : i)),
    custom_items: ctx.stored.custom_items.map(i => (i.id === itemId ? { ...i, checked } : i)),
  })
}

export async function removeChecklistItemAction(
  briefId: string,
  itemId: string,
): Promise<void> {
  const ctx = await loadChecklist(briefId)
  if (!ctx) return
  await saveChecklist(ctx, {
    ...ctx.stored,
    items: ctx.stored.items.map(i => (i.id === itemId ? { ...i, removed: true } : i)),
  })
}

export async function addCustomItemAction(
  briefId: string,
  label: string,
  category: CustomItem['category'],
): Promise<void> {
  const ctx = await loadChecklist(briefId)
  if (!ctx) return
  const newItem: CustomItem = {
    id: `custom-${Date.now()}`,
    label: label.trim(),
    category,
    checked: false,
  }
  await saveChecklist(ctx, {
    ...ctx.stored,
    custom_items: [...ctx.stored.custom_items, newItem],
  })
}

export async function setStartTimeAction(
  briefId: string,
  startTime: string | null,
): Promise<void> {
  const ctx = await loadChecklist(briefId)
  if (!ctx) return
  await saveChecklist(ctx, { ...ctx.stored, start_time: startTime })
}
