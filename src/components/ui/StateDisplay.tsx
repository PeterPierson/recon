import React from 'react'

export function LoadingState({ label }: { label: string }) {
  return (
    <div className="border border-[#222222] p-6 flex items-center gap-3">
      <div className="mono text-xs text-[#707070]">{label}</div>
    </div>
  )
}

export function ErrorState({ message }: { message: string }) {
  return (
    <div className="border border-[#ff6b6b]/40 p-4">
      <p className="mono text-xs text-[#ff6b6b]">{message}</p>
    </div>
  )
}

export function EmptyState({
  message,
  action,
}: {
  message: string
  action?: { label: string; href?: string; onClick?: () => void }
}) {
  return (
    <div className="border border-[#222222] p-6">
      <p className="text-sm text-[#707070] mb-3">{message}</p>
      {action && (
        action.href ? (
          <a href={action.href} className="mono text-xs text-[#ff7a45] hover:underline">
            {action.label} →
          </a>
        ) : (
          <button
            onClick={action.onClick}
            className="mono text-xs text-[#ff7a45] hover:underline"
          >
            {action.label} →
          </button>
        )
      )}
    </div>
  )
}
