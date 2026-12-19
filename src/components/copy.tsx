'use client'

import { useEffect, useState } from 'react'
import { Check, Copy, Download } from 'lucide-react'
import { cn } from '@/lib/utils'

export function CopyButton({ text, label = 'Copy', className }: { text: string; label?: string; className?: string }) {
  const [state, setState] = useState<'idle' | 'copied' | 'failed'>('idle')
  useEffect(() => {
    if (state === 'idle') return
    const timer = setTimeout(() => setState('idle'), 2000)
    return () => clearTimeout(timer)
  }, [state])
  return (
    <button
      type="button"
      onClick={() =>
        navigator.clipboard.writeText(text).then(
          () => setState('copied'),
          () => setState('failed')
        )
      }
      className={cn('button button-tonal min-h-11 px-4 text-sm', className)}
    >
      {state === 'copied' ? <Check aria-hidden /> : <Copy aria-hidden />}
      <span aria-live="polite">{state === 'copied' ? 'Copied' : state === 'failed' ? 'Couldn’t copy' : label}</span>
    </button>
  )
}

export function DownloadButton({ text, file, primary }: { text: string; file: string; primary?: boolean }) {
  return (
    <button
      type="button"
      onClick={() => {
        const url = URL.createObjectURL(new Blob([text], { type: 'text/plain' }))
        const link = document.createElement('a')
        link.href = url
        link.download = file
        link.click()
        URL.revokeObjectURL(url)
      }}
      className={cn('button min-h-11 px-4 text-sm', !primary && 'button-tonal')}
    >
      <Download aria-hidden />
      Download
    </button>
  )
}

export function CodeBlock({ code, label }: { code: string; label: string }) {
  return (
    <pre
      tabIndex={0}
      aria-label={label}
      className="styled-scrollbar max-h-96 overflow-auto rounded-xl bg-muted p-4 font-mono text-[0.8125rem] leading-relaxed"
    >
      {code}
    </pre>
  )
}
