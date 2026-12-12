import type { DataProvenance, Material, ResourceCategory, ResourceFlow } from '../domain/types'

/**
 * Carbon Intelligence — GÖSTERİM AMAÇLI hesap motoru
 * ------------------------------------------------------------------
 * Katsayılar doğrulanmış emisyon faktörleri DEĞİLDİR. Arayüzde her zaman
 * "varsayım" etiketiyle gösterilir. Faz 2'de kaynak gösterilen
 * (ör. IPCC / ulusal envanter) katsayı tablosuyla değiştirilecektir.
 */
export const IMPACT_ASSUMPTION: DataProvenance = {
  kind: 'assumption',
  source: 'DÖNGÜ2053 gösterim katsayıları v0.1',
  note: 'Doğrulanmamış, yuvarlatılmış katsayılar. Karar desteği için kullanılamaz.',
}

/** Kategori bazlı ton başına kaçınılan tCO2e (varsayım) */
export const CO2_PER_TON: Record<ResourceCategory, number> = {
  organic: 0.4,
  metal: 1.4,
  industrial: 0.25,
  textile: 2.5,
  electronic: 1.8,
}

/** Birimden tona dönüşüm (varsayım) */
const TON_PER_UNIT: Record<Material['unit'], number> = {
  ton: 1,
  kg: 0.001,
  litre: 0.00092,
  adet: 0.004,
  MWh: 0,
  // Hacim → kütle için malzemeye özgü yoğunluk gerekir; tahmin edilmez, tonaja katılmaz.
  m3: 0,
}
/** MWh başına kaçınılan tCO2e (fosil ısı yerine atık ısı — varsayım) */
const CO2_PER_MWH = 0.2

export function flowTons(flow: ResourceFlow, m: Material): number {
  return flow.monthlyQuantity * TON_PER_UNIT[m.unit]
}

export function flowCo2(flow: ResourceFlow, m: Material): number {
  if (m.unit === 'MWh') return flow.monthlyQuantity * CO2_PER_MWH
  return flowTons(flow, m) * CO2_PER_TON[m.category]
}

export function flowValue(flow: ResourceFlow, m: Material): number {
  return flow.monthlyQuantity * m.unitValueTRY
}

export const fmtInt = (n: number) => new Intl.NumberFormat('tr-TR', { maximumFractionDigits: 0 }).format(n)
export const fmt1 = (n: number) => new Intl.NumberFormat('tr-TR', { maximumFractionDigits: 1 }).format(n)
export const fmtTRY = (n: number) => {
  if (n >= 1_000_000) return `₺${fmt1(n / 1_000_000)} Mn`
  if (n >= 1_000) return `₺${fmt1(n / 1_000)} B`
  return `₺${fmtInt(n)}`
}
