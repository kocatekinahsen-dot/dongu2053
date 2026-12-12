import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { AnimatePresence, motion } from 'framer-motion'
import { Boxes, Coins, Gift, Infinity as InfinityIcon, Leaf, Recycle, RotateCcw, Sparkles, Users2, ArrowRight } from 'lucide-react'
import { PageHeader } from '../../components/app/AppLayout'
import { KpiTile } from '../../components/app/Kpi'
import { CategoryLegend, ResourceNetwork } from '../../components/app/ResourceNetwork'
import { NodeDetail } from '../../components/app/NodeDetail'
import { CategoryBars, MonthlyArea } from '../../components/charts/Charts'
import { ProvenanceBadge } from '../../components/ui/Provenance'
import { useCityGraph, useLoopDiscovery } from '../../services/hooks'
import { useAppStore } from '../../store/useAppStore'
import { computeCityKpis } from '../../engine/kpis'
import { fmt1, fmtInt, fmtTRY } from '../../engine/impact'
import { orgById, SIM } from '../../data/cityGraph'
import { MONTHLY_SERIES, NEIGHBORHOODS, RECENT_EVENTS } from '../../data/demo'
import { CATEGORY_META } from '../../domain/categories'
import type { RankedLoop } from '../../engine/loops'
import { ROLES } from '../../domain/roles'

export default function ControlCenter() {
  const role = useAppStore((s) => s.role)
  const roleDef = ROLES.find((r) => r.id === role)
  return <CityDashboard roleLabel={roleDef?.label} />
}

function CityDashboard({ roleLabel }: { roleLabel?: string }) {
  const { data } = useCityGraph()
  const { out } = useLoopDiscovery(6)
  const active = useAppStore((s) => s.activeCategories)
  const toggleCategory = useAppStore((s) => s.toggleCategory)
  const resetCategories = useAppStore((s) => s.resetCategories)
  const [selected, setSelected] = useState<string | null>(null)
  const [loop, setLoop] = useState<RankedLoop | null>(null)

  const loops = out?.loops ?? []
  const kpi = useMemo(() => computeCityKpis(loops.length), [loops.length, data])
  const featured = loops.slice(0, 6)
  const league = [...NEIGHBORHOODS].map((n) => ({ ...n, score: Math.round(n.prevention * 0.4 + n.reuse * 0.3 + n.verifiedRecovery * 0.3) })).sort((a, b) => b.score - a.score)

  if (!data) return <div className="h-[60vh] grid place-items-center text-muted">Şehir grafı yükleniyor…</div>
  const selOrg = selected ? data.orgs.find((o) => o.id === selected) ?? null : null

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow={`Şehir Kontrol Merkezi${roleLabel ? ' · ' + roleLabel + ' görünümü' : ''}`}
        title="Karabük'ün Dijital Metabolizması"
        desc="Şehrin kaynak akışları, keşfedilen döngüler ve potansiyel etki — tek bir canlı ağda."
        right={<><ProvenanceBadge p={SIM} /><ProvenanceBadge kind="computed" /></>}
      />

      {/* KPI'lar */}
      <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-3">
        <KpiTile label="Döngüye kazandırılan kaynak (aylık potansiyel)" value={kpi.tons} format={fmtInt} unit="t" Icon={Recycle} kind="computed" />
        <KpiTile label="Aktif kaynak sağlayıcı (temsili)" value={kpi.providers} format={fmtInt} Icon={Users2} kind="simulation" accent="#8FA6B8" />
        <KpiTile label="Potansiyel ekonomik değer (aylık)" value={kpi.value} format={fmtTRY} Icon={Coins} kind="assumption" accent="#F59E0B" hint="Temsili birim değerlerle hesaplanmıştır" />
        <KpiTile label="Potansiyel net karbon tasarrufu (aylık)" value={kpi.co2} format={fmtInt} unit="t CO₂e" Icon={Leaf} kind="assumption" accent="#E9A92E" hint="Doğrulanmamış gösterim katsayıları" />
        <KpiTile label="Keşfedilen kaynak döngüsü" value={kpi.loops} format={fmtInt} Icon={InfinityIcon} kind="computed" accent="#FF5A2A" hint="Johnson algoritması, en fazla 6 aşama" />
        <KpiTile label="Sosyal fayda sağlanan eşya (aylık)" value={kpi.socialItems} format={fmtInt} unit="adet" Icon={Gift} kind="simulation" accent="#D9A2F2" />
      </div>

      {/* Ağ + detay */}
      <div className="grid xl:grid-cols-[1fr_360px] gap-4">
        <div className="panel overflow-hidden">
          <div className="flex flex-wrap items-center gap-3 justify-between p-4 border-b border-line">
            <CategoryLegend active={active} onToggle={toggleCategory} />
            <div className="flex items-center gap-2">
              <select
                value={loop?.id ?? ''}
                onChange={(e) => {
                  const l = loops.find((x) => x.id === e.target.value) ?? null
                  setLoop(l)
                  setSelected(null)
                }}
                className="bg-obsidian border border-line rounded-full text-xs px-3 py-1.5 max-w-[240px] focus:outline-none focus:border-lime/40"
                aria-label="Örnek döngü seç"
              >
                <option value="">Örnek döngü seç…</option>
                {featured.map((l) => (
                  <option key={l.id} value={l.id}>{l.nodeIds.map((id) => orgById(id).shortName).join(' → ')}</option>
                ))}
              </select>
              {(loop || selected || active.length < 5) && (
                <button onClick={() => { setLoop(null); setSelected(null); resetCategories() }} className="chip hover:text-soft" aria-label="Görünümü sıfırla">
                  <RotateCcw size={12} /> Sıfırla
                </button>
              )}
            </div>
          </div>
          <div className="overflow-x-auto"><div className="relative aspect-[1000/640] min-w-[620px] bg-[radial-gradient(70%_70%_at_50%_50%,#26221D55,transparent)]">
            <div className="pointer-events-none absolute inset-0 grid-bg opacity-[0.12]" />
            <ResourceNetwork
              orgs={data.orgs}
              flows={data.flows}
              activeCategories={active}
              selectedId={selected}
              onSelect={(id) => { setSelected(id); setLoop(null) }}
              highlightNodes={loop ? new Set(loop.nodeIds) : null}
              highlightFlows={loop ? new Set(loop.flowIds) : null}
              completed={!!loop}
            />
            <div className="absolute left-4 bottom-3 text-[11px] text-muted font-mono">Düğüme tıklayın · rozet: temsil edilen aktör sayısı</div>
          </div></div>
        </div>

        <div className="panel p-5 min-h-[420px]">
          <AnimatePresence mode="wait">
            {selOrg ? (
              <motion.div key={selOrg.id} initial={{ opacity: 0, x: 12 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0 }} className="h-full">
                <NodeDetail org={selOrg} flows={data.flows} loops={loops} onClose={() => setSelected(null)} onPickLoop={(l) => { setLoop(l); setSelected(null) }} />
              </motion.div>
            ) : loop ? (
              <motion.div key={loop.id} initial={{ opacity: 0, x: 12 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0 }}>
                <div className="eyebrow text-lime">Seçili döngü</div>
                <div className="mt-2 font-display text-xl font-semibold leading-snug">{loop.nodeIds.map((id) => orgById(id).shortName).join(' → ')} → ↺</div>
                <dl className="mt-5 grid grid-cols-2 gap-3 text-sm">
                  <div className="rounded-xl border border-line p-3"><dt className="text-muted text-xs">Aşama</dt><dd className="font-display text-2xl">{loop.stages}</dd></div>
                  <div className="rounded-xl border border-line p-3"><dt className="text-muted text-xs">Güven</dt><dd className="font-display text-2xl">%{Math.round(loop.confidence * 100)}</dd></div>
                  <div className="rounded-xl border border-line p-3"><dt className="text-muted text-xs">Değer / ay</dt><dd className="font-display text-lg">{fmtTRY(loop.economic.valueTRYPerMonth)}</dd></div>
                  <div className="rounded-xl border border-line p-3"><dt className="text-muted text-xs">CO₂e / ay</dt><dd className="font-display text-lg">{fmt1(loop.environmental.co2eTonsPerMonth)} t</dd></div>
                </dl>
                <div className="mt-4 flex flex-wrap gap-1.5">{loop.categories.map((c) => <span key={c} className="chip text-soft"><span className="w-2 h-2 rounded-full" style={{ background: CATEGORY_META[c].color }} />{CATEGORY_META[c].label}</span>)}</div>
                <p className="mt-4 text-xs text-muted">Graf döngüsü, fiziksel olarak doğrulanmış bir üretim döngüsü anlamına gelmez.</p>
                <Link to="/calisma-alani/dongu-kesfi" className="mt-5 btn-ghost !py-2.5 !text-sm">Laboratuvarda incele <ArrowRight size={15} /></Link>
              </motion.div>
            ) : (
              <motion.div key="empty" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
                <div className="eyebrow">Keşfedilen döngüler</div>
                <p className="mt-2 text-sm text-muted">Johnson algoritması şehir grafında <span className="text-soft">{loops.length}</span> temel döngü buldu. En yüksek skorlular:</p>
                <ul className="mt-4 space-y-2">
                  {featured.slice(0, 5).map((l, i) => (
                    <li key={l.id}>
                      <button onClick={() => setLoop(l)} className="w-full text-left rounded-xl border border-line p-3 hover:border-lime/40 transition-colors group">
                        <div className="flex items-center justify-between">
                          <span className="font-mono text-[10px] text-muted">#{i + 1} · {l.stages} AŞAMA</span>
                          <span className="font-mono text-[10px] text-lime">skor {l.score.toFixed(2)}</span>
                        </div>
                        <div className="mt-1 text-sm text-soft/90 group-hover:text-soft">{l.nodeIds.map((id) => orgById(id).shortName).join(' → ')}</div>
                      </button>
                    </li>
                  ))}
                </ul>
                <div className="mt-4 flex items-center gap-2 text-xs text-muted"><Sparkles size={13} className="text-lime" /> Bir düğüme veya döngüye tıklayarak ayrıntıyı açın.</div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>

      {/* Grafikler */}
      <div className="grid lg:grid-cols-2 xl:grid-cols-4 gap-4">
        <section className="panel p-5 xl:col-span-1">
          <div className="flex flex-wrap gap-2 justify-between items-start"><h2 className="font-display font-semibold">Kaynak dağılımı</h2><ProvenanceBadge kind="computed" /></div>
          <p className="text-xs text-muted mt-1">Kategoriye göre aylık potansiyel (ton)</p>
          <CategoryBars data={kpi.byCategory} />
        </section>
        <section className="panel p-5 xl:col-span-1">
          <div className="flex flex-wrap gap-2 justify-between items-start"><h2 className="font-display font-semibold">Döngüye kazandırılan kaynak</h2><ProvenanceBadge kind="simulation" /></div>
          <p className="text-xs text-muted mt-1">Son 12 ay · ton</p>
          <MonthlyArea data={MONTHLY_SERIES} />
        </section>
        <section className="panel p-5">
          <div className="flex flex-wrap gap-2 justify-between items-start"><h2 className="font-display font-semibold">Mahalle Döngü Ligi</h2><ProvenanceBadge kind="simulation" /></div>
          <p className="text-xs text-muted mt-1">Bileşik skor: önleme %40 · yeniden kullanım %30 · doğrulanmış geri kazanım %30</p>
          <ol className="mt-4 space-y-3">
            {league.map((n, i) => (
              <li key={n.id} className="grid grid-cols-[18px_1fr_auto] items-center gap-3 text-sm" title={`Önleme ${n.prevention} · Yeniden kullanım ${n.reuse} · Doğrulanmış geri kazanım ${n.verifiedRecovery}`}>
                <span className="font-mono text-xs text-muted">{i + 1}</span>
                <div>
                  <div className="flex justify-between"><span>{n.name}</span></div>
                  <div className="mt-1 h-1.5 rounded-full bg-line overflow-hidden"><div className="h-full rounded-full bg-lime" style={{ width: `${n.score}%` }} /></div>
                </div>
                <span className="font-display tabular-nums">{n.score}</span>
              </li>
            ))}
          </ol>
        </section>
        <section className="panel p-5">
          <div className="flex flex-wrap gap-2 justify-between items-start"><h2 className="font-display font-semibold">Son kaynak hareketleri</h2><ProvenanceBadge kind="simulation" /></div>
          <ul className="mt-4 relative">
            <span className="absolute left-[5px] top-2 bottom-2 w-px bg-line" />
            {RECENT_EVENTS.map((e) => (
              <li key={e.t} className="relative pl-6 pb-4 last:pb-0">
                <span className="absolute left-0 top-1.5 w-[11px] h-[11px] rounded-full border-2 border-obsidian" style={{ background: CATEGORY_META[e.cat].color }} />
                <div className="flex gap-2 text-xs"><span className="font-mono text-muted">{e.t}</span><span className="text-muted">{CATEGORY_META[e.cat].label}</span></div>
                <div className="text-sm">{e.text}</div>
                <div className="text-xs text-muted">{e.detail}</div>
              </li>
            ))}
          </ul>
        </section>
      </div>

      <div className="flex items-center gap-2 text-xs text-muted"><Boxes size={13} /> Ekonomik değer ve karbon değerleri gösterim amaçlı varsayımsal katsayılarla hesaplanır; Faz 2'de kaynaklı katsayı tablosuna bağlanacaktır.</div>
    </div>
  )
}
