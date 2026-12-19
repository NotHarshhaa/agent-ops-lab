import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { ArrowLeft } from 'lucide-react'
import { Lab } from '@/components/lab'
import { INCIDENTS, findIncident } from '@/lib/incidents'

type Props = { params: Promise<{ id: string }> }

export const dynamicParams = false
export const generateStaticParams = () => INCIDENTS.map(({ id }) => ({ id }))

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const incident = findIncident((await params).id)
  if (!incident) return {}
  return {
    title: incident.title,
    description: `${incident.summary} Find the cause and decide which fixes the AI agents may run.`,
    alternates: { canonical: `/incidents/${incident.id}` }
  }
}

export default async function Page({ params }: Props) {
  const incident = findIncident((await params).id)
  if (!incident) notFound()
  return (
    <main className="site-shell pt-2 pb-16 sm:pt-6">
      <Link
        href="/incidents"
        className="-ml-3 inline-flex min-h-11 items-center gap-2 rounded-full px-3 font-medium text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft aria-hidden className="size-5" />
        All incidents
      </Link>
      <h1 className="mt-2 text-4xl font-semibold sm:text-5xl">{incident.title}</h1>
      <p className="mt-3 max-w-[62ch] text-lg text-muted-foreground">{incident.summary}</p>
      <Lab key={incident.id} incident={incident} />
    </main>
  )
}
