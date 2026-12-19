'use client'

import Link from 'next/link'
import { ArrowRight } from 'lucide-react'
import { INCIDENTS } from '@/lib/incidents'
import { useScores } from '@/lib/store'

export function IncidentGrid({ limit, except }: { limit?: number; except?: string }) {
  const [scores] = useScores()
  return (
    <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
      {INCIDENTS.filter(({ id }) => id !== except)
        .slice(0, limit)
        .map(({ id, title, summary, system, level }) => (
          <li key={id}>
            <Link
              href={`/incidents/${id}`}
              className="group flex h-full flex-col rounded-2xl bg-card p-6 transition-[background-color,border-radius] duration-200 hover:rounded-3xl hover:bg-tonal"
            >
              <span className="flex items-center justify-between gap-3 text-sm text-muted-foreground">
                <span>{system}</span>
                <span>{level}</span>
              </span>
              <span className="mt-3 font-heading text-2xl leading-tight font-semibold">{title}</span>
              <span className="mt-2 grow text-muted-foreground">{summary}</span>
              <span className="mt-5 flex items-center justify-between gap-3 font-medium">
                {scores[id] === undefined ? 'Not played yet' : `Best score: ${scores[id]}`}
                <ArrowRight aria-hidden className="size-5 transition-transform group-hover:translate-x-1" />
              </span>
            </Link>
          </li>
        ))}
    </ul>
  )
}
