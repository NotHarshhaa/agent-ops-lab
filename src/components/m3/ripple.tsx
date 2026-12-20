'use client'

import { useEffect } from 'react'

/** Grows the state layer of whatever is pressed from the point of the press. */
export function Ripple() {
  useEffect(() => {
    const press = (event: PointerEvent) => {
      const target = (event.target as Element).closest?.('.state')
      if (!target || target.matches(':disabled') || matchMedia('(prefers-reduced-motion: reduce)').matches) return
      const box = target.getBoundingClientRect()
      const at = `${event.clientX - box.left}px ${event.clientY - box.top}px`
      const full = `circle(${Math.hypot(box.width, box.height)}px at ${at})`
      target.animate(
        [
          { clipPath: `circle(8px at ${at})`, opacity: 0.18 },
          { clipPath: full, opacity: 0.14, offset: 0.6 },
          { clipPath: full, opacity: 0 }
        ],
        { duration: 550, easing: 'cubic-bezier(0.2, 0, 0, 1)', pseudoElement: '::before' }
      )
    }
    document.addEventListener('pointerdown', press)
    return () => document.removeEventListener('pointerdown', press)
  }, [])
  return null
}
