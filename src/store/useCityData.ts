import { create } from 'zustand'
import { demoCityData, registerCityData, type CityData } from '../data/cityGraph'
import { api, apiMode } from '../services/api'

/**
 * Şehir verisi deposu.
 *  - mock modu  → 'demo'      (backend tanımlı değil; yerel simülasyon verisi)
 *  - http modu  → 'loading' → 'live'  (backend pilot ağı)
 *                          ↘ 'fallback' (backend'e ulaşılamadı → yerel demo; kullanıcıya AÇIKÇA bildirilir)
 */
export type CityStatus = 'loading' | 'live' | 'demo' | 'fallback'

interface CityState {
  status: CityStatus
  error: string | null
  data: CityData
  load: () => Promise<void>
}

let inflight: Promise<void> | null = null

export const useCityData = create<CityState>()((set) => ({
  status: apiMode === 'http' ? 'loading' : 'demo',
  error: null,
  data: demoCityData(),
  load: () => {
    if (apiMode === 'mock') return Promise.resolve()
    inflight ??= api
      .getCityGraph()
      .then((d) => {
        registerCityData(d)
        set({ status: 'live', error: null, data: d })
      })
      .catch((e: Error) => {
        const d = demoCityData()
        registerCityData(d)
        set({ status: 'fallback', error: e.message || 'Bağlantı hatası', data: d })
      })
    return inflight
  },
}))

/** Veri hazır olana kadar bekler (mock modunda hemen döner). */
export const ensureCityData = () => useCityData.getState().load()

/** Sayfalarda kullanılan kısayol: etkin şehir verisi (değişince yeniden çizilir). */
export const useCity = () => useCityData((s) => s.data)
