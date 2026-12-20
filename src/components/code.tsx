'use client'

import { Button } from '@/components/m3/button'
import { SplitButton } from '@/components/m3/menu'
import { copyText, downloadText } from '@/components/m3/snackbar'

export function CopyButton({ text, label = 'Copy', className }: { text: string; label?: string; className?: string }) {
  return (
    <Button variant="tonal" icon="content_copy" onClick={() => copyText(text)} className={className}>
      {label}
    </Button>
  )
}

/** Downloads a file, with copying it in the menu. */
export function FileButton({ text, file }: { text: string; file: string }) {
  return (
    <SplitButton
      label="Download"
      icon="download"
      variant="filled"
      onClick={() => downloadText(text, file)}
      items={[{ label: 'Copy instead', icon: 'content_copy', onSelect: () => copyText(text) }]}
    />
  )
}

export function CodeBlock({ code, label }: { code: string; label: string }) {
  return (
    <pre
      tabIndex={0}
      aria-label={label}
      className="scroll-thin max-h-96 overflow-auto rounded-lg bg-surface-container-highest p-4 font-mono text-[0.8125rem] leading-relaxed"
    >
      {code}
    </pre>
  )
}
