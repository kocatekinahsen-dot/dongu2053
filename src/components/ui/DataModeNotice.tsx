import { useState } from 'react'
import { useCityData } from '../../store/useCityData'
import { apiBase } from '../../services/api'

/**
 * Veri modu bildirimi — kullanıcı hangi veriyi gördüğünü HER ZAMAN bilir.
 * Sessiz geri dönüş (silent fallback) yoktur: backend'e ulaşılamazsa bu bildirim söyler.
 */
const TEXT = {
  loading: { tag: 'Yükleniyor', dot: 'bg-ash animate-pulse', body: 'Karabük pilot ağı backend’den yükleniyor…' },
  live: { tag: 'Canlı API', dot: 'bg-saffron', body: 'Veri DÖNGÜ2053 backend’inden geliyor. Kuruluşlar ve miktarlar yine de SİMÜLASYONDUR.' },
  demo: { tag: 'Demo modu', dot: 'bg-steel', body: 'Backend bağlı değil; tarayıcıdaki yerel simülasyon verisi gösteriliyor.' },
  fallback: { tag: 'Demo modu', dot: 'bg-vermilion', body: 'Backend’e ulaşılamadı; yerel simülasyon verisine geçildi.' },
} as const

export function DataModeNotice() {
  const status = useCityData((s) => s.status)
  const error = useCityData((s) => s.error)
  const [open, setOpen] = useState(status === 'fallback')
  const t = TEXT[status]
  return (
    <div className="fixed left-3 bottom-3 z-[60] max-w-[calc(100vw-1.5rem)]" role="status" aria-live="polite">
      <button
        onClick={() => setOpen(!open)}
        aria-expanded={open}
        className="flex items-center gap-2 bg-iron/95 text-fog border border-iron-rule px-3 py-1.5 font-mono text-[11px] tracking-[0.12em] uppercase shadow-[0_10px_30px_-12px_rgba(0,0,0,.6)]"
      >
        <span className={`h-2 w-2 rounded-full ${t.dot}`} />
        {t.tag}
      </button>
      {open && (
        <div className="mt-1 w-[19rem] max-w-full bg-iron/95 text-fog border border-iron-rule p-3 text-[12.5px] leading-snug">
          <p>{t.body}</p>
          {status === 'fallback' && error && <p className="mt-1.5 text-ash font-mono text-[11px]">Hata: {error}</p>}
          {status !== 'demo' && apiBase && <p className="mt-1.5 text-ash font-mono text-[11px] break-all">API: {apiBase}</p>}
          {status === 'demo' && (
            <p className="mt-1.5 text-ash text-[11.5px]">Backend için <span className="font-mono">VITE_API_BASE</span> tanımlayın (README).</p>
          )}
        </div>
      )}
    </div>
  )
}
