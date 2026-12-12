import type { CircularLoop, ResourceCategory, ResourceFlow } from '../domain/types'
import { VERIFICATION_META } from '../domain/categories'
import { getCityData, materialById } from '../data/cityGraph'
import { findElementaryCycles, rotateCycle, type CycleSearchStats } from './cycles'
import { IMPACT_ASSUMPTION, flowCo2, flowTons, flowValue } from './impact'

export interface RankedLoop extends CircularLoop {
  score: number
}

export interface LoopDiscoveryOutput {
  loops: RankedLoop[]
  stats: CycleSearchStats
  /** DFS ziyaret sırası (görsel tekrar oynatma için, sınırlı) */
  trace: string[]
}

/** Bir düğüm dizisini (döngü) gerçek akış kenarlarına çevirir. Çoklu kenarda en değerlisi seçilir. */
export function cycleToFlows(cycle: string[], flows: ResourceFlow[]): ResourceFlow[] {
  return cycle.map((from, i) => {
    const to = cycle[(i + 1) % cycle.length]
    const candidates = flows.filter((f) => f.from === from && f.to === to)
    if (candidates.length === 0) throw new Error(`Kenar yok: ${from} → ${to}`)
    return candidates.reduce((a, b) => (flowValue(b, materialById(b.materialId)) > flowValue(a, materialById(a.materialId)) ? b : a))
  })
}

export function buildLoop(cycle: string[], flows: ResourceFlow[]): RankedLoop {
  const fs = cycleToFlows(cycle, flows)
  const mats = fs.map((f) => materialById(f.materialId))
  const value = fs.reduce((s, f, i) => s + flowValue(f, mats[i]), 0)
  const co2 = fs.reduce((s, f, i) => s + flowCo2(f, mats[i]), 0)
  const tons = fs.reduce((s, f, i) => s + flowTons(f, mats[i]), 0)
  // Güven: kenar doğrulama ağırlıklarının geometrik ortalaması
  const confidence = Math.pow(
    fs.reduce((p, f) => p * VERIFICATION_META[f.verification].weight, 1),
    1 / fs.length,
  )
  const categories = [...new Set(mats.map((m) => m.category))] as ResourceCategory[]
  const requirements = [...new Set(fs.flatMap((f) => f.requirements))]
  return {
    id: `loop-${cycle.join('>')}`,
    nodeIds: cycle,
    flowIds: fs.map((f) => f.id),
    stages: cycle.length,
    categories,
    economic: { valueTRYPerMonth: value, provenance: { ...IMPACT_ASSUMPTION, kind: 'computed' } },
    environmental: { co2eTonsPerMonth: co2, rawMaterialTonsPerMonth: tons, provenance: IMPACT_ASSUMPTION },
    confidence,
    requirements,
    physicallyValidated: false,
    score: 0,
  }
}

/**
 * Şehir grafında döngüleri keşfeder ve sıralar.
 * Skor = 0.45·güven + 0.30·norm(değer) + 0.25·norm(CO2) — ağırlıklar ayarlanabilir.
 */
export function discoverLoops(opts: { maxLength?: number; flows?: ResourceFlow[]; nodeIds?: string[] } = {}): LoopDiscoveryOutput {
  const city = getCityData()
  const flows = opts.flows ?? city.flows
  const nodeIds = opts.nodeIds ?? city.organizations.map((o) => o.id)
  const trace: string[] = []
  const { cycles, stats } = findElementaryCycles(nodeIds, flows, { maxLength: opts.maxLength ?? 6, trace })
  const loops = cycles.map((c) => buildLoop(rotateCycle(c, c.includes('cafes') ? 'cafes' : c[0]), flows))
  const maxV = Math.max(1, ...loops.map((l) => l.economic.valueTRYPerMonth))
  const maxC = Math.max(1e-9, ...loops.map((l) => l.environmental.co2eTonsPerMonth))
  for (const l of loops) {
    l.score = 0.45 * l.confidence + 0.3 * Math.sqrt(l.economic.valueTRYPerMonth / maxV) + 0.25 * Math.sqrt(l.environmental.co2eTonsPerMonth / maxC)
  }
  loops.sort((a, b) => b.score - a.score)
  return { loops, stats, trace }
}
