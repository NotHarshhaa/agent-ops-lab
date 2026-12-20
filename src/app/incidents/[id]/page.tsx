import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { Lab } from '@/components/lab'
import { buttonClass } from '@/components/m3/button'
import { Icon } from '@/components/m3/icon'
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
    <main className="page grow pt-2 pb-16">
      <Link
        href="/incidents"
        className={buttonClass({ variant: 'text' }, '-ml-3')}
      >
        <Icon name="arrow_back" />
        All incidents
      </Link>
      <h1 className="mt-2 type-display">{incident.title}</h1>
      <p className="mt-3 max-w-[62ch] text-lg text-on-surface-variant">{incident.summary}</p>
      <Lab key={incident.id} incident={incident} />
    </main>
  )
}
