/**
 * Servis katmanı — UI yalnızca bu arayüzle konuşur.
 * ------------------------------------------------------------------
 * Faz 1: MockService (yerel simülasyon verisi + tarayıcıda çalışan algoritmalar)
 * Faz 2: HttpService → Python FastAPI (multimodal AI, OCR, LLM, embedding, graf motoru)
 *
 * Geçiş için yalnızca `VITE_API_BASE` tanımlamak yeterli olacak.
 */
import type { Organization, ResourceFlow, WastePassport } from '../domain/types'
import { FLOWS, ORGANIZATIONS } from '../data/cityGraph'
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
  getOrganizations(): Promise<Organization[]>
  getFlows(): Promise<ResourceFlow[]>
  discoverLoops(opts: { maxLength: number }): Promise<LoopDiscoveryOutput>
  analyzeMaterial(req: PassportAnalysisRequest): Promise<PassportAnalysisResponse>
  getDemoPassport(): Promise<WastePassport>
}

class MockService implements DonguService {
  async getOrganizations() {
    return ORGANIZATIONS
  }
  async getFlows() {
    return FLOWS
  }
  async discoverLoops(opts: { maxLength: number }) {
    return discoverLoops({ maxLength: opts.maxLength })
  }
  async analyzeMaterial(): Promise<PassportAnalysisResponse> {
    // Bilinçli olarak sahte analiz ÜRETMİYORUZ.
    return {
      status: 'not-connected',
      message: 'Waste Passport AI motoru Faz 2\'de bağlanacak. Yüklediğiniz dosya için uydurma sonuç üretilmez.',
    }
  }
  async getDemoPassport() {
    return DEMO_PASSPORT
  }
}

class HttpService implements DonguService {
  constructor(private base: string) {}
  private async j<T>(path: string, init?: RequestInit): Promise<T> {
    const r = await fetch(`${this.base}${path}`, init)
    if (!r.ok) throw new Error(`API ${r.status}`)
    return r.json() as Promise<T>
  }
  getOrganizations() {
    return this.j<Organization[]>('/api/v1/organizations')
  }
  getFlows() {
    return this.j<ResourceFlow[]>('/api/v1/flows')
  }
  discoverLoops(opts: { maxLength: number }) {
    return this.j<LoopDiscoveryOutput>(`/api/v1/loops/discover?max_length=${opts.maxLength}`, { method: 'POST' })
  }
  analyzeMaterial(req: PassportAnalysisRequest) {
    const body = new FormData()
    body.set('mode', req.mode)
    if (req.file) body.set('file', req.file)
    if (req.text) body.set('text', req.text)
    return this.j<PassportAnalysisResponse>('/api/v1/passports/analyze', { method: 'POST', body })
  }
  getDemoPassport() {
    return this.j<WastePassport>('/api/v1/passports/demo')
  }
}

const base = import.meta.env.VITE_API_BASE as string | undefined
export const api: DonguService = base ? new HttpService(base) : new MockService()
export const apiMode = base ? 'http' : 'mock'
