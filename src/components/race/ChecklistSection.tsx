'use client'

import { useState, useTransition } from 'react'
import {
  toggleChecklistItemAction,
  removeChecklistItemAction,
  addCustomItemAction,
  setStartTimeAction,
} from '@/lib/actions/checklist'
import { generateTimeline, addStartTime } from '@/lib/checklist/rules'
import type { ChecklistData, ChecklistItem, CustomItem, ChecklistCategory } from '@/lib/checklist/types'

const CATEGORY_LABELS: Record<ChecklistCategory, string> = {
  nutrition: 'Nutrition',
  clothing: 'Clothing',
  gear: 'Gear',
  spares: 'Spares & Tools',
  timeline: 'Pre-race timeline',
}

interface ChecklistSectionProps {
  briefId: string
  checklist: ChecklistData
  carbPerKg: number    // for timeline offsets
}

export function ChecklistSection({ briefId, checklist, carbPerKg }: ChecklistSectionProps) {
  const [startTime, setStartTimeLocal] = useState(checklist.start_time ?? '')
  const [customLabel, setCustomLabel] = useState('')
  const [customCategory, setCustomCategory] = useState<ChecklistCategory>('gear')
  const [, startTransition] = useTransition()

  // Visible items: not removed, sorted by category
  const visibleItems = checklist.items.filter(i => !i.removed)

  const categories: ChecklistCategory[] = ['nutrition', 'clothing', 'gear', 'spares']

  function handleToggle(id: string, checked: boolean) {
    startTransition(() => { toggleChecklistItemAction(briefId, id, checked) })
  }

  function handleRemove(id: string) {
    startTransition(() => { removeChecklistItemAction(briefId, id) })
  }

  function handleAddCustom(e: React.FormEvent) {
    e.preventDefault()
    if (!customLabel.trim()) return
    startTransition(() => { addCustomItemAction(briefId, customLabel, customCategory) })
    setCustomLabel('')
  }

  function handleStartTimeChange(e: React.ChangeEvent<HTMLInputElement>) {
    setStartTimeLocal(e.target.value)
  }

  function handleStartTimeBlur() {
    startTransition(() => { setStartTimeAction(briefId, startTime || null) })
  }

  const timelineEntries = startTime
    ? addStartTime(generateTimeline(startTime, carbPerKg), startTime)
    : null

  return (
    <section className="mb-12">
      <div className="mb-5">
        <div className="mb-2 flex items-center gap-4">
          <span className="mono text-xs text-[#707070]">06</span>
          <h2 className="display text-2xl font-light text-[#f5f5f5]">Race-day checklist</h2>
        </div>
        <div className="pl-9 text-sm text-[#b8b8b8]">
          Auto-generated from your fueling plan, weather, and discipline.
        </div>
      </div>

      {/* Checklist categories */}
      {categories.map(cat => {
        const catItems = visibleItems.filter(i => i.category === cat)
        const catCustom = checklist.custom_items.filter(i => i.category === cat)
        if (catItems.length === 0 && catCustom.length === 0) return null

        return (
          <div key={cat} className="mb-6">
            <div className="mono text-[10px] uppercase tracking-[0.1em] text-[#707070] mb-3">
              {CATEGORY_LABELS[cat]}
            </div>
            <div className="border border-[#222222]">
              {catItems.map((item, i) => (
                <CheckItem
                  key={item.id}
                  item={item}
                  onToggle={handleToggle}
                  onRemove={handleRemove}
                  last={i === catItems.length - 1 && catCustom.length === 0}
                />
              ))}
              {catCustom.map((item, i) => (
                <CustomCheckItem
                  key={item.id}
                  item={item}
                  onToggle={handleToggle}
                  last={i === catCustom.length - 1}
                />
              ))}
            </div>
          </div>
        )
      })}

      {/* Pre-race timeline */}
      <div className="mb-6">
        <div className="mono text-[10px] uppercase tracking-[0.1em] text-[#707070] mb-3">
          Pre-race timeline
        </div>
        <div className="border border-[#222222] p-5">
          <div className="flex items-center gap-3 mb-4">
            <label className="mono text-[10px] uppercase tracking-[0.1em] text-[#707070] flex-shrink-0">
              Race start
            </label>
            <input
              type="time"
              value={startTime}
              onChange={handleStartTimeChange}
              onBlur={handleStartTimeBlur}
              className="mono text-sm text-[#f5f5f5] bg-transparent border border-[#2e2e2e] px-2 py-1 focus:border-[#707070] focus:outline-none"
              placeholder="HH:MM"
            />
          </div>
          {!startTime ? (
            <p className="text-sm text-[#707070]">Enter your race start time to generate a pre-race schedule.</p>
          ) : timelineEntries ? (
            <div className="space-y-0">
              {timelineEntries.map((entry, i) => (
                <div
                  key={i}
                  className={`flex items-start gap-4 py-3 ${i < timelineEntries.length - 1 ? 'border-b border-[#222222]' : ''} ${entry.label === 'Gun' ? 'bg-[rgba(255,122,69,0.04)]' : ''}`}
                >
                  <div className={`mono text-sm flex-shrink-0 w-12 ${entry.label === 'Gun' ? 'text-[#ff7a45]' : 'text-[#b8b8b8]'}`}>
                    {entry.time}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className={`text-sm mb-0.5 ${entry.label === 'Gun' ? 'text-[#ff7a45] font-medium' : 'text-[#f5f5f5]'}`}>
                      {entry.label}
                    </div>
                    <div className="text-xs text-[#707070] leading-relaxed">{entry.detail}</div>
                  </div>
                </div>
              ))}
            </div>
          ) : null}
        </div>
      </div>

      {/* Add custom item */}
      <div className="border border-[#222222] p-5">
        <div className="mono text-[10px] uppercase tracking-[0.1em] text-[#707070] mb-3">Add item</div>
        <form onSubmit={handleAddCustom} className="flex items-center gap-3 flex-wrap">
          <input
            value={customLabel}
            onChange={e => setCustomLabel(e.target.value)}
            placeholder="Item description"
            className="flex-1 min-w-[160px] bg-transparent border border-[#2e2e2e] px-3 py-1.5 text-sm text-[#f5f5f5] placeholder:text-[#4a4a4a] focus:border-[#707070] focus:outline-none"
          />
          <select
            value={customCategory}
            onChange={e => setCustomCategory(e.target.value as ChecklistCategory)}
            className="bg-[#121212] border border-[#2e2e2e] px-2 py-1.5 text-sm text-[#b8b8b8] focus:outline-none mono"
          >
            {(['nutrition', 'clothing', 'gear', 'spares'] as const).map(cat => (
              <option key={cat} value={cat}>{CATEGORY_LABELS[cat]}</option>
            ))}
          </select>
          <button
            type="submit"
            disabled={!customLabel.trim()}
            className="mono text-xs text-[#ff7a45] border border-[#ff7a45] px-3 py-1.5 min-h-[44px] hover:bg-[rgba(255,122,69,0.08)] transition-colors disabled:opacity-40"
          >
            Add
          </button>
        </form>
      </div>
    </section>
  )
}

function CheckItem({
  item,
  onToggle,
  onRemove,
  last,
}: {
  item: ChecklistItem
  onToggle: (id: string, checked: boolean) => void
  onRemove: (id: string) => void
  last: boolean
}) {
  return (
    <div className={`px-5 py-3.5 flex items-start gap-3 group ${!last ? 'border-b border-[#222222]' : ''}`}>
      <button
        onClick={() => onToggle(item.id, !item.checked)}
        className={`w-4 h-4 border flex-shrink-0 mt-0.5 transition-colors ${
          item.checked
            ? 'bg-[#ff7a45] border-[#ff7a45]'
            : 'border-[#2e2e2e] hover:border-[#707070]'
        }`}
      >
        {item.checked && (
          <svg viewBox="0 0 16 16" className="w-full h-full">
            <path d="M3 8 L7 12 L13 4" stroke="#0a0a0a" strokeWidth="2" fill="none" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        )}
      </button>
      <div className="flex-1 min-w-0">
        <div className={`text-sm leading-relaxed ${item.checked ? 'line-through text-[#4a4a4a]' : 'text-[#f5f5f5]'}`}>
          {item.label}
        </div>
        {item.detail && !item.checked && (
          <div className="text-xs text-[#707070] mt-0.5 leading-relaxed">{item.detail}</div>
        )}
        {item.source === 'ai' && item.evidence && item.evidence.length > 0 && !item.checked && (
          <div className="text-xs text-[#707070] mt-1 flex gap-2">
            <span className="text-[#ff7a45] flex-shrink-0">↳</span>
            <span>{item.evidence[0].source} — {item.evidence[0].excerpt}</span>
          </div>
        )}
      </div>
      <button
        onClick={() => onRemove(item.id)}
        className="opacity-0 group-hover:opacity-100 mono text-[10px] text-[#4a4a4a] hover:text-[#707070] flex-shrink-0 transition-opacity"
        title="Remove"
      >
        ×
      </button>
    </div>
  )
}

function CustomCheckItem({
  item,
  onToggle,
  last,
}: {
  item: CustomItem
  onToggle: (id: string, checked: boolean) => void
  last: boolean
}) {
  return (
    <div className={`px-5 py-3.5 flex items-start gap-3 ${!last ? 'border-b border-[#222222]' : ''}`}>
      <button
        onClick={() => onToggle(item.id, !item.checked)}
        className={`w-4 h-4 border flex-shrink-0 mt-0.5 transition-colors ${
          item.checked
            ? 'bg-[#ff7a45] border-[#ff7a45]'
            : 'border-[#2e2e2e] hover:border-[#707070]'
        }`}
      >
        {item.checked && (
          <svg viewBox="0 0 16 16" className="w-full h-full">
            <path d="M3 8 L7 12 L13 4" stroke="#0a0a0a" strokeWidth="2" fill="none" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        )}
      </button>
      <div className={`flex-1 text-sm leading-relaxed ${item.checked ? 'line-through text-[#4a4a4a]' : 'text-[#f5f5f5]'}`}>
        {item.label}
        <span className="ml-2 mono text-[9px] text-[#4a4a4a] uppercase tracking-wider">custom</span>
      </div>
    </div>
  )
}
