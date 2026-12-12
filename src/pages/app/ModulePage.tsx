import { Link, useLocation } from 'react-router-dom'
import { motion } from 'framer-motion'
import { ArrowRight, Construction, Database, Plug } from 'lucide-react'
import { moduleByPath, STATUS_META } from '../../modules/registry'

/** Henüz geliştirilmeyen modüller için dürüst, bilgilendirici yer tutucu. */
export default function ModulePage() {
  const { pathname } = useLocation()
  const m = moduleByPath(pathname)
  if (!m) return <NotFound />
  const st = STATUS_META[m.status]
  return (
    <div className="max-w-5xl">
      <div className="flex flex-wrap items-center gap-2">
        <span className={`chip ${st.cls}`}><Construction size={12} /> {st.label.toUpperCase()}</span>
        {m.engine && <span className="chip text-lime border-lime/30">{m.engine}</span>}
      </div>
      <h1 className="display mt-4 text-[clamp(2rem,4vw,3.4rem)] font-semibold">{m.label}</h1>
      <p className="mt-3 text-lg text-muted max-w-2xl">{m.summary}</p>

      <div className="mt-10 grid md:grid-cols-[1.2fr_0.8fr] gap-4">
        <div className="panel p-6 relative overflow-hidden min-h-[300px]">
          <div className="pointer-events-none absolute inset-0 grid-bg opacity-15" />
          <ModuleBlueprint />
          <div className="relative">
            <div className="eyebrow">Planlanan yetenekler</div>
            <ul className="mt-4 space-y-3">
              {(m.capabilities ?? ['Arayüz tasarımı', 'Veri modeli entegrasyonu', 'AI servis bağlantısı']).map((c, i) => (
                <motion.li key={c} initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.1 * i }} className="flex items-center gap-3">
                  <span className="w-6 h-6 rounded-lg border border-dashed border-amber/40 grid place-items-center font-mono text-[10px] text-amber">{i + 1}</span>
                  {c}
                </motion.li>
              ))}
            </ul>
          </div>
        </div>
        <div className="space-y-4">
          <div className="panel p-5">
            <div className="eyebrow flex items-center gap-1.5"><Plug size={13} /> Entegrasyon noktası</div>
            <code className="mt-3 block font-mono text-sm text-cyan">{m.endpoint ?? 'Tanımlanacak'}</code>
            <p className="mt-2 text-xs text-muted">Servis katmanı (<span className="font-mono">src/services/api.ts</span>) üzerinden FastAPI'ye bağlanacak.</p>
          </div>
          <div className="panel p-5">
            <div className="eyebrow flex items-center gap-1.5"><Database size={13} /> Veri modelleri</div>
            <div className="mt-3 flex flex-wrap gap-1.5">{(m.dataModels ?? ['—']).map((d) => <span key={d} className="chip text-soft/80">{d}</span>)}</div>
          </div>
          <Link to="/calisma-alani/dongu-kesfi" className="panel p-5 flex items-center justify-between hover:border-lime/40 transition-colors group">
            <div>
              <div className="eyebrow text-lime">Şu an çalışan</div>
              <div className="font-display mt-1">Döngü Keşif Laboratuvarı</div>
            </div>
            <ArrowRight className="group-hover:translate-x-1 transition-transform" />
          </Link>
        </div>
      </div>
    </div>
  )
}

function ModuleBlueprint() {
  return (
    <svg viewBox="0 0 200 200" className="absolute -right-10 -bottom-10 w-64 h-64 opacity-30" aria-hidden>
      <circle cx="100" cy="100" r="70" fill="none" stroke="#F59E0B" strokeDasharray="4 6" className="animate-spin-slow" style={{ transformOrigin: 'center' }} />
      <circle cx="100" cy="100" r="40" fill="none" stroke="#F59E0B" strokeOpacity=".5" />
      <circle cx="170" cy="100" r="5" fill="#F59E0B" />
    </svg>
  )
}

export function NotFound() {
  return (
    <div className="h-[60vh] grid place-items-center text-center">
      <div>
        <div className="display text-6xl font-semibold text-gradient">404</div>
        <p className="mt-2 text-muted">Bu halka henüz döngüye bağlanmadı.</p>
        <Link to="/calisma-alani" className="mt-5 btn-ghost">Kontrol merkezine dön</Link>
      </div>
    </div>
  )
}
