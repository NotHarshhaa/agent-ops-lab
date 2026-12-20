import { useCallback, useMemo, useSyncExternalStore } from 'react'
import type { Tool, Verdict } from './guard/engine.mjs'

const listeners = new Set<() => void>()
const subscribe = (listener: () => void) => {
  listeners.add(listener)
  window.addEventListener('storage', listener)
  return () => {
    listeners.delete(listener)
    window.removeEventListener('storage', listener)
  }
}

const read = (key: string) => {
  try {
    return localStorage.getItem(key)
  } catch {
    return null
  }
}

/** Keeps a small value in this browser. Every component that uses the same key stays in step. */
export function useStored<T extends object>(key: string, initial: T): [T, (next: T) => void] {
  const raw = useSyncExternalStore(
    subscribe,
    () => read(key),
    () => null
  )
  const value = useMemo(() => {
    try {
      return raw ? { ...initial, ...(JSON.parse(raw) as T) } : initial
    } catch {
      return initial
    }
  }, [raw, initial])
  const set = useCallback(
    (next: T) => {
      try {
        localStorage.setItem(key, JSON.stringify(next))
      } catch {
        // Private windows can refuse storage. The page still works without it.
      }
      listeners.forEach((listener) => listener())
    },
    [key]
  )
  return [value, set]
}

export type Policy = { off: Tool[]; verdicts: Record<string, Verdict> }
const DEFAULT_POLICY: Policy = { off: [], verdicts: {} }
export const usePolicy = () => useStored('agent-ops-lab:policy', DEFAULT_POLICY)

const NO_SCORES: Record<string, number> = {}
/** Best score per incident. */
export const useScores = () => useStored('agent-ops-lab:scores', NO_SCORES)

export type Palette = 'teal' | 'violet' | 'blue' | 'coral'
const PALETTE_KEY = 'agent-ops-lab:palette'
const DEFAULT_PALETTE: { name: Palette } = { name: 'teal' }
/** The color scheme. `PALETTE_SCRIPT` in lib/palette.ts applies a saved one on load. */
export function usePalette(): [Palette, (next: Palette) => void] {
  const [{ name }, set] = useStored(PALETTE_KEY, DEFAULT_PALETTE)
  return [
    name,
    (next) => {
      document.documentElement.dataset.palette = next
      set({ name: next })
    }
  ]
}

const DEFAULT_RAIL = { open: false }
/** Whether the navigation rail is expanded. */
export function useRail(): [boolean, (open: boolean) => void] {
  const [{ open }, set] = useStored('agent-ops-lab:rail', DEFAULT_RAIL)
  return [open, (next) => set({ open: next })]
}
