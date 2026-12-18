import type { Incident } from '../types'
import { cloudBill } from './cloud-bill'
import { crashLoop } from './crash-loop'
import { stuckRelease } from './stuck-release'

export const INCIDENTS: [Incident, ...Incident[]] = [crashLoop, stuckRelease, cloudBill]
