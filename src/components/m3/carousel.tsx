'use client'

import { useRef, type ReactNode } from 'react'
import { IconButton } from '@/components/m3/button'

export function Carousel({ label, title, children }: { label: string; title: ReactNode; children: ReactNode }) {
  const list = useRef<HTMLUListElement>(null)
  const move = (direction: 1 | -1) =>
    list.current?.scrollBy({ left: direction * list.current.clientWidth * 0.75, behavior: 'smooth' })
  return (
    <>
      <div className="mb-5 flex items-end justify-between gap-6">
        {title}
        <div className="flex gap-1 max-sm:hidden">
          <IconButton icon="chevron_left" label="Previous" variant="tonal" onClick={() => move(-1)} />
          <IconButton icon="chevron_right" label="Next" variant="tonal" tip="end" onClick={() => move(1)} />
        </div>
      </div>
      <ul ref={list} aria-label={label} className="carousel">
        {children}
      </ul>
    </>
  )
}
