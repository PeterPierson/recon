import Link from 'next/link'

export function LandingHeader() {
  return (
    <header className="sticky top-0 z-50 border-b border-[#222222] bg-[#0a0a0a]">
      <div className="mx-auto flex max-w-[1280px] items-center justify-between gap-4 px-6 py-4 md:px-8">
        <div className="flex flex-shrink-0 items-center gap-2.5">
          <svg viewBox="0 0 512 512" className="h-5 w-5" aria-hidden="true">
            <path d="M256 108 C 330 110 404 176 402 252 C 400 332 332 402 256 404 C 178 406 110 334 108 256 C 106 180 182 106 256 108 Z" fill="none" stroke="#ff7a45" strokeOpacity="0.30" strokeWidth="9"/>
            <path d="M256 146 C 318 148 368 200 366 258 C 364 322 314 364 256 366 C 196 368 146 320 144 258 C 142 200 196 144 256 146 Z" fill="none" stroke="#ff7a45" strokeOpacity="0.50" strokeWidth="10"/>
            <path d="M256 184 C 300 186 330 218 328 258 C 326 298 296 326 256 328 C 218 330 186 302 184 262 C 182 222 214 182 256 184 Z" fill="none" stroke="#ff7a45" strokeOpacity="0.80" strokeWidth="11"/>
            <path d="M256 220 C 280 220 296 238 295 258 C 294 282 278 296 256 296 C 234 296 218 280 217 258 C 216 238 232 220 256 220 Z" fill="#ff7a45"/>
          </svg>
          <span className="display text-lg font-medium text-[#f5f5f5]">Recon</span>
        </div>

        <nav className="flex flex-shrink-0 items-center gap-4 md:gap-6">
          <Link
            href="/auth/login"
            className="mono text-xs text-[#9a9a9a] transition-colors hover:text-[#f5f5f5]"
          >
            Log in
          </Link>
          <Link
            href="/auth/signup"
            className="mono text-xs border border-[#ff7a45] px-4 py-2 text-[#ff7a45] transition-colors hover:bg-[rgba(255,122,69,0.08)]"
          >
            Get started →
          </Link>
        </nav>
      </div>
    </header>
  )
}
