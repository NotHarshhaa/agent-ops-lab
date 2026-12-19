import type { Incident } from '../types'
import { cloudBill } from './cloud-bill'
import { crashLoop } from './crash-loop'
import { expiredCert } from './expired-cert'
import { fullDisk } from './full-disk'
import { leakedKey } from './leaked-key'
import { stuckRelease } from './stuck-release'

export const INCIDENTS: [Incident, ...Incident[]] = [
  crashLoop,
  fullDisk,
  stuckRelease,
  cloudBill,
  leakedKey,
  expiredCert
]

export const findIncident = (id: string) => INCIDENTS.find((incident) => incident.id === id)
