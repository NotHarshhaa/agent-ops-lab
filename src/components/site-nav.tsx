'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { Calculator, ShieldCheck, Siren, Terminal, type LucideIcon } from 'lucide-react'
import { cn } from '@/lib/utils'

const LINKS: { href: string; label: string; icon: LucideIcon }[] = [
  { href: '/', label: 'Check', icon: Terminal },
  { href: '/guardrails', label: 'Guardrails', icon: ShieldCheck },
  { href: '/incidents', label: 'Incidents', icon: Siren },
  { href: '/cost', label: 'Cost', icon: Calculator }
]

const isCurrent = (pathname: string, href: string) => (href === '/' ? pathname === '/' : pathname.startsWith(href))

export function TopNav() {
  const pathname = usePathname()
  return (
    <nav aria-label="Primary" className="flex gap-1 max-sm:hidden">
      {LINKS.map(({ href, label }) => {
        const current = isCurrent(pathname, href)
        return (
          <Link
            key={href}
            href={href}
            aria-current={current ? 'page' : undefined}
            className={cn(
              'inline-flex h-11 items-center rounded-full px-4 text-sm font-medium transition-colors',
              current ? 'bg-tonal text-tonal-foreground' : 'text-muted-foreground hover:bg-muted hover:text-foreground'
            )}
          >
            {label}
          </Link>
        )
      })}
    </nav>
  )
}

/** Material 3 navigation bar, for phones. */
export function BottomNav() {
  const pathname = usePathname()
  return (
    <nav
      aria-label="Primary"
      className="fixed inset-x-0 bottom-0 z-50 grid grid-cols-4 border-t border-border bg-card pb-[env(safe-area-inset-bottom)] sm:hidden"
    >
      {LINKS.map(({ href, label, icon: Icon }) => {
        const current = isCurrent(pathname, href)
        return (
          <Link
            key={href}
            href={href}
            aria-current={current ? 'page' : undefined}
            className={cn(
              'flex flex-col items-center gap-1 py-2.5 text-xs font-medium -outline-offset-4',
              !current && 'text-muted-foreground'
            )}
          >
            <span
              className={cn(
                'grid h-8 w-16 place-items-center rounded-full transition-colors',
                current && 'bg-tonal text-tonal-foreground'
              )}
            >
              <Icon aria-hidden className="size-5.5" />
            </span>
            {label}
          </Link>
        )
      })}
    </nav>
  )
}
