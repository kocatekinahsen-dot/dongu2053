/**
 * Servis katmanı — UI yalnızca bu arayüzle konuşur.
 * ------------------------------------------------------------------
 * MockService: yerel demo verisi (backend yok / Vercel varsayılanı)
 * HttpService: Python FastAPI backend (Faz 02) — `VITE_API_BASE` tanımlanınca etkin.
 *
 * Döngü keşfi her iki modda da tarayıcıdaki TypeScript motorunda (Tarjan/Johnson)
 * çalışır; HTTP modunda motor backend'den gelen kuruluş-akış grafını kullanır.
 */
import type { DataProvenance, Material, Organization, ProvenanceKind, ProvenanceStatus, ResourceFlow, WastePassport } from '../domain/types'
import { demoCityData, getCityData, type CityData } from '../data/cityGraph'
import { DEMO_PASSPORT } from '../data/demo'
import { discoverLoops, type LoopDiscoveryOutput } from '../engine/loops'

export interface PassportAnalysisRequest {
  mode: 'photo' | 'report' | 'text'
  file?: File
  text?: string
}

export type PassportAnalysisResponse =
  | { status: 'not-connected'; message: string }
  | { status: 'ok'; passport: WastePassport }

export interface DonguService {
  getCityGraph(): Promise<CityData>
  getOrganizations(): Promise<Organization[]>
  getFlows(): Promise<ResourceFlow[]>
  discoverLoops(opts: { maxLength: number }): Promise<LoopDiscoveryOutput>
  analyzeMaterial(req: PassportAnalysisRequest): Promise<PassportAnalysisResponse>
  getDemoPassport(): Promise<WastePassport>
}

const NOT_CONNECTED: { status: 'not-connected'; message: string } = {
  status: 'not-connected',
  message: 'Waste Passport AI motoru henüz bağlı değil (Faz 03). Yüklediğiniz dosya için uydurma sonuç üretilmez.',
}

/** Döngü keşfi her zaman etkin şehir verisi üzerinde, yerel TS motorunda çalışır. */
const localLoops = (maxLength: number) => {
  const c = getCityData()
  return discoverLoops({ maxLength, flows: c.flows, nodeIds: c.organizations.map((o) => o.id) })
}

class MockService implements DonguService {
  async getCityGraph() {
    return demoCityData()
  }
  async getOrganizations() {
    return getCityData().organizations
  }
  async getFlows() {
    return getCityData().flows
  }
  async discoverLoops(opts: { maxLength: number }) {
    return localLoops(opts.maxLength)
  }
  async analyzeMaterial(): Promise<PassportAnalysisResponse> {
    // Bilinçli olarak sahte analiz ÜRETMİYORUZ.
    return NOT_CONNECTED
  }
  async getDemoPassport() {
    return DEMO_PASSPORT
  }
}

/* ---------------- Backend yanıtı → frontend modeli ---------------- */
interface ApiProvenance {
  status: ProvenanceStatus
  effective_status: ProvenanceStatus
  derived_from: ProvenanceStatus[]
  kind: ProvenanceKind
  source: string
  source_ids?: string[]
  note?: string
  updatedAt?: string
}
interface ApiCityGraph {
  organizations: (Omit<Organization, 'provenance'> & { provenance: ApiProvenance })[]
  flows: (Omit<ResourceFlow, 'provenance'> & { provenance: ApiProvenance })[]
  materials: Material[]
}

export const toProvenance = (p: ApiProvenance): DataProvenance => ({
  kind: p.kind,
  source: p.source,
  note: p.note,
  updatedAt: p.updatedAt,
  status: p.status,
  effectiveStatus: p.effective_status,
  derivedFrom: p.derived_from,
  sourceIds: p.source_ids,
})

export function mapCityGraph(g: ApiCityGraph): CityData {
  if (!Array.isArray(g.organizations) || !Array.isArray(g.flows) || !Array.isArray(g.materials)) {
    throw new Error('Beklenmeyen API yanıtı')
  }
  if (g.organizations.length === 0) throw new Error('API boş kuruluş listesi döndü (seed çalıştırıldı mı?)')
  const orgIds = new Set(g.organizations.map((o) => o.id))
  const matIds = new Set(g.materials.map((m) => m.id))
  const flows = g.flows.filter((f) => orgIds.has(f.from) && orgIds.has(f.to) && matIds.has(f.materialId))
  return {
    organizations: g.organizations.map((o) => ({ ...o, provenance: toProvenance(o.provenance) })),
    flows: flows.map((f) => ({ ...f, provenance: toProvenance(f.provenance) })),
    materials: g.materials,
  }
}

class HttpService implements DonguService {
  constructor(private base: string) {}
  private async j<T>(path: string, init?: RequestInit, timeoutMs = 8000): Promise<T> {
    const ctl = new AbortController()
    const t = setTimeout(() => ctl.abort(), timeoutMs)
    try {
      const r = await fetch(`${this.base}${path}`, { ...init, signal: ctl.signal })
      if (!r.ok) throw new Error(`API ${r.status}`)
      return (await r.json()) as T
    } catch (e) {
      if ((e as Error).name === 'AbortError') throw new Error('API zaman aşımı')
      throw e
    } finally {
      clearTimeout(t)
    }
  }
  async getCityGraph() {
    return mapCityGraph(await this.j<ApiCityGraph>('/api/v1/city-graph'))
  }
  async getOrganizations() {
    return getCityData().organizations
  }
  async getFlows() {
    return getCityData().flows
  }
  async discoverLoops(opts: { maxLength: number }) {
    return localLoops(opts.maxLength)
  }
  async analyzeMaterial(req: PassportAnalysisRequest): Promise<PassportAnalysisResponse> {
    // Dosya backend'e GÖNDERİLMEZ: bu fazda dosya yükleme uç noktası bilinçli olarak yok.
    try {
      const r = await fetch(`${this.base}/api/v1/passports/analyze`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ mode: req.mode }),
      })
      const body = (await r.json()) as { status?: string; message?: string }
      if (body.status === 'not-connected') return { status: 'not-connected', message: body.message ?? NOT_CONNECTED.message }
      return NOT_CONNECTED
    } catch {
      return NOT_CONNECTED
    }
  }
  async getDemoPassport() {
    return DEMO_PASSPORT
  }
}

const base = (import.meta.env.VITE_API_BASE as string | undefined)?.replace(/\/+$/, '')
export const api: DonguService = base ? new HttpService(base) : new MockService()
export const apiMode: 'http' | 'mock' = base ? 'http' : 'mock'
export const apiBase = base ?? null
