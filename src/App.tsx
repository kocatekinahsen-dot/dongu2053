import { lazy, Suspense, useEffect, type ComponentType } from 'react'
import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom'
import Landing from './pages/Landing'
import { SiteLayout } from './components/site/SiteLayout'
import { AppLayout } from './components/app/AppLayout'
import { ALL_MODULES } from './modules/registry'
import ModulePage, { NotFound } from './pages/app/ModulePage'
import { ensureCityData } from './store/useCityData'

const Kaynak = lazy(() => import('./pages/site/Kaynak'))
const Donguler = lazy(() => import('./pages/site/Donguler'))
const Topluluk = lazy(() => import('./pages/site/Topluluk'))
const Pano = lazy(() => import('./pages/site/Pano'))
const RoleSelect = lazy(() => import('./pages/RoleSelect'))

// Çalışma alanı (sanayi, belediye, girişimci) — gelişmiş araçlar
const ControlCenter = lazy(() => import('./pages/app/ControlCenter'))
const PassportPage = lazy(() => import('./pages/app/PassportPage'))
const LoopLab = lazy(() => import('./pages/app/LoopLab'))
const FlowsPage = lazy(() => import('./pages/app/Prototypes').then((m) => ({ default: m.FlowsPage })))
const LeaguePage = lazy(() => import('./pages/app/Prototypes').then((m) => ({ default: m.LeaguePage })))
const DataSourcesPage = lazy(() => import('./pages/app/Prototypes').then((m) => ({ default: m.DataSourcesPage })))
const SettingsPage = lazy(() => import('./pages/app/Prototypes').then((m) => ({ default: m.SettingsPage })))

export const WORKSPACE = '/calisma-alani'

/** Modül id → özel sayfa. Kayıtta olup burada olmayanlar ModulePage ile gösterilir. */
const PAGES: Record<string, ComponentType> = {
  control: ControlCenter,
  passport: PassportPage,
  loops: LoopLab,
  flows: FlowsPage,
  league: LeaguePage,
  sources: DataSourcesPage,
  settings: SettingsPage,
}

function ScrollTop() {
  const { pathname } = useLocation()
  useEffect(() => {
    window.scrollTo(0, 0)
  }, [pathname])
  return null
}

/** Eski /app/* adreslerini çalışma alanına taşır */
function LegacyRedirect() {
  const { pathname, search } = useLocation()
  return <Navigate to={pathname.replace(/^\/app/, WORKSPACE) + search} replace />
}

const Loading = () => <div className="min-h-[60vh]" aria-busy="true" />

export default function App() {
  // Şehir verisini bir kez yükle (http modunda backend, aksi halde yerel demo)
  useEffect(() => {
    void ensureCityData()
  }, [])
  return (
    <BrowserRouter>
      <ScrollTop />
      <Suspense fallback={<Loading />}>
        <Routes>
          <Route element={<SiteLayout />}>
            <Route path="/" element={<Landing />} />
            <Route path="/kaynak" element={<Kaynak />} />
            <Route path="/donguler" element={<Donguler />} />
            <Route path="/topluluk" element={<Topluluk />} />
            <Route path="/pano" element={<Pano />} />
            <Route path="/rol" element={<RoleSelect />} />
          </Route>
          <Route path={WORKSPACE} element={<AppLayout />}>
            {ALL_MODULES.map((m) => {
              const Page = PAGES[m.id] ?? ModulePage
              const rel = m.path.replace(new RegExp(`^${WORKSPACE}/?`), '')
              const el = <Suspense fallback={<Loading />}><Page /></Suspense>
              return rel ? <Route key={m.id} path={rel} element={el} /> : <Route key={m.id} index element={el} />
            })}
            <Route path="*" element={<NotFound />} />
          </Route>
          <Route path="/app/*" element={<LegacyRedirect />} />
          <Route path="/app" element={<LegacyRedirect />} />
          <Route element={<SiteLayout />}>
            <Route path="*" element={<NotFound />} />
          </Route>
        </Routes>
      </Suspense>
    </BrowserRouter>
  )
}
