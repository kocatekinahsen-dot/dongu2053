import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Bell, ChevronDown, FlaskConical, MapPin, Menu, Search, UserRound } from 'lucide-react'
import { ALL_MODULES } from '../../modules/registry'
import { NOTIFICATIONS } from '../../data/demo'
import { useAppStore } from '../../store/useAppStore'
import { ROLES } from '../../domain/roles'
import { useCityData } from '../../store/useCityData'

function useClickAway(cb: () => void) {
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const h = (e: MouseEvent) => ref.current && !ref.current.contains(e.target as Node) && cb()
    document.addEventListener('mousedown', h)
    return () => document.removeEventListener('mousedown', h)
  }, [cb])
  return ref
}

export function Topbar({ onMenu }: { onMenu: () => void }) {
  const nav = useNavigate()
  const role = useAppStore((s) => s.role)
  const [q, setQ] = useState('')
  const [open, setOpen] = useState<null | 'search' | 'notif' | 'city' | 'profile'>(null)
  const close = () => setOpen(null)
  const ref = useClickAway(close)
  const results = q.trim()
    ? ALL_MODULES.filter((m) => (m.label + ' ' + (m.engine ?? '') + ' ' + m.summary).toLocaleLowerCase('tr').includes(q.toLocaleLowerCase('tr'))).slice(0, 6)
    : []
  const roleMeta = ROLES.find((r) => r.id === role)

  return (
    <header ref={ref} className="sticky top-0 z-30 h-16 border-b border-line bg-obsidian/80 backdrop-blur-xl flex items-center gap-3 px-4 md:px-6">
      <button className="lg:hidden text-muted" onClick={onMenu} aria-label="Menüyü aç"><Menu size={22} /></button>

      {/* Şehir seçimi */}
      <div className="relative">
        <button onClick={() => setOpen(open === 'city' ? null : 'city')} className="flex items-center gap-2 rounded-full border border-line px-3 py-1.5 text-sm hover:border-white/20">
          <MapPin size={15} className="text-lime" /> <span className="font-display">Karabük</span> <ChevronDown size={14} className="text-muted" />
        </button>
        {open === 'city' && (
          <div className="absolute mt-2 w-60 panel p-2 shadow-2xl">
            <div className="px-3 py-2 rounded-lg bg-lime/10 text-sm flex justify-between">Karabük <span className="text-lime text-xs font-mono">PİLOT</span></div>
            {['Zonguldak', 'Bartın', 'Kastamonu'].map((c) => (
              <div key={c} className="px-3 py-2 text-sm text-muted/60 flex justify-between cursor-not-allowed">{c}<span className="text-[10px] font-mono">YAKINDA</span></div>
            ))}
          </div>
        )}
      </div>

      {/* Arama */}
      <div className="relative flex-1 max-w-md hidden sm:block">
        <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
        <input
          value={q}
          onChange={(e) => {
            setQ(e.target.value)
            setOpen('search')
          }}
          onFocus={() => setOpen('search')}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && results[0]) {
              nav(results[0].path)
              setQ('')
              close()
            }
          }}
          placeholder="Modül, AI motoru veya özellik ara…"
          className="w-full rounded-full bg-white/[0.03] border border-line pl-9 pr-4 py-2 text-sm placeholder:text-muted/60 focus:outline-none focus:border-lime/40"
          aria-label="Ara"
        />
        {open === 'search' && results.length > 0 && (
          <ul className="absolute mt-2 w-full panel p-2 shadow-2xl">
            {results.map((m) => (
              <li key={m.id}>
                <button onClick={() => { nav(m.path); setQ(''); close() }} className="w-full text-left flex items-center gap-3 px-3 py-2 rounded-lg hover:bg-white/5">
                  <m.icon size={16} className="text-lime" />
                  <span className="text-sm">{m.label}</span>
                  {m.engine && <span className="ml-auto text-[10px] font-mono text-muted">{m.engine}</span>}
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>

      <div className="ml-auto flex items-center gap-2">
        <span className="hidden md:inline-flex chip text-amber border-amber/30 bg-amber/5" title="Tüm veriler simülasyon / demo amaçlıdır">
          <FlaskConical size={12} /> <ModeLabel />
        </span>
        <div className="relative">
          <button onClick={() => setOpen(open === 'notif' ? null : 'notif')} className="relative w-9 h-9 grid place-items-center rounded-full border border-line hover:border-white/20" aria-label="Bildirimler">
            <Bell size={16} />
            <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-lime" />
          </button>
          {open === 'notif' && (
            <div className="absolute right-0 mt-2 w-80 panel p-2 shadow-2xl">
              <div className="px-3 py-2 eyebrow">Bildirimler · simülasyon</div>
              {NOTIFICATIONS.map((n) => (
                <div key={n.id} className="px-3 py-2.5 rounded-lg hover:bg-white/[0.03]">
                  <div className="flex justify-between text-sm"><span className="font-medium">{n.title}</span><span className="text-xs text-muted">{n.time}</span></div>
                  <div className="text-xs text-muted mt-0.5">{n.body}</div>
                </div>
              ))}
            </div>
          )}
        </div>
        <div className="relative">
          <button onClick={() => setOpen(open === 'profile' ? null : 'profile')} className="flex items-center gap-2 rounded-full border border-line pl-1 pr-3 py-1 hover:border-white/20">
            <span className="w-7 h-7 rounded-full bg-gradient-to-br from-lime to-cyan grid place-items-center text-obsidian"><UserRound size={15} /></span>
            <span className="hidden md:block text-sm">{roleMeta?.label ?? 'Rol seçin'}</span>
          </button>
          {open === 'profile' && (
            <div className="absolute right-0 mt-2 w-60 panel p-2 shadow-2xl">
              <div className="px-3 py-2 eyebrow">Rolü değiştir</div>
              {ROLES.map((r) => (
                <button key={r.id} onClick={() => { useAppStore.getState().setRole(r.id); close() }} className={`w-full text-left flex items-center gap-2 px-3 py-2 rounded-lg text-sm hover:bg-white/5 ${role === r.id ? 'text-lime' : ''}`}>
                  <r.Icon size={15} /> {r.label}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    </header>
  )
}

/** Veri modu etiketi: canlı API'de bile kuruluş verisi simülasyondur. */
function ModeLabel() {
  const status = useCityData((s) => s.status)
  return <>{status === 'live' ? 'CANLI API' : 'DEMO VERİ'} · SİMÜLASYON</>
}
