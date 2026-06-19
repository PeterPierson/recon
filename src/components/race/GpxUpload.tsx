'use client'

import { useRef, useState, useTransition } from 'react'
import { createClient } from '@/lib/supabase/client'
import { processGpxAction } from '@/lib/actions/gpx'

interface GpxUploadProps {
  raceId: string
  userId: string
  compact?: boolean
}

export function GpxUpload({ raceId, userId, compact = false }: GpxUploadProps) {
  const inputRef = useRef<HTMLInputElement>(null)
  const [isPending, startTransition] = useTransition()
  const [status, setStatus] = useState<'idle' | 'uploading' | 'processing' | 'done' | 'error'>('idle')
  const [error, setError] = useState<string | null>(null)

  async function handleFile(file: File) {
    setError(null)

    const lowerName = file.name.toLowerCase()
    if (!lowerName.endsWith('.gpx') && !lowerName.endsWith('.xml')) {
      setError('File must be a .gpx or .xml file.')
      return
    }
    if (file.size > 10 * 1024 * 1024) {
      setError('File is too large. Max 10 MB.')
      return
    }

    setStatus('uploading')
    const supabase = createClient()
    const storagePath = `${userId}/${raceId}.gpx`

    const { error: uploadErr } = await supabase.storage
      .from('gpx-files')
      .upload(storagePath, file, { upsert: true, contentType: 'application/gpx+xml' })

    if (uploadErr) {
      setError(`Upload failed: ${uploadErr.message}`)
      setStatus('error')
      return
    }

    setStatus('processing')
    startTransition(async () => {
      const result = await processGpxAction(raceId, storagePath)
      if (result?.error) {
        setError(result.error)
        setStatus('error')
      } else {
        setStatus('done')
      }
    })
  }

  // Compact mode: just a small replace button (used when GPX already exists)
  if (compact) {
    return (
      <div className="flex items-center gap-3">
        <input
          ref={inputRef}
          type="file"
          accept=".gpx,.xml,application/gpx+xml,application/xml,text/xml"
          className="hidden"
          onChange={(e) => {
            const file = e.target.files?.[0]
            if (file) handleFile(file)
            e.target.value = ''
          }}
        />
        {status === 'uploading' || status === 'processing' || isPending ? (
          <span className="mono text-xs text-[#707070]">
            {status === 'uploading' ? 'Uploading…' : 'Parsing…'}
          </span>
        ) : status === 'done' ? (
          <span className="mono text-xs text-[#7dd87d]">GPX updated.</span>
        ) : (
          <button
            onClick={() => inputRef.current?.click()}
            className="mono text-xs text-[#707070] transition-colors hover:text-[#b8b8b8]"
          >
            ↑ Replace GPX
          </button>
        )}
        {error && <span className="mono text-xs text-[#ff6b6b]">{error}</span>}
      </div>
    )
  }

  return (
    <div className="border border-[#222222] p-8">
      <div className="mb-5">
        <div className="label mb-2">Course file</div>
        <h2 className="display text-2xl font-light text-[#f5f5f5]">Upload GPX</h2>
      </div>
      <p className="mb-6 max-w-xl text-sm leading-relaxed text-[#b8b8b8]">
        Upload your course GPX file to generate elevation data, grade analysis, and key segment
        metrics. Re-upload at any time to update.
      </p>

      <input
        ref={inputRef}
        type="file"
        accept=".gpx,.xml,application/gpx+xml,application/xml,text/xml"
        className="hidden"
        onChange={(e) => {
          const file = e.target.files?.[0]
          if (file) handleFile(file)
          e.target.value = ''
        }}
      />

      {status === 'idle' || status === 'error' ? (
        <div
          className="flex cursor-pointer flex-col items-center justify-center border border-dashed border-[#2e2e2e] p-12 transition-colors hover:border-[#ff7a45]/40"
          onClick={() => inputRef.current?.click()}
          onDragOver={(e) => e.preventDefault()}
          onDrop={(e) => {
            e.preventDefault()
            const file = e.dataTransfer.files[0]
            if (file) handleFile(file)
          }}
        >
          <div className="mono mb-3 text-3xl text-[#4a4a4a]">↑</div>
          <div className="mono text-xs uppercase tracking-widest text-[#707070]">
            Drop GPX or click to browse
          </div>
          {error && (
            <div className="mono mt-4 text-xs text-[#ff6b6b]">{error}</div>
          )}
        </div>
      ) : status === 'uploading' ? (
        <div className="flex items-center gap-3 border border-[#222222] p-6">
          <div className="mono text-xs text-[#707070]">Uploading file...</div>
        </div>
      ) : status === 'processing' || isPending ? (
        <div className="flex items-center gap-3 border border-[#222222] p-6">
          <div className="mono text-xs text-[#707070]">Parsing course data...</div>
        </div>
      ) : (
        <div className="flex items-center gap-3 border border-[#2e2e2e] p-6">
          <div className="mono text-xs text-[#7dd87d]">Course data loaded.</div>
          <button
            onClick={() => { setStatus('idle'); setError(null) }}
            className="mono ml-auto text-xs text-[#707070] transition-colors hover:text-[#b8b8b8]"
          >
            Replace
          </button>
        </div>
      )}
    </div>
  )
}
