import Image from 'next/image'
import Link from 'next/link'
import { ThemeToggle } from '@/components/theme-toggle'

export function SiteHeader() {
  return (
    <header className="app-bar">
      <div className="page flex h-16 items-center justify-between gap-4">
        <Link href="/" className="state type-title-lg -ml-3 flex min-h-12 items-center gap-2.5 rounded-full px-3">
          <Image src="/logo.svg" alt="" width={28} height={28} priority className="size-7" />
          Agent Ops Lab
        </Link>
        <ThemeToggle />
      </div>
    </header>
  )
}
