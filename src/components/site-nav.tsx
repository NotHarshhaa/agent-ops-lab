'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { IconButton } from '@/components/m3/button'
import { Icon, type IconName } from '@/components/m3/icon'
import { toChanges } from '@/lib/guard/exports'
import { INCIDENTS } from '@/lib/incidents'
import { usePolicy, useRail, useScores } from '@/lib/store'
import { cn } from '@/lib/utils'

const LINKS: { href: string; label: string; icon: IconName; active: IconName }[] = [
  { href: '/', label: 'Check', icon: 'terminal', active: 'terminal' },
  { href: '/guardrails', label: 'Guardrails', icon: 'shield', active: 'shield_fill' },
  { href: '/incidents', label: 'Incidents', icon: 'siren', active: 'siren_fill' },
  { href: '/cost', label: 'Cost', icon: 'calculate', active: 'calculate_fill' }
]

const isCurrent = (pathname: string, href: string) => (href === '/' ? pathname === '/' : pathname.startsWith(href))

/** What each badge counts: incidents left to play, and rules the visitor changed. */
function useBadges(): Record<string, { count: number; meaning: string }> {
  const [scores] = useScores()
  const [policy] = usePolicy()
  return {
    '/incidents': { count: INCIDENTS.filter(({ id }) => scores[id] === undefined).length, meaning: 'not played' },
    '/guardrails': { count: Object.keys(toChanges(policy)).length, meaning: 'changed' }
  }
}

function Badge({ count, meaning, className }: { count: number; meaning: string; className?: string }) {
  return (
    <span className={cn('badge', className)}>
      <span aria-hidden>{count}</span>
      <span className="sr-only">
        ({count} {meaning})
      </span>
    </span>
  )
}

/** Navigation rail, which can expand to show its labels beside the icons. */
export function NavRail() {
  const pathname = usePathname()
  const badges = useBadges()
  const [open, setOpen] = useRail()
  return (
    <div
      className={cn(
        'sticky top-0 z-50 flex h-dvh shrink-0 flex-col gap-8 bg-surface-container-low py-3 transition-[width] duration-500 ease-[cubic-bezier(0.38,1.21,0.22,1)] max-sm:hidden',
        open ? 'w-56' : 'w-24'
      )}
    >
      <IconButton
        icon={open ? 'menu_open' : 'menu'}
        label={open ? 'Collapse the menu' : 'Expand the menu'}
        aria-expanded={open}
        onClick={() => setOpen(!open)}
        className="ml-7"
      />
      <nav aria-label="Primary" className={cn('flex flex-col', open ? 'gap-1 px-4' : 'gap-3 px-2')}>
        {LINKS.map(({ href, label, icon, active }) => {
          const current = isCurrent(pathname, href)
          const badge = badges[href]
          return (
            <Link
              key={href}
              href={href}
              aria-current={current ? 'page' : undefined}
              className={cn(
                'group flex items-center transition-colors',
                open ? 'state h-14 gap-3 rounded-full px-4' : 'flex-col gap-1 rounded-lg',
                current ? 'text-on-secondary-container' : 'text-on-surface-variant',
                open && current && 'bg-secondary-container'
              )}
            >
              <span
                className={cn(
                  'relative grid place-items-center',
                  !open && 'h-8 w-14 rounded-full transition-colors',
                  !open && (current ? 'bg-secondary-container' : 'group-hover:bg-on-surface/8')
                )}
              >
                <Icon name={current ? active : icon} />
                {!open && badge && badge.count > 0 && <Badge {...badge} className="absolute top-0.5 left-8" />}
              </span>
              <span className={cn(open ? 'type-label-lg' : 'type-label-md', current && 'font-semibold')}>{label}</span>
              {open && badge && badge.count > 0 && <Badge {...badge} className="ml-auto" />}
            </Link>
          )
        })}
      </nav>
    </div>
  )
}

/** Navigation bar, for phones. */
export function BottomNav() {
  const pathname = usePathname()
  const badges = useBadges()
  return (
    <nav
      aria-label="Primary"
      className="fixed inset-x-0 bottom-0 z-40 grid grid-cols-4 bg-surface-container pb-[env(safe-area-inset-bottom)] sm:hidden"
    >
      {LINKS.map(({ href, label, icon, active }) => {
        const current = isCurrent(pathname, href)
        const badge = badges[href]
        return (
          <Link
            key={href}
            href={href}
            aria-current={current ? 'page' : undefined}
            className={cn(
              'type-label-md flex h-16 flex-col items-center justify-center gap-1 -outline-offset-4',
              current ? 'font-semibold text-secondary' : 'text-on-surface-variant'
            )}
          >
            <span
              className={cn(
                'relative grid h-8 w-14 place-items-center rounded-full transition-colors',
                current && 'bg-secondary-container text-on-secondary-container'
              )}
            >
              <Icon name={current ? active : icon} />
              {badge && badge.count > 0 && <Badge {...badge} className="absolute top-0.5 left-8" />}
            </span>
            {label}
          </Link>
        )
      })}
    </nav>
  )
}
