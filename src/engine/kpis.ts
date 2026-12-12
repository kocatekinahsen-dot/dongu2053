import { CATEGORY_ORDER } from '../domain/categories'
import type { ResourceCategory } from '../domain/types'
import { FLOWS, ORGANIZATIONS, materialById } from '../data/cityGraph'
import { flowCo2, flowTons, flowValue } from './impact'

/** Kontrol merkezi KPI'ları — simülasyon grafından HESAPLANIR (sabit sayı yazılmaz). */
export function computeCityKpis(loopCount: number) {
  let tons = 0
  let value = 0
  let co2 = 0
  let socialItems = 0
  const byCategory: Record<ResourceCategory, number> = { organic: 0, metal: 0, industrial: 0, textile: 0, electronic: 0 }
  for (const f of FLOWS) {
    const m = materialById(f.materialId)
    const t = flowTons(f, m)
    tons += t
    value += flowValue(f, m)
    co2 += flowCo2(f, m)
    byCategory[m.category] += t
    if (m.unit === 'adet' && (m.category === 'electronic')) socialItems += f.monthlyQuantity
  }
  const providers = ORGANIZATIONS.reduce((s, o) => s + (o.representsCount ?? 1), 0)
  return {
    tons,
    value,
    co2,
    providers,
    loops: loopCount,
    socialItems,
    byCategory: CATEGORY_ORDER.map((c) => ({ category: c, tons: byCategory[c] })),
  }
}
