'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useState, type ReactNode } from 'react'
import { Button } from '@/components/m3/button'
import { Carousel } from '@/components/m3/carousel'
import { Chip } from '@/components/m3/chip'
import { Icon, type IconName } from '@/components/m3/icon'
import { SearchBar } from '@/components/m3/search'
import { INCIDENTS } from '@/lib/incidents'
import { useScores } from '@/lib/store'
import type { Incident } from '@/lib/types'
import { cn } from '@/lib/utils'

const LOOKS: Record<string, { icon: IconName; shape: string }> = {
  'cloud-bill': { icon: 'payments_fill', shape: 'shape-cookie-12' },
  'crash-loop': { icon: 'deployed_code_fill', shape: 'shape-cookie-4' },
  'expired-cert': { icon: 'lock_fill', shape: 'shape-cookie-7' },
  'full-disk': { icon: 'hard_drive_fill', shape: 'shape-sunny' },
  'leaked-key': { icon: 'key_fill', shape: 'shape-clover' },
  'stuck-release': { icon: 'database_fill', shape: 'shape-cookie-9' }
}
const TONES = [
  { card: 'bg-primary-container text-on-primary-container', mark: 'bg-primary text-on-primary' },
  { card: 'bg-tertiary-container text-on-tertiary-container', mark: 'bg-tertiary text-on-tertiary' },
  { card: 'bg-secondary-container text-on-secondary-container', mark: 'bg-secondary text-on-secondary' }
]
const LEVELS = ['Easier', 'Medium', 'Harder'] as const

function IncidentCard({ incident: { id, title, summary, system, level } }: { incident: Incident }) {
  const [scores] = useScores()
  const look = LOOKS[id] ?? { icon: 'cloud_fill', shape: 'shape-cookie-9' }
  const { card, mark } = TONES[INCIDENTS.findIndex((incident) => incident.id === id) % TONES.length]!
  const spin = 'transition-[rotate] duration-700 ease-[cubic-bezier(0.38,1.21,0.22,1)]'
  return (
    <Link
      href={`/incidents/${id}`}
      className={cn(
        'state group flex h-full flex-col rounded-2xl p-6 -outline-offset-4 transition-[border-radius] duration-350 active:rounded-lg',
        card
      )}
    >
      <span className="flex items-start justify-between gap-3">
        <span className={cn('grid size-16 place-items-center group-hover:rotate-45', spin, look.shape, mark)}>
          <Icon name={look.icon} className={cn('size-7 group-hover:-rotate-45', spin)} />
        </span>
        <span className="type-label-lg rounded-full bg-surface-container-lowest/60 px-3 py-1">{level}</span>
      </span>
      <span className="type-label-lg mt-6">{system}</span>
      <span className="type-headline-sm mt-1">{title}</span>
      <span className="mt-2 grow">{summary}</span>
      <span className="type-label-lg mt-6 flex items-center gap-2">
        <Icon name={scores[id] === undefined ? 'play_arrow' : 'trophy_fill'} className="size-5" />
        {scores[id] === undefined ? 'Not played yet' : `Best score: ${scores[id]}`}
      </span>
    </Link>
  )
}

export function IncidentCarousel({ title, except }: { title: ReactNode; except?: string }) {
  return (
    <Carousel label="Incidents" title={title}>
      {INCIDENTS.filter(({ id }) => id !== except).map((incident) => (
        <li key={incident.id}>
          <IncidentCard incident={incident} />
        </li>
      ))}
    </Carousel>
  )
}

/** Every incident, with search, filters and a button that picks one. */
export function IncidentBrowser() {
  const router = useRouter()
  const [scores] = useScores()
  const [query, setQuery] = useState('')
  const [levels, setLevels] = useState<string[]>([])
  const [fresh, setFresh] = useState(false)
  const words = query.trim().toLowerCase()
  const found = INCIDENTS.filter(
    ({ id, title, summary, system, level }) =>
      `${title} ${summary} ${system}`.toLowerCase().includes(words) &&
      (levels.length === 0 || levels.includes(level)) &&
      (!fresh || scores[id] === undefined)
  )

  const surprise = () => {
    const unplayed = INCIDENTS.filter(({ id }) => scores[id] === undefined)
    const pool = unplayed.length ? unplayed : INCIDENTS
    router.push(`/incidents/${pool[Math.floor(Math.random() * pool.length)]!.id}`)
  }

  return (
    <>
      <div className="mb-5 flex flex-wrap items-center gap-x-5 gap-y-3">
        <SearchBar label="Search incidents" value={query} onChange={setQuery} className="w-full md:w-96" />
        <div role="group" aria-label="Difficulty" className="flex flex-wrap gap-2">
          {LEVELS.map((level) => (
            <Chip
              key={level}
              selected={levels.includes(level)}
              onClick={() =>
                setLevels(levels.includes(level) ? levels.filter((item) => item !== level) : [...levels, level])
              }
            >
              {level}
            </Chip>
          ))}
        </div>
        <label className="flex min-h-12 cursor-pointer items-center gap-3">
          <input
            type="checkbox"
            checked={fresh}
            onChange={(event) => setFresh(event.target.checked)}
            className="checkbox"
          />
          Only ones I haven’t played
        </label>
      </div>
      <p role="status" className="sr-only">
        {found.length} {found.length === 1 ? 'incident' : 'incidents'} shown
      </p>
      {found.length ? (
        <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {found.map((incident) => (
            <li key={incident.id}>
              <IncidentCard incident={incident} />
            </li>
          ))}
        </ul>
      ) : (
        <div className="flex flex-col items-center gap-4 rounded-2xl bg-surface-container-low px-6 py-14 text-center">
          <p>No incident matches that.</p>
          <Button
            variant="tonal"
            onClick={() => {
              setQuery('')
              setLevels([])
              setFresh(false)
            }}
          >
            Show all incidents
          </Button>
        </div>
      )}
      <div className="fab-place">
        <button type="button" onClick={surprise} className="fab state">
          <Icon name="casino" />
          Surprise me
        </button>
      </div>
    </>
  )
}
