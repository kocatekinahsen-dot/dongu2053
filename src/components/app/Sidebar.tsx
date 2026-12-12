import { NavLink } from 'react-router-dom'
import { ChevronsLeft, ChevronsRight, X } from 'lucide-react'
import { NAV } from '../../modules/registry'
import { useAppStore } from '../../store/useAppStore'
import { Logo } from '../brand/Logo'

export function Sidebar({ mobileOpen, onClose }: { mobileOpen: boolean; onClose: () => void }) {
  const collapsed = useAppStore((s) => s.sidebarCollapsed)
  const toggle = useAppStore((s) => s.toggleSidebar)
  const narrow = collapsed && !mobileOpen
  return (
    <>
      {mobileOpen && <div className="fixed inset-0 z-40 bg-black/60 backdrop-blur-sm lg:hidden" onClick={onClose} />}
      <aside
        className={`fixed lg:sticky top-0 z-50 h-screen shrink-0 border-r border-line bg-[#060c0a] flex flex-col transition-[width,transform] duration-300 ease-[cubic-bezier(.16,1,.3,1)]
        ${narrow ? 'lg:w-[76px]' : 'lg:w-[264px]'} w-[280px] ${mobileOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'}`}
        aria-label="Ana menü"
      >
        <div className={`h-16 flex items-center ${narrow ? 'justify-center' : 'justify-between px-5'} border-b border-line`}>
          <NavLink to="/" aria-label="Ana sayfa"><Logo compact={narrow} /></NavLink>
          <button className="lg:hidden text-muted" onClick={onClose} aria-label="Menüyü kapat"><X size={20} /></button>
        </div>
        <nav className="flex-1 overflow-y-auto py-4 px-3">
          {NAV.map((g) => (
            <div key={g.label} className="mb-5">
              {!narrow ? (
                <div className="px-3 mb-2 font-mono text-[10px] tracking-[0.2em] text-muted/70">{g.label}</div>
              ) : (
                <div className="mx-auto mb-2 w-6 h-px bg-line" />
              )}
              <ul className="space-y-0.5">
                {g.items.map((m) => (
                  <li key={m.id}>
                    <NavLink
                      to={m.path}
                      end={m.path === '/calisma-alani'}
                      onClick={onClose}
                      title={narrow ? m.label : undefined}
                      className={({ isActive }) =>
                        `group relative flex items-center gap-3 rounded-xl ${narrow ? 'justify-center px-0 py-2.5' : 'px-3 py-2'} text-[13.5px] transition-colors ${
                          isActive ? 'bg-lime/[0.08] text-soft' : 'text-muted hover:text-soft hover:bg-white/[0.03]'
                        }`
                      }
                    >
                      {({ isActive }) => (
                        <>
                          {isActive && <span className="absolute left-0 top-2 bottom-2 w-[3px] rounded-full bg-lime" />}
                          <m.icon size={17} strokeWidth={1.8} className={isActive ? 'text-lime' : ''} />
                          {!narrow && <span className="flex-1 truncate">{m.label}</span>}
                          {!narrow && m.status !== 'live' && (
                            <span className={`w-1.5 h-1.5 rounded-full ${m.status === 'prototype' ? 'bg-cyan/70' : 'bg-amber/60'}`} title={m.status === 'prototype' ? 'Prototip' : 'Geliştirme aşamasında'} />
                          )}
                        </>
                      )}
                    </NavLink>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </nav>
        <div className="border-t border-line p-3 hidden lg:block">
          <button onClick={toggle} className="w-full flex items-center justify-center gap-2 rounded-xl py-2 text-muted hover:text-soft hover:bg-white/[0.03] text-xs" aria-label={collapsed ? 'Menüyü genişlet' : 'Menüyü daralt'}>
            {collapsed ? <ChevronsRight size={16} /> : <><ChevronsLeft size={16} /> Daralt</>}
          </button>
        </div>
      </aside>
    </>
  )
}
