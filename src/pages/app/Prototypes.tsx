import { useMemo, useState } from 'react'
import { Cpu, Feather, Gauge } from 'lucide-react'
import { PageHeader } from '../../components/app/AppLayout'
import { ProvenanceBadge } from '../../components/ui/Provenance'
import { CategoryLegend } from '../../components/app/ResourceNetwork'
import { SIM, materialById, orgById } from '../../data/cityGraph'
import { useCity, useCityData } from '../../store/useCityData'
import { DEMO_PASSPORT, NEIGHBORHOODS } from '../../data/demo'
import { CATEGORY_META, VERIFICATION_META } from '../../domain/categories'
import { CO2_PER_TON, IMPACT_ASSUMPTION, flowCo2, flowValue, fmt1, fmtTRY } from '../../engine/impact'
import { useAppStore, type MotionPref } from '../../store/useAppStore'
import { apiMode } from '../../services/api'
import type { ProvenanceKind } from '../../domain/types'

export function FlowsPage() {
  const active = useAppStore((s) => s.activeCategories)
  const toggle = useAppStore((s) => s.toggleCategory)
  const [sort, setSort] = useState<'value' | 'co2'>('value')
  const city = useCity()
  const rows = useMemo(
    () =>
      city.flows.map((f) => {
        const m = materialById(f.materialId)
        return { f, m, value: flowValue(f, m), co2: flowCo2(f, m) }
      })
        .filter((r) => active.includes(r.m.category))
        .sort((a, b) => b[sort] - a[sort]),
    [active, sort, city],
  )
  return (
    <div>
      <PageHeader eyebrow="Genel bakış · Prototip" title="Kaynak Akışları" desc="Şehir grafındaki tüm yönlü kaynak akışları." right={<ProvenanceBadge p={SIM} />} />
      <div className="panel">
        <div className="p-4 border-b border-line flex flex-wrap gap-3 justify-between items-center">
          <CategoryLegend active={active} onToggle={toggle} />
          <div className="flex gap-1 text-xs">
            {(['value', 'co2'] as const).map((k) => (
              <button key={k} onClick={() => setSort(k)} className={`chip ${sort === k ? 'text-obsidian bg-soft border-soft' : ''}`}>{k === 'value' ? 'Değere göre' : 'CO₂e\'ye göre'}</button>
            ))}
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm min-w-[760px]">
            <thead className="text-left text-xs text-muted font-mono">
              <tr className="border-b border-line">
                <th className="p-3 font-normal">Kaynak</th><th className="p-3 font-normal">Nereden → Nereye</th><th className="p-3 font-normal text-right">Miktar/ay</th>
                <th className="p-3 font-normal text-right">Değer/ay</th><th className="p-3 font-normal text-right">CO₂e/ay</th><th className="p-3 font-normal">Doğrulama</th>
              </tr>
            </thead>
            <tbody>
              {rows.map(({ f, m, value, co2 }) => (
                <tr key={f.id} className="border-b border-line/50 hover:bg-white/[0.02]">
                  <td className="p-3"><span className="inline-flex items-center gap-2"><span className="w-2 h-2 rounded-full" style={{ background: CATEGORY_META[m.category].color }} />{m.name}</span></td>
                  <td className="p-3 text-muted">{orgById(f.from).shortName} → {orgById(f.to).shortName}</td>
                  <td className="p-3 text-right tabular-nums">{fmt1(f.monthlyQuantity)} {m.unit}</td>
                  <td className="p-3 text-right tabular-nums">{fmtTRY(value)}</td>
                  <td className="p-3 text-right tabular-nums">{fmt1(co2)} t</td>
                  <td className={`p-3 text-xs ${VERIFICATION_META[f.verification].tone}`}>{VERIFICATION_META[f.verification].label}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}

export function LeaguePage() {
  const rows = NEIGHBORHOODS.map((n) => ({ ...n, score: Math.round(n.prevention * 0.4 + n.reuse * 0.3 + n.verifiedRecovery * 0.3) })).sort((a, b) => b.score - a.score)
  const cols = [['prevention', 'Önleme', '#FF5A2A'], ['reuse', 'Yeniden kullanım', '#8FA6B8'], ['verifiedRecovery', 'Doğrulanmış geri kazanım', '#ECE6DA']] as const
  return (
    <div className="max-w-5xl">
      <PageHeader eyebrow="Toplum · Prototip" title="Mahalle Döngü Ligi" desc="Atık miktarı değil; önleme, yeniden kullanım ve doğrulanmış geri kazanım ödüllendirilir." right={<ProvenanceBadge kind="simulation" />} />
      <div className="panel p-2">
        {rows.map((n, i) => (
          <div key={n.id} className={`grid grid-cols-[40px_1fr_70px] md:grid-cols-[48px_180px_1fr_70px] items-center gap-4 p-4 rounded-2xl ${i === 0 ? 'bg-lime/[0.05]' : ''}`}>
            <span className={`font-display text-2xl ${i === 0 ? 'text-lime' : 'text-muted'}`}>{i + 1}</span>
            <span className="font-display text-lg">{n.name}</span>
            <div className="hidden md:grid gap-1.5">
              {cols.map(([k, l, c]) => (
                <div key={k} className="grid grid-cols-[150px_1fr_28px] items-center gap-2 text-xs text-muted">
                  <span>{l}</span>
                  <div className="h-1.5 bg-line rounded-full overflow-hidden"><div className="h-full rounded-full" style={{ width: `${n[k]}%`, background: c }} /></div>
                  <span className="tabular-nums text-soft/80">{n[k]}</span>
                </div>
              ))}
            </div>
            <span className="font-display text-3xl text-right tabular-nums">{n.score}</span>
          </div>
        ))}
      </div>
      <p className="mt-3 text-xs text-muted">Skorlar temsili senaryo verisidir; gerçek mahalle performansını yansıtmaz.</p>
    </div>
  )
}

export function DataSourcesPage() {
  const { organizations: ORGANIZATIONS, flows: FLOWS, materials: MATERIALS } = useCity()
  const status = useCityData((s) => s.status)
  const live = status === 'live'
  const items: { name: string; kind: ProvenanceKind; source: string; count: string }[] = [
    { name: 'Aktörler (Organization)', kind: 'simulation', source: live ? 'Backend · Karabük pilot senaryosu v0.2 (temsili)' : SIM.source, count: `${ORGANIZATIONS.length} kayıt` },
    { name: 'Kaynak akışları (ResourceFlow)', kind: live ? 'computed' : 'simulation', source: live ? 'Backend · simülasyon arz/talep kayıtlarından kural tabanlı eşleştirme' : SIM.source, count: `${FLOWS.length} kayıt` },
    { name: 'Malzemeler ve birim değerler (Material)', kind: 'assumption', source: 'Temsili piyasa değerleri', count: `${MATERIALS.length} kayıt` },
    { name: 'Karbon katsayıları', kind: 'assumption', source: IMPACT_ASSUMPTION.source, count: `${Object.keys(CO2_PER_TON).length} kategori` },
    { name: 'Döngüler (CircularLoop)', kind: 'computed', source: 'Johnson algoritması · tarayıcıda', count: 'Çalışma anında' },
    { name: 'KPI değerleri', kind: 'computed', source: 'Akışlardan türetilir', count: '6 gösterge' },
    { name: 'Örnek atık pasaportu', kind: 'demo', source: DEMO_PASSPORT.provenance.source, count: '1 kayıt' },
    { name: 'Mahalle ligi', kind: 'simulation', source: SIM.source, count: `${NEIGHBORHOODS.length} mahalle` },
    { name: 'Malzeme bilgi tabanı (kaynaklı)', kind: live ? 'real' : 'unknown', source: live ? 'Backend · /api/v1/materials · kaynaklar /api/v1/data-sources' : 'Backend bağlı değil', count: live ? 'API’de' : '—' },
    { name: 'Gerçek kurum verisi', kind: 'real', source: 'Henüz bağlı değil — veri ortaklıkları', count: '0 kayıt' },
  ]
  return (
    <div className="max-w-5xl">
      <PageHeader eyebrow="Sistem · Prototip" title="Veri Kaynakları" desc="Platformdaki her sayı, türünü taşıyan bir rozetle gösterilir. Gerçek, simülasyon, hesaplanan ve varsayım verisi asla karışmaz." right={<span className="chip text-cyan border-cyan/30">API modu: {apiMode.toUpperCase()} · {status === 'live' ? 'CANLI' : status === 'fallback' ? 'DEMO (BAĞLANTI YOK)' : status === 'loading' ? 'YÜKLENİYOR' : 'DEMO'}</span>} />
      <div className="panel divide-y divide-line">
        {items.map((it) => (
          <div key={it.name} className="flex flex-wrap items-center gap-3 p-4">
            <div className="flex-1 min-w-[220px]"><div>{it.name}</div><div className="text-xs text-muted">{it.source}</div></div>
            <span className="font-mono text-xs text-muted">{it.count}</span>
            <ProvenanceBadge kind={it.kind} />
          </div>
        ))}
      </div>
    </div>
  )
}

export function SettingsPage() {
  const motion = useAppStore((s) => s.motion)
  const setMotion = useAppStore((s) => s.setMotion)
  const opts: { id: MotionPref; label: string; desc: string; Icon: typeof Cpu }[] = [
    { id: 'auto', label: 'Otomatik', desc: 'Cihaza ve hareket tercihlerine göre karar verilir.', Icon: Gauge },
    { id: 'full', label: 'Tam 3D', desc: 'WebGL sahneleri, bloom ve parçacıklar her zaman açık.', Icon: Cpu },
    { id: 'lite', label: 'Hafif mod', desc: 'SVG tabanlı görseller; düşük güç tüketimi.', Icon: Feather },
  ]
  return (
    <div className="max-w-3xl">
      <PageHeader eyebrow="Sistem" title="Ayarlar" />
      <section className="panel p-5">
        <h2 className="font-display font-semibold">Görsel performans</h2>
        <div className="mt-4 grid sm:grid-cols-3 gap-3">
          {opts.map((o) => (
            <button key={o.id} onClick={() => setMotion(o.id)} aria-pressed={motion === o.id} className={`text-left rounded-2xl border p-4 transition-colors ${motion === o.id ? 'border-lime/60 bg-lime/[0.05]' : 'border-line hover:border-white/20'}`}>
              <o.Icon size={18} className={motion === o.id ? 'text-lime' : 'text-muted'} />
              <div className="mt-3 font-display">{o.label}</div>
              <div className="text-xs text-muted mt-1">{o.desc}</div>
            </button>
          ))}
        </div>
        <p className="mt-4 text-xs text-muted">İşletim sisteminizde “hareketi azalt” açıksa animasyonlar otomatik olarak sadeleşir.</p>
      </section>
    </div>
  )
}
