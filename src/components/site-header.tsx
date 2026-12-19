import Image from 'next/image'
import Link from 'next/link'
import { TopNav } from '@/components/site-nav'
import { ThemeToggle } from '@/components/theme-toggle'

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-40 bg-background/85 backdrop-blur-md">
      <div className="site-shell flex h-16 items-center justify-between gap-4">
        <Link href="/" className="flex min-h-11 items-center gap-2.5 font-heading text-lg font-semibold">
          <Image src="/logo.svg" alt="" width={28} height={28} priority className="size-7" />
          Agent Ops Lab
        </Link>
        <div className="flex items-center gap-3">
          <TopNav />
          <ThemeToggle />
        </div>
      </div>
    </header>
  )
}
