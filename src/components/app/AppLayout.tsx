import { useState, type ReactNode } from 'react'
import { Outlet, useLocation } from 'react-router-dom'
import { AnimatePresence, motion } from 'framer-motion'
import { Sidebar } from './Sidebar'
import { Topbar } from './Topbar'
import { DataModeNotice } from '../ui/DataModeNotice'

export function AppLayout() {
  const [mobileOpen, setMobileOpen] = useState(false)
  const loc = useLocation()
  return (
    <div className="iron-scope min-h-screen flex bg-obsidian">
      <Sidebar mobileOpen={mobileOpen} onClose={() => setMobileOpen(false)} />
      <div className="flex-1 min-w-0 flex flex-col">
        <Topbar onMenu={() => setMobileOpen(true)} />
        <AnimatePresence mode="wait">
          <motion.main
            key={loc.pathname}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
            className="flex-1 p-4 md:p-6 xl:p-8"
          >
            <Outlet />
          </motion.main>
        </AnimatePresence>
      </div>
      <DataModeNotice />
    </div>
  )
}

export function PageHeader({ eyebrow, title, desc, right }: { eyebrow: string; title: string; desc?: string; right?: ReactNode }) {
  return (
    <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-6">
      <div>
        <div className="eyebrow">{eyebrow}</div>
        <h1 className="display mt-2 text-[clamp(1.8rem,3.4vw,3rem)] font-semibold !leading-[1.05]">{title}</h1>
        {desc && <p className="mt-2 text-muted max-w-2xl">{desc}</p>}
      </div>
      {right && <div className="flex flex-wrap gap-2 items-center">{right}</div>}
    </div>
  )
}
