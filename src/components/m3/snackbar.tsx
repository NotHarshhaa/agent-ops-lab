'use client'

import { useEffect, useSyncExternalStore } from 'react'
import { IconButton } from '@/components/m3/button'

type Message = { id: number; text: string; action?: { label: string; onClick: () => void } }

let current: Message | null = null
let count = 0
const listeners = new Set<() => void>()
const show = (message: Message | null) => {
  current = message
  listeners.forEach((listener) => listener())
}
const subscribe = (listener: () => void) => {
  listeners.add(listener)
  return () => void listeners.delete(listener)
}

/** Shows a short message at the bottom of the screen. A new one replaces the last. */
export const snackbar = (text: string, action?: Message['action']) => show({ id: ++count, text, action })

export const copyText = (text: string) =>
  navigator.clipboard.writeText(text).then(
    () => snackbar('Copied to the clipboard'),
    () => snackbar('Couldn’t copy. Your browser blocked it.')
  )

export const downloadText = (text: string, file: string) => {
  const url = URL.createObjectURL(new Blob([text], { type: 'text/plain' }))
  const link = document.createElement('a')
  link.href = url
  link.download = file
  link.click()
  URL.revokeObjectURL(url)
  snackbar(`Downloaded ${file}`)
}

export function SnackbarHost() {
  const message = useSyncExternalStore(
    subscribe,
    () => current,
    () => null
  )
  useEffect(() => {
    if (!message) return
    const timer = setTimeout(() => show(null), message.action ? 8000 : 4000)
    return () => clearTimeout(timer)
  }, [message])
  return (
    <div role="status">
      {message && (
        <div key={message.id} className="snackbar">
          <span className="flex-1 py-1.5">{message.text}</span>
          {message.action && (
            <button
              type="button"
              onClick={() => {
                message.action?.onClick()
                show(null)
              }}
              className="btn state btn-text text-inverse-primary"
            >
              {message.action.label}
            </button>
          )}
          <IconButton icon="close" label="Dismiss" tip="top" onClick={() => show(null)} className="text-inherit" />
        </div>
      )}
    </div>
  )
}
