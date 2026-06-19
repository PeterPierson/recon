// Static SVG elevation profile — used as fallback when Three.js is not loaded
// (no-JS, mobile, reduced-motion, during lazy load)
export function StaticElevation({ className }: { className?: string }) {
  return (
    <div className={`w-full overflow-hidden border border-[#222222] bg-[#0a0a0a] ${className ?? ''}`}>
      <svg
        viewBox="0 0 800 160"
        preserveAspectRatio="none"
        className="h-full w-full"
        aria-hidden="true"
      >
        {/* Subtle area fill */}
        <defs>
          <linearGradient id="elev-fill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#ff7a45" stopOpacity="0.08" />
            <stop offset="100%" stopColor="#ff7a45" stopOpacity="0" />
          </linearGradient>
        </defs>
        {/* Filled area under the line */}
        <path
          d="M0,148 L40,144 L80,138 L120,122 L160,100 L200,75 L240,55 L280,42 L310,38 L340,44 L370,38 L400,30 L430,25 L460,22 L490,28 L510,36 L540,46 L570,60 L600,76 L630,90 L660,82 L690,96 L720,105 L750,116 L780,128 L800,135 L800,160 L0,160 Z"
          fill="url(#elev-fill)"
        />
        {/* Main elevation line */}
        <path
          d="M0,148 L40,144 L80,138 L120,122 L160,100 L200,75 L240,55 L280,42 L310,38 L340,44 L370,38 L400,30 L430,25 L460,22 L490,28 L510,36 L540,46 L570,60 L600,76 L630,90 L660,82 L690,96 L720,105 L750,116 L780,128 L800,135"
          fill="none"
          stroke="#ff7a45"
          strokeWidth="1.5"
          strokeLinejoin="round"
          strokeLinecap="round"
        />
        {/* Summit marker */}
        <circle cx="460" cy="22" r="3" fill="#ff7a45" />
        <line x1="460" y1="22" x2="460" y2="160" stroke="#ff7a45" strokeOpacity="0.15" strokeWidth="1" strokeDasharray="3 4"/>
      </svg>
      <div className="border-t border-[#1a1a1a] px-4 py-2 flex items-center justify-between">
        <span className="label text-[#4a4a4a]">0 mi</span>
        <span className="label text-[#ff7a45]">↑ summit</span>
        <span className="label text-[#4a4a4a]">finish</span>
      </div>
    </div>
  )
}
