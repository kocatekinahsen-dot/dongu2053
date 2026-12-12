import { useEffect, useRef, useState } from 'react'
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom'
import { ArrowUpRight, Menu, X } from 'lucide-react'
import { Logo } from '../brand/Logo'
import { useAppStore } from '../../store/useAppStore'
import { ROLES } from '../../domain/roles'
import { DataModeNotice } from '../ui/DataModeNotice'

export const MAIN_NAV = [
  { to: '/', label: 'Ana Sayfa' },
  { to: '/kaynak', label: 'Kaynak Ekle' },
  { to: '/donguler', label: 'Döngüleri Keşfet' },
  { to: '/topluluk', label: 'Topluluk' },
  { to: '/pano', label: 'Şehir Panosu' },
] as const

/** Sanayi, belediye ve girişimci rolleri gelişmiş çalışma alanına erişir. */
export const hasWorkspace = (role: string | null) => role === 'industry' || role === 'municipality' || role === 'entrepreneur'

function RoleMenu() {
  const role = useAppStore((s) => s.role)
  const setRole = useAppStore((s) => s.setRole)
  const [open, setOpen] = useState(false)
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const h = (e: MouseEvent) => ref.current && !ref.current.contains(e.target as Node) && setOpen(false)
    document.addEventListener('mousedown', h)
    return () => document.removeEventListener('mousedown', h)
  }, [])
  const current = ROLES.find((r) => r.id === role)
  return (
    <div ref={ref} className="relative">
      <button onClick={() => setOpen(!open)} className="text-[13px] text-ink-2 hover:text-ink" aria-expanded={open}>
        {current ? current.label : 'Rolünü seç'}
      </button>
      {open && (
        <div className="absolute right-0 top-8 w-56 bg-paper-3 border border-ink/15 shadow-[0_20px_40px_-20px_rgba(22,19,15,.35)] py-2 z-50">
          {ROLES.map((r) => (
            <button
              key={r.id}
              onClick={() => { setRole(r.id); setOpen(false) }}
              className={`w-full text-left px-4 py-2 text-sm hover:bg-paper-2 ${role === r.id ? 'text-vermilion' : 'text-ink'}`}
            >
              {r.label}
            </button>
          ))}
        </div>
      )}
    </div>
  )
}

export function SiteHeader({ tone = 'paper' }: { tone?: 'paper' | 'iron' }) {
  const role = useAppStore((s) => s.role)
  const [open, setOpen] = useState(false)
  const loc = useLocation()
  useEffect(() => setOpen(false), [loc.pathname])
  return (
    <header className={`fixed top-0 inset-x-0 z-50 border-b ${tone === 'iron' ? 'iron-scope border-iron-rule' : 'bg-paper border-ink/10'}`}>
      <div className={`mx-auto max-w-[1480px] px-5 md:px-10 h-16 flex items-center justify-between ${tone === 'iron' ? 'text-fog' : 'text-ink'}`}>
        <Link to="/" aria-label="DÖNGÜ2053 ana sayfa"><Logo /></Link>
        <nav className="hidden lg:block" aria-label="Ana menü">
          <ul className="flex items-center gap-8 text-[14px]">
            {MAIN_NAV.map((n) => (
              <li key={n.to}>
                <NavLink
                  to={n.to}
                  end={n.to === '/'}
                  className={({ isActive }) => `relative py-1 transition-colors ${isActive ? '' : 'opacity-60 hover:opacity-100'}`}
                >
                  {({ isActive }) => (
                    <>
                      {n.label}
                      {isActive && <span className="absolute -bottom-0.5 left-0 right-0 h-[2px] bg-vermilion" />}
                    </>
                  )}
                </NavLink>
              </li>
            ))}
          </ul>
        </nav>
        <div className="hidden lg:flex items-center gap-6">
          <RoleMenu />
          {hasWorkspace(role) && (
            <Link to="/calisma-alani" className="inline-flex items-center gap-1 text-[13px] font-medium border-b border-current pb-0.5">
              Çalışma alanı <ArrowUpRight size={14} />
            </Link>
          )}
        </div>
        <button className="lg:hidden" onClick={() => setOpen(true)} aria-label="Menüyü aç"><Menu size={24} /></button>
      </div>

      {open && (
        <div className="lg:hidden fixed inset-0 z-50 bg-ink text-paper flex flex-col">
          <div className="h-16 px-5 flex items-center justify-between">
            <Logo />
            <button onClick={() => setOpen(false)} aria-label="Menüyü kapat"><X size={26} /></button>
          </div>
          <nav className="flex-1 px-5 pt-6" aria-label="Ana menü">
            <ol className="space-y-1">
              {MAIN_NAV.map((n, i) => (
                <li key={n.to}>
                  <NavLink to={n.to} end={n.to === '/'} className={({ isActive }) => `flex items-baseline gap-4 py-2 poster text-[13vw] ${isActive ? 'text-molten' : ''}`}>
                    <span className="font-mono text-xs font-normal tracking-normal opacity-50">0{i + 1}</span>
                    {n.label}
                  </NavLink>
                </li>
              ))}
            </ol>
          </nav>
          <div className="px-5 pb-8 flex flex-wrap gap-x-6 gap-y-2 text-sm opacity-80">
            <Link to="/rol">Rolünü seç</Link>
            {hasWorkspace(role) && <Link to="/calisma-alani">Çalışma alanı →</Link>}
          </div>
        </div>
      )}
    </header>
  )
}

export function SiteFooter() {
  return (
    <footer className="border-t border-rule bg-paper text-ink">
      <div className="mx-auto max-w-[1480px] px-5 md:px-10 py-10 grid gap-6 md:grid-cols-[1fr_auto] items-end text-[13px] text-ink-2">
        <div>
          <Logo />
          <p className="mt-3 max-w-md">GENÇLİK 2053 Yapay Zekâ ve İnovasyon Hackathonu için geliştirilen Karabük pilot prototipi. Sayısal değerler temsili senaryodan üretilir.</p>
        </div>
        <div className="flex gap-6">
          <Link to="/rol" className="hover:text-ink">Rolünü seç</Link>
          <Link to="/calisma-alani" className="hover:text-ink">Kurumsal çalışma alanı</Link>
        </div>
      </div>
    </footer>
  )
}

/** Ana kullanıcı deneyimi: sidebar yok, beş seçenekli üst menü. */
export function SiteLayout() {
  const { pathname } = useLocation()
  const iron = pathname === '/donguler'
  return (
    <div className={`min-h-screen grain ${iron ? 'bg-iron' : ''}`}>
      <SiteHeader tone={iron ? 'iron' : 'paper'} />
      <Outlet />
      <SiteFooter />
      <DataModeNotice />
    </div>
  )
}
