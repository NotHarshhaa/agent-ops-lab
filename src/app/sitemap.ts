import type { MetadataRoute } from 'next'
import { INCIDENTS } from '@/lib/incidents'
import { SITE_URL } from '@/lib/site'

export default function sitemap(): MetadataRoute.Sitemap {
  const paths = ['', '/guardrails', '/incidents', '/cost', ...INCIDENTS.map(({ id }) => `/incidents/${id}`)]
  return paths.map((path) => ({ url: SITE_URL + path }))
}
