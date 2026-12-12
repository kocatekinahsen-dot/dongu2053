import { lazy, Suspense, useEffect, useMemo, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { AlertTriangle, Box, Cpu, Infinity as InfinityIcon, Layers2, Play, RotateCcw, ShieldAlert, Sparkles, Square } from 'lucide-react'
import { PageHeader } from '../../components/app/AppLayout'
import { CategoryLegend, ResourceNetwork } from '../../components/app/ResourceNetwork'
import { ProvenanceBadge } from '../../components/ui/Provenance'
import { useCityGraph } from '../../services/hooks'
import { api } from '../../services/api'
import type { LoopDiscoveryOutput, RankedLoop } from '../../engine/loops'
import { getCityData, materialById, orgById } from '../../data/cityGraph'
import { CATEGORY_META, SECTOR_META, VERIFICATION_META } from '../../domain/categories'
import { fmt1, fmtInt, fmtTRY } from '../../engine/impact'
import type { ResourceCategory } from '../../domain/types'
import { usePrefersReducedMotion } from '../../lib/hooks'

const LoopLab3D = lazy(() => import('../../components/three/LoopLab3D'))

type Phase = 'idle' | 'searching' | 'building' | 'complete'

export default function LoopLab() {
  const { data } = useCityGraph()
  const reduced = usePrefersReducedMotion()
  const [maxLen, setMaxLen] = useState(6)
  const [view, setView] = useState<'2d' | '3d'>('2d')
  const [phase, setPhase] = useState<Phase>('idle')
  const [result, setResult] = useState<LoopDiscoveryOutput | null>(null)
  const [traceIdx, setTraceIdx] = useState(0)
  const [loop, setLoop] = useState<RankedLoop | null>(null)
  const [step, setStep] = useState(0)
  const [catFilter, setCatFilter] = useState<ResourceCategory | 'all'>('all')
  const [log, setLog] = useState<string[]>([])
  const timers = useRef<number[]>([])

  const clearTimers = () => {
    timers.current.forEach((t) => clearTimeout(t))
    timers.current = []
  }
  useEffect(() => clearTimers, [])

  const after = (ms: number, fn: () => void) => timers.current.push(window.setTimeout(fn, ms))

  /** Döngüyü kenar kenar oluşturur */
  const build = (l: RankedLoop) => {
    clearTimers()
    setLoop(l)
    if (reduced) {
      setStep(l.flowIds.length)
      setPhase('complete')
      return
    }
    setStep(0)
    setPhase('building')
    l.flowIds.forEach((_, i) => after(450 + i * 750, () => setStep(i + 1)))
    after(450 + l.flowIds.length * 750 + 250, () => setPhase('complete'))
  }

  const discover = async () => {
    clearTimers()
    setLoop(null)
    setStep(0)
    setPhase('searching')
    setLog([`> loop_discovery.run(max_length=${maxLen})`])
    const r = await api.discoverLoops({ maxLength: maxLen })
    setResult(r)
    const s = r.stats
    const lines = [
      `  graf: ${s.nodes} düğüm, ${s.edges} yönlü kenar`,
      `  tarjan: ${s.nonTrivialScc} döngü içeren bileşen tarandı`,
      `  johnson: ${fmtInt(s.dfsCalls)} DFS çağrısı, ${s.prunedByLength} uzunluk budaması`,
      `  ✓ ${s.cycles} temel döngü bulundu · ${s.ms.toFixed(2)} ms`,
      `  skorlama: 0.45·güven + 0.30·değer + 0.25·CO₂e`,
    ]
    // DFS izini tekrar oynat
    const steps = Math.min(r.trace.length, 90)
    const dur = reduced ? 0 : 1800
    for (let i = 0; i <= steps; i++) after((dur * i) / Math.max(1, steps), () => setTraceIdx(Math.floor((i / steps) * r.trace.length)))
    lines.forEach((ln, i) => after((reduced ? 0 : 350) + i * (reduced ? 0 : 380), () => setLog((L) => [...L, ln])))
    after(dur + 300, () => {
      setTraceIdx(-1)
      const top = r.loops.find((l) => l.nodeIds.join('>') === 'cafes>mushroom>compost>farmers') ?? r.loops[0]
      if (top) build(top)
      else setPhase('idle')
    })
  }

  const reset = () => {
    clearTimers()
    setPhase('idle')
    setLoop(null)
    setResult(null)
    setStep(0)
    setLog([])
  }

  const loops = useMemo(() => (result?.loops ?? []).filter((l) => catFilter === 'all' || l.categories.includes(catFilter)), [result, catFilter])
  const visiting = phase === 'searching' && result && traceIdx >= 0 ? result.trace[Math.min(traceIdx, result.trace.length - 1)] : null

  if (!data) return null

  const hlNodes = loop ? new Set(loop.nodeIds.slice(0, Math.max(1, step + 1))) : visiting ? new Set([visiting]) : null
  const hlFlows = loop ? new Set(loop.flowIds) : phase === 'searching' ? new Set<string>() : null

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="Loop Discovery AI · Döngü Keşif Laboratuvarı"
        title="Şehrin gizli döngülerini keşfet."
        desc="Karabük'ün kaynak grafında, bir aktörden çıkıp yine ona dönen çok aşamalı kaynak zincirlerini gerçek bir graf algoritmasıyla arar."
        right={
          <>
            <div className="flex rounded-full border border-line p-1" role="tablist" aria-label="Görünüm">
              {(['2d', '3d'] as const).map((v) => (
                <button key={v} role="tab" aria-selected={view === v} onClick={() => setView(v)} className={`px-3 py-1.5 rounded-full text-xs font-mono flex items-center gap-1.5 ${view === v ? 'bg-soft text-obsidian' : 'text-muted hover:text-soft'}`}>
                  {v === '2d' ? <Layers2 size={13} /> : <Box size={13} />} {v.toUpperCase()}
                </button>
              ))}
            </div>
          </>
        }
      />

      <div className="grid xl:grid-cols-[1fr_380px] gap-4">
        {/* Sahne */}
        <div className="panel overflow-hidden relative">
          <div className="flex flex-wrap items-center justify-between gap-3 p-4 border-b border-line">
            <div className="flex flex-wrap items-center gap-3">
              <button onClick={discover} disabled={phase === 'searching'} className="btn-primary !py-2.5 !px-5 !text-sm disabled:opacity-60">
                {phase === 'searching' ? <><Cpu size={16} className="animate-spin" /> Aranıyor…</> : <><Play size={16} /> Döngüleri Keşfet</>}
              </button>
              <label className="flex items-center gap-2 text-xs text-muted">
                Maks. aşama
                <input type="range" min={2} max={8} value={maxLen} onChange={(e) => setMaxLen(+e.target.value)} className="accent-[#FF5A2A] w-24" aria-label="Maksimum döngü uzunluğu" />
                <span className="font-mono text-soft w-3">{maxLen}</span>
              </label>
              {phase !== 'idle' && <button onClick={reset} className="chip hover:text-soft"><RotateCcw size={12} /> Sıfırla</button>}
            </div>
            <CategoryLegend />
          </div>

          <div className="overflow-x-auto"><div className="relative aspect-[1000/640] min-w-[620px]">
            <div className="pointer-events-none absolute inset-0 grid-bg opacity-[0.1]" />
            {view === '2d' ? (
              <ResourceNetwork
                orgs={data.orgs}
                flows={data.flows}
                highlightNodes={hlNodes}
                highlightFlows={hlFlows}
                revealOrder={loop?.flowIds}
                revealStep={step}
                completed={phase === 'complete'}
                particles={phase !== 'searching'}
                onSelect={() => {}}
              />
            ) : (
              <Suspense fallback={<div className="absolute inset-0 grid place-items-center text-muted text-sm">3D sahne yükleniyor…</div>}>
                <div className="absolute inset-0">
                  <LoopLab3D orgs={data.orgs} flows={data.flows} loopNodes={loop?.nodeIds ?? null} loopFlows={loop?.flowIds ?? null} revealStep={step} completed={phase === 'complete'} />
                </div>
              </Suspense>
            )}

            {/* Tamamlanma bildirimi */}
            <AnimatePresence>
              {phase === 'complete' && loop && (
                <motion.div initial={{ opacity: 0, scale: 0.9, y: 10 }} animate={{ opacity: 1, scale: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ type: 'spring', stiffness: 200, damping: 18 }} className="absolute top-4 right-4 chip !text-xs !px-4 !py-2 text-obsidian bg-lime border-lime shadow-[0_0_40px_#FF5A2A66]">
                  <InfinityIcon size={14} /> DÖNGÜ KAPANDI · {loop.stages} AŞAMA
                </motion.div>
              )}
            </AnimatePresence>

            {/* Algoritma konsolu */}
            <AnimatePresence>
              {log.length > 0 && (
                <motion.pre initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="absolute left-3 bottom-3 max-w-[min(440px,calc(100%-24px))] rounded-xl border border-line bg-obsidian/85 backdrop-blur p-3 text-[10.5px] leading-relaxed font-mono text-muted whitespace-pre-wrap">
                  {log.map((l, i) => <div key={i} className={l.includes('✓') ? 'text-lime' : l.startsWith('>') ? 'text-soft' : ''}>{l}</div>)}
                  {phase === 'searching' && visiting && <div className="text-cyan">  ziyaret: {orgById(visiting).shortName}</div>}
                </motion.pre>
              )}
            </AnimatePresence>

            {phase === 'idle' && (
              <div className="absolute inset-0 grid place-items-center pointer-events-none">
                <div className="text-center bg-obsidian/70 backdrop-blur rounded-2xl px-6 py-5 border border-line">
                  <Sparkles className="mx-auto text-lime" />
                  <div className="mt-2 font-display text-lg">{data.orgs.length} aktör · {data.flows.length} kaynak akışı</div>
                  <div className="text-sm text-muted">Aramayı başlatmak için “Döngüleri Keşfet”e basın.</div>
                </div>
              </div>
            )}
          </div></div>
        </div>

        {/* Detay paneli */}
        <aside className="panel p-5 min-h-[460px]">
          {loop ? <LoopDetails loop={loop} step={step} phase={phase} /> : <HowItWorks />}
        </aside>
      </div>

      {/* Bulunan döngüler */}
      {result && (
        <section className="panel p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-xl font-semibold">Bulunan döngüler <span className="text-muted font-normal">({loops.length}/{result.loops.length})</span></h2>
              <p className="text-xs text-muted">Skora göre sıralı. Bir döngüye tıklayarak oluşumunu izleyin.</p>
            </div>
            <div className="flex flex-wrap gap-1.5">
              <button onClick={() => setCatFilter('all')} className={`chip ${catFilter === 'all' ? 'text-obsidian bg-soft border-soft' : 'hover:text-soft'}`}>Tümü</button>
              {(Object.keys(CATEGORY_META) as ResourceCategory[]).map((c) => (
                <button key={c} onClick={() => setCatFilter(c)} className={`chip ${catFilter === c ? 'text-soft border-white/30 bg-white/5' : 'hover:text-soft'}`}>
                  <span className="w-2 h-2 rounded-full" style={{ background: CATEGORY_META[c].color }} />{CATEGORY_META[c].label}
                </button>
              ))}
            </div>
          </div>
          <div className="mt-4 grid sm:grid-cols-2 xl:grid-cols-3 gap-3">
            {loops.slice(0, 18).map((l, i) => (
              <button key={l.id} onClick={() => build(l)} className={`text-left rounded-2xl border p-4 transition-all hover:border-lime/40 ${loop?.id === l.id ? 'border-lime/60 bg-lime/[0.04]' : 'border-line'}`}>
                <div className="flex items-center justify-between">
                  <span className="font-mono text-[10px] text-muted">#{i + 1} · {l.stages} AŞAMA</span>
                  <ConfidenceDots v={l.confidence} />
                </div>
                <div className="mt-2 text-sm leading-snug">{l.nodeIds.map((id) => orgById(id).shortName).join(' → ')} <span className="text-lime">↺</span></div>
                <div className="mt-3 flex items-center gap-1.5">
                  {l.categories.map((c) => <span key={c} className="w-2 h-2 rounded-full" style={{ background: CATEGORY_META[c].color }} title={CATEGORY_META[c].label} />)}
                  <span className="ml-auto font-mono text-[11px] text-muted">skor {l.score.toFixed(2)}</span>
                </div>
              </button>
            ))}
          </div>
          {loops.length > 18 && <p className="mt-3 text-xs text-muted">+{loops.length - 18} döngü daha · kategori filtresi ile daraltın.</p>}
        </section>
      )}
    </div>
  )
}

function ConfidenceDots({ v }: { v: number }) {
  const n = Math.round(v * 5)
  return (
    <span className="flex gap-0.5" title={`Güven %${Math.round(v * 100)}`} aria-label={`Güven yüzde ${Math.round(v * 100)}`}>
      {Array.from({ length: 5 }, (_, i) => <span key={i} className={`w-1.5 h-1.5 rounded-full ${i < n ? 'bg-lime' : 'bg-line'}`} />)}
    </span>
  )
}

function LoopDetails({ loop, step, phase }: { loop: RankedLoop; step: number; phase: Phase }) {
  const flows = loop.flowIds.map((id) => getCityData().flows.find((f) => f.id === id)!)
  const sectors = [...new Set(loop.nodeIds.map((id) => SECTOR_META[orgById(id).sector].label))]
  return (
    <div>
      <div className="flex items-center justify-between">
        <div className="eyebrow text-lime">{phase === 'complete' ? 'Döngü tamamlandı' : 'Döngü oluşuyor…'}</div>
        <span className="font-mono text-xs text-muted">{Math.min(step, loop.stages)}/{loop.stages}</span>
      </div>
      <div className="mt-2 h-1 rounded-full bg-line overflow-hidden"><motion.div className="h-full bg-lime" animate={{ width: `${(Math.min(step, loop.stages) / loop.stages) * 100}%` }} /></div>

      <ol className="mt-5 relative">
        {flows.map((f, i) => {
          const m = materialById(f.materialId)
          const on = i < step
          return (
            <li key={f.id} className={`relative pl-7 pb-4 transition-opacity duration-500 ${on ? 'opacity-100' : 'opacity-30'}`}>
              <span className="absolute left-[7px] top-4 bottom-0 w-px" style={{ background: on ? CATEGORY_META[m.category].color : '#16302A' }} />
              <span className="absolute left-0 top-1 w-[15px] h-[15px] rounded-full border-2" style={{ borderColor: on ? '#FF5A2A' : '#2a4a40', background: on ? '#FF5A2A' : 'transparent' }} />
              <div className="text-sm font-medium">{orgById(f.from).shortName}</div>
              <div className="text-xs text-muted flex flex-wrap items-center gap-1.5 mt-0.5">
                <span className="w-2 h-2 rounded-full" style={{ background: CATEGORY_META[m.category].color }} />
                {m.name} · {fmt1(f.monthlyQuantity)} {m.unit}/ay
                <span className={`font-mono text-[10px] ${VERIFICATION_META[f.verification].tone}`}>· {VERIFICATION_META[f.verification].label}</span>
              </div>
            </li>
          )
        })}
        <li className="pl-7 text-sm text-lime flex items-center gap-2"><InfinityIcon size={14} /> {orgById(loop.nodeIds[0]).shortName} (başa dönüş)</li>
      </ol>

      <dl className="mt-5 grid grid-cols-2 gap-2.5 text-sm">
        <div className="rounded-xl border border-line p-3"><dt className="text-[11px] text-muted">Aşama sayısı</dt><dd className="font-display text-2xl">{loop.stages}</dd></div>
        <div className="rounded-xl border border-line p-3"><dt className="text-[11px] text-muted">Graf güveni</dt><dd className="font-display text-2xl">%{Math.round(loop.confidence * 100)}</dd></div>
        <div className="rounded-xl border border-line p-3"><dt className="text-[11px] text-muted flex justify-between">Potansiyel değer</dt><dd className="font-display text-lg">{fmtTRY(loop.economic.valueTRYPerMonth)}<span className="text-xs text-muted">/ay</span></dd></div>
        <div className="rounded-xl border border-line p-3"><dt className="text-[11px] text-muted">Potansiyel CO₂e</dt><dd className="font-display text-lg">{fmt1(loop.environmental.co2eTonsPerMonth)} t<span className="text-xs text-muted">/ay</span></dd></div>
      </dl>
      <div className="mt-2 flex gap-1.5"><ProvenanceBadge kind="computed" /><ProvenanceBadge kind="assumption" /></div>

      <div className="mt-5">
        <div className="eyebrow">Katılımcı sektörler</div>
        <div className="mt-2 flex flex-wrap gap-1.5">{sectors.map((s) => <span key={s} className="chip text-soft/90">{s}</span>)}</div>
      </div>

      <div className="mt-5">
        <div className="eyebrow">Teknik doğrulama gereksinimleri</div>
        <ul className="mt-2 space-y-1.5">
          {loop.requirements.slice(0, 8).map((r) => <li key={r} className="text-sm flex items-start gap-2"><Square size={12} className="mt-1 text-muted shrink-0" />{r}</li>)}
        </ul>
      </div>

      <div className="mt-5 rounded-2xl border border-amber/30 bg-amber/[0.04] p-4">
        <div className="flex items-center gap-2 text-amber text-sm font-medium"><ShieldAlert size={16} /> Graf döngüsü ≠ doğrulanmış üretim döngüsü</div>
        <p className="mt-1.5 text-xs text-muted leading-relaxed">Bu döngü, şehir grafında kapalı bir yol olduğunu gösterir. Fiziksel olarak uygulanabilmesi için yukarıdaki teknik, hijyenik ve ekonomik koşulların sahada doğrulanması gerekir.</p>
      </div>
    </div>
  )
}

function HowItWorks() {
  return (
    <div>
      <div className="eyebrow">Algoritma nasıl çalışır?</div>
      <ol className="mt-5 space-y-5 text-sm">
        {[
          ['Graf', 'Her aktör bir düğüm, her kaynak akışı yönlü bir kenardır.'],
          ['Tarjan SCC', 'Birbirine ulaşabilen düğüm kümeleri bulunur; döngüler yalnızca bunların içinde olabilir.'],
          ['Johnson', 'Her bileşende, bloklama kümesiyle gereksiz yolları eleyerek tüm temel döngüler listelenir.'],
          ['Skor', 'Kenar doğrulama düzeyi, temsili ekonomik değer ve potansiyel CO₂e etkisi birleştirilir.'],
        ].map(([t, d], i) => (
          <li key={t} className="flex gap-3">
            <span className="font-mono text-xs text-lime pt-0.5">0{i + 1}</span>
            <div><div className="font-display text-base">{t}</div><div className="text-muted">{d}</div></div>
          </li>
        ))}
      </ol>
      <div className="mt-6 rounded-2xl border border-line p-4 text-xs text-muted flex gap-2">
        <AlertTriangle size={14} className="text-amber shrink-0 mt-0.5" />
        Sonuçlar temsili Karabük senaryosu üzerinde hesaplanır. Bulunan her döngü bir hipotezdir; doğrulama gereksinimleriyle birlikte sunulur.
      </div>
    </div>
  )
}
