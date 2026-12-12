import { lazy, Suspense, useEffect, useMemo, useRef, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { AnimatePresence, motion } from 'framer-motion'
import { useCityGraph } from '../../services/hooks'
import { api } from '../../services/api'
import type { LoopDiscoveryOutput, RankedLoop } from '../../engine/loops'
import type { Organization, ResourceCategory, ResourceFlow } from '../../domain/types'
import { CATEGORY_META, CATEGORY_ORDER, VERIFICATION_META } from '../../domain/categories'
import { flowCategory, materialById, orgById } from '../../data/cityGraph'
import { fmt1, fmtInt, fmtTRY } from '../../engine/impact'
import { usePrefersReducedMotion } from '../../lib/hooks'

const LoopLab3D = lazy(() => import('../../components/three/LoopLab3D'))

type Phase = 'idle' | 'searching' | 'merging' | 'linking' | 'complete'

const W = 1000
const H = 640
const CX = W / 2
const CY = H / 2 + 6
const RING = 215

const mapXY = (o: Organization) => ({ x: 70 + o.layout.x * (W - 140), y: 60 + o.layout.y * (H - 120) })
const ringXY = (i: number, n: number) => {
  const a = (i / n) * Math.PI * 2 - Math.PI / 2
  return { x: CX + Math.cos(a) * RING, y: CY + Math.sin(a) * RING }
}
const easeInOut = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2)

/** 0→1 arasında rAF ile ilerleyen tween */
function useTween(target: number, ms: number, instant: boolean) {
  const [v, setV] = useState(target)
  const from = useRef(target)
  useEffect(() => {
    if (instant) { setV(target); from.current = target; return }
    const start = performance.now()
    const a = from.current
    let raf = 0
    const tick = (now: number) => {
      const k = Math.min(1, (now - start) / ms)
      const cur = a + (target - a) * easeInOut(k)
      from.current = cur
      setV(cur)
      if (k < 1) raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [target, ms, instant])
  return v
}

/** Kenar eğrisi — uçlar düğüm kenarında biter */
function curve(a: { x: number; y: number }, b: { x: number; y: number }, bend: number, r = 16) {
  const dx = b.x - a.x
  const dy = b.y - a.y
  const len = Math.hypot(dx, dy) || 1
  const ax = a.x + (dx / len) * r
  const ay = a.y + (dy / len) * r
  const bx = b.x - (dx / len) * (r + 4)
  const by = b.y - (dy / len) * (r + 4)
  const cx = (a.x + b.x) / 2 - dy * bend
  const cy = (a.y + b.y) / 2 + dx * bend
  return { d: `M${ax.toFixed(1)} ${ay.toFixed(1)} Q${cx.toFixed(1)} ${cy.toFixed(1)} ${bx.toFixed(1)} ${by.toFixed(1)}`, mid: { x: (ax + 2 * cx + bx) / 4, y: (ay + 2 * cy + by) / 4 } }
}

function Stage({ orgs, flows, loop, phase, merge, linked, probe }: {
  orgs: Organization[]; flows: ResourceFlow[]; loop: RankedLoop | null; phase: Phase; merge: number; linked: number; probe: string | null
}) {
  const reduced = usePrefersReducedMotion()
  const idx = new Map(loop?.nodeIds.map((id, i) => [id, i]) ?? [])
  const n = loop?.nodeIds.length ?? 0
  const pos = (o: Organization) => {
    const m = mapXY(o)
    const i = idx.get(o.id)
    if (i === undefined || !loop) return m
    const r = ringXY(i, n)
    return { x: m.x + (r.x - m.x) * merge, y: m.y + (r.y - m.y) * merge }
  }
  const P = Object.fromEntries(orgs.map((o) => [o.id, pos(o)]))
  const loopFlows = loop?.flowIds ?? []
  const dim = loop ? 1 - merge * 0.88 : 1

  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-auto select-none" role="img" aria-label="Karabük kaynak ağı">
      {/* halka kılavuzu */}
      {loop && (
        <g opacity={merge}>
          <circle cx={CX} cy={CY} r={RING + 52} fill="none" stroke="var(--color-iron-rule)" strokeDasharray="1 7" />
          {Array.from({ length: 96 }).map((_, i) => {
            const a = (i / 96) * Math.PI * 2
            const r0 = RING + 44
            const r1 = RING + (i % 8 === 0 ? 32 : 39)
            return <line key={i} x1={CX + Math.cos(a) * r0} y1={CY + Math.sin(a) * r0} x2={CX + Math.cos(a) * r1} y2={CY + Math.sin(a) * r1} stroke="var(--color-iron-rule)" />
          })}
        </g>
      )}

      {/* tüm şehir akışları */}
      <g opacity={dim}>
        {flows.map((f) => {
          if (loop && loopFlows.includes(f.id)) return null
          const c = CATEGORY_META[flowCategory(f)]
          const { d } = curve(P[f.from], P[f.to], 0.14)
          const hot = probe && (f.from === probe || f.to === probe)
          return <path key={f.id} d={d} fill="none" stroke={c.color} strokeOpacity={hot ? 0.95 : 0.42} strokeWidth={hot ? 2.2 : 1.4} strokeDasharray={c.dash || undefined} />
        })}
      </g>

      {/* döngü akışları — sırayla çizilir */}
      {loop && phase !== 'merging' && loopFlows.map((fid, i) => {
        const f = flows.find((x) => x.id === fid)!
        if (i >= linked) return null
        const c = CATEGORY_META[flowCategory(f)]
        const { d, mid } = curve(P[f.from], P[f.to], -0.12, 20)
        return (
          <g key={fid}>
            <motion.path d={d} fill="none" stroke={c.color} strokeWidth={3.2} strokeDasharray={c.dash || undefined}
              initial={{ pathLength: reduced ? 1 : 0 }} animate={{ pathLength: 1 }} transition={{ duration: 0.6, ease: 'easeInOut' }} />
            {phase === 'complete' && !reduced && (
              <circle r={4.5} fill="var(--color-fog)">
                <animateMotion dur="2.4s" begin={`${i * 0.4}s`} repeatCount="indefinite" path={d} />
              </circle>
            )}
            <motion.text x={mid.x} y={mid.y} textAnchor="middle" dominantBaseline="middle" fontSize={13} className="font-mono"
              fill="var(--color-fog)" stroke="var(--color-iron)" strokeWidth={5} paintOrder="stroke"
              initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: reduced ? 0 : 0.4 }}>
              {materialById(f.materialId).name}
            </motion.text>
          </g>
        )
      })}

      {/* tamamlanma halkası */}
      {phase === 'complete' && !reduced && loop && (
        <motion.circle cx={CX} cy={CY} fill="none" stroke="var(--color-molten)" strokeWidth={2}
          initial={{ r: RING - 30, opacity: 0.9 }} animate={{ r: RING + 70, opacity: 0 }} transition={{ duration: 1.4, ease: 'easeOut' }} />
      )}

      {/* düğümler */}
      {orgs.map((o) => {
        const p = P[o.id]
        const inLoop = idx.has(o.id)
        const on = probe === o.id
        const op = loop ? (inLoop ? 1 : 1 - merge * 0.9) : 1
        const showLabel = !loop || inLoop || merge < 0.4
        const big = inLoop && merge > 0.5
        const label = inLoop && loop ? ringXY(idx.get(o.id)!, n) : null
        const lx = label ? (label.x - CX) * 0.2 : 0
        const ly = label ? (label.y - CY) * 0.2 : 0
        return (
          <g key={o.id} opacity={op}>
            {on && <circle cx={p.x} cy={p.y} r={22} fill="none" stroke="var(--color-molten)" strokeWidth={2} />}
            <rect x={p.x - (big ? 10 : 6)} y={p.y - (big ? 10 : 6)} width={big ? 20 : 12} height={big ? 20 : 12}
              fill={on || (inLoop && phase === 'complete') ? 'var(--color-molten)' : 'var(--color-iron)'}
              stroke={inLoop && loop ? 'var(--color-molten)' : 'var(--color-fog)'} strokeWidth={1.5} />
            {showLabel && <text x={p.x + lx} y={p.y + (big ? 34 + ly : 24)} textAnchor="middle" fontSize={big ? 20 : 13}
              className={big ? 'font-display uppercase' : 'font-sans'} fontWeight={big ? 700 : 500}
              fill={big ? 'var(--color-fog)' : 'var(--color-ash)'} stroke="var(--color-iron)" strokeWidth={4} paintOrder="stroke">
              {o.shortName}
            </text>}
          </g>
        )
      })}

      {loop && merge > 0.9 && (
        <g>
          <text x={CX} y={CY - 4} textAnchor="middle" className="font-display" fontWeight={800} fontSize={88} fill={phase === 'complete' ? 'var(--color-molten)' : 'var(--color-fog)'}>
            {Math.min(linked, n)}/{n}
          </text>
          <text x={CX} y={CY + 30} textAnchor="middle" className="font-mono" fontSize={12} fill="var(--color-ash)">
            {phase === 'complete' ? 'döngü kapandı' : 'halka bağlanıyor'}
          </text>
        </g>
      )}
    </svg>
  )
}

export default function Donguler() {
  const { data } = useCityGraph()
  const reduced = usePrefersReducedMotion()
  const [params, setParams] = useSearchParams()
  const [phase, setPhase] = useState<Phase>('idle')
  const [result, setResult] = useState<LoopDiscoveryOutput | null>(null)
  const [maxLen, setMaxLen] = useState(6)
  const [cat, setCat] = useState<ResourceCategory | 'all'>('all')
  const [index, setIndex] = useState(0)
  const [probe, setProbe] = useState<string | null>(null)
  const [linked, setLinked] = useState(0)
  const [show3d, setShow3d] = useState(false)
  const timers = useRef<number[]>([])
  const stageRef = useRef<HTMLDivElement>(null)
  const after = (ms: number, fn: () => void) => timers.current.push(window.setTimeout(fn, ms))
  const clear = () => { timers.current.forEach(clearTimeout); timers.current = [] }
  useEffect(() => clear, [])

  const list = useMemo(() => (result?.loops ?? []).filter((l) => cat === 'all' || l.categories.includes(cat)), [result, cat])
  const loop = phase === 'idle' || phase === 'searching' ? null : list[index] ?? null
  const merge = useTween(loop ? 1 : 0, 1300, reduced)

  /** Seçilen döngüyü kenar kenar bağla */
  const form = (i: number, l: RankedLoop[] = list) => {
    clear()
    setIndex(i)
    const target = l[i]
    if (!target) return
    if (reduced) { setLinked(target.stages); setPhase('complete'); return }
    setLinked(0)
    setPhase('merging')
    const start = loop ? 350 : 1350
    after(start, () => setPhase('linking'))
    target.flowIds.forEach((_, k) => after(start + 150 + k * 650, () => setLinked(k + 1)))
    after(start + 150 + target.stages * 650 + 200, () => setPhase('complete'))
  }

  const discover = async (len = maxLen) => {
    clear()
    stageRef.current?.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'center' })
    setPhase('searching')
    setLinked(0)
    const r = await api.discoverLoops({ maxLength: len })
    setResult(r)
    const loops = cat === 'all' ? r.loops : r.loops.filter((l) => l.categories.includes(cat))
    const wanted = params.get('dongu')
    const start = Math.max(0, wanted ? loops.findIndex((l) => l.id === wanted) : 0)
    // Arama izini gerçek DFS sırasıyla tekrar oynat
    const steps = reduced ? 0 : Math.min(r.trace.length, 60)
    for (let i = 0; i < steps; i++) after((1800 * i) / steps, () => setProbe(r.trace[Math.floor((i / steps) * r.trace.length)]))
    after(reduced ? 0 : 1900, () => { setProbe(null); form(start, loops) })
  }

  const go = (d: number) => {
    if (!list.length) return
    const i = (index + d + list.length) % list.length
    setParams(list[i] ? { dongu: list[i].id } : {}, { replace: true })
    form(i)
  }

  const flows = data?.flows ?? []
  const orgs = data?.orgs ?? []
  const shown = loop ? loop.flowIds.map((id) => flows.find((f) => f.id === id)!).filter(Boolean) : []

  return (
    <div className="iron-scope min-h-screen">
      <section className="mx-auto max-w-[1480px] px-5 md:px-10 pt-24 md:pt-28">
        <div className="grid lg:grid-cols-12 gap-6 items-end">
          <div className="lg:col-span-7">
            <div className="label text-ash">Döngüleri keşfet</div>
            <h1 className="poster mt-4 text-[clamp(2.6rem,5.2vw,4.8rem)] text-fog">
              Şehir zaten <span className="serif-i text-molten">bir döngü</span> saklıyor.
            </h1>
          </div>
          <div className="lg:col-span-4 lg:col-start-9">
            <p className="text-ash text-[16px] leading-relaxed">
              Aşağıda Karabük’ün temsili kaynak ağı var: {orgs.length} aktör, {flows.length} malzeme akışı. Düğmeye bastığında
              döngü arama algoritması ağı gerçekten tarar ve kendi içinde kapanan zincirleri bulur.
            </p>
            {phase === 'idle' ? (
              <button onClick={() => discover()} className="btn-solid mt-6" data-run>Döngüleri Keşfet</button>
            ) : (
              <div className="mt-6 py-4 font-mono text-[12px] text-ash min-h-[3.4rem]">
                {phase === 'searching'
                  ? <>Ağ taranıyor · ziyaret edilen: <span className="text-fog">{probe ? orgById(probe).shortName : '—'}</span></>
                  : phase === 'complete' ? `${result?.stats.cycles ?? 0} döngü bulundu · aşağıda adım adım` : 'Döngü oluşuyor…'}
              </div>
            )}
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-[1480px] px-2 md:px-10 mt-4">
        <div ref={stageRef} className="relative border-y border-iron-rule">
          {data ? (
            <Stage orgs={orgs} flows={flows} loop={loop} phase={phase} merge={merge} linked={linked} probe={probe} />
          ) : (
            <div className="aspect-[1000/640]" />
          )}
        </div>
      </section>

      {/* Döngü anlatımı */}
      <section className="mx-auto max-w-[1480px] px-5 md:px-10 py-10 md:py-14">
        <AnimatePresence mode="wait">
          {loop && (
            <motion.div key={loop.id} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.35 }}
              className="grid lg:grid-cols-12 gap-10">
              <div className="lg:col-span-5">
                <div className="flex items-center gap-5 font-mono text-[12px] text-ash">
                  <button onClick={() => go(-1)} className="hover:text-fog" aria-label="Önceki döngü">← Önceki</button>
                  <span>{index + 1} / {list.length}</span>
                  <button onClick={() => go(1)} className="hover:text-fog" aria-label="Sonraki döngü">Sonraki →</button>
                </div>
                <h2 className="mt-5 font-display font-bold uppercase text-[2.4rem] md:text-[3rem] leading-[0.92] text-fog">
                  {loop.nodeIds.map((id) => orgById(id).shortName).join(' → ')}
                </h2>
                <p className="mt-5 text-ash leading-relaxed">
                  {loop.stages} halkalı bir döngü. Senaryo değerleriyle ayda yaklaşık <span className="text-fog">{fmtTRY(loop.economic.valueTRYPerMonth)}</span> değerinde
                  malzeme el değiştirir ve <span className="text-fog">{fmt1(loop.environmental.co2eTonsPerMonth)} t</span> CO₂e kaçınımı varsayılır.
                  Bağlantıların ne kadar kanıtlı olduğu: <span className="text-fog">%{Math.round(loop.confidence * 100)}</span>.
                </p>
                <p className="mt-3 font-mono text-[11px] text-ash">Graf üzerinde bulunmuş bir döngüdür; sahada fiziksel olarak doğrulanmamıştır.</p>
              </div>
              <ol className="lg:col-span-6 lg:col-start-7 border-t border-iron-rule">
                {shown.map((f, i) => (
                  <li key={f.id} className={`grid grid-cols-[2.5rem_1fr] gap-3 py-4 border-b border-iron-rule transition-opacity ${i < linked ? 'opacity-100' : 'opacity-30'}`}>
                    <span className="font-mono text-[12px] text-ash pt-1">{String(i + 1).padStart(2, '0')}</span>
                    <div>
                      <div className="text-fog">
                        {orgById(f.from).shortName} <span className="text-ash">→</span> {orgById(f.to).shortName}:{' '}
                        <span style={{ color: CATEGORY_META[flowCategory(f)].color }}>■</span> {materialById(f.materialId).name.toLocaleLowerCase('tr-TR')}
                      </div>
                      <div className="text-ash text-[14px] mt-0.5">{VERIFICATION_META[f.verification].label} · {f.requirements[0]}</div>
                    </div>
                  </li>
                ))}
              </ol>
            </motion.div>
          )}
        </AnimatePresence>

        {(phase === 'complete' || phase === 'idle') && result && (
          <div className="mt-10">
            <button onClick={() => discover()} className="btn-line text-fog">Aramayı yeniden çalıştır</button>
          </div>
        )}

        {/* Gelişmiş ayrıntılar */}
        <details className="mt-14 border-t border-iron-rule pt-6 group">
          <summary className="cursor-pointer list-none flex items-center justify-between text-fog">
            <span className="font-display font-bold uppercase text-xl tracking-tight">Gelişmiş ayrıntılar</span>
            <span className="font-mono text-[12px] text-ash group-open:hidden">Aç +</span>
            <span className="font-mono text-[12px] text-ash hidden group-open:inline">Kapat −</span>
          </summary>

          <div className="mt-8 grid lg:grid-cols-12 gap-10 text-[14px]">
            <div className="lg:col-span-4 space-y-6">
              <div>
                <div className="label text-ash">Algoritma</div>
                <p className="mt-2 text-fog/90 leading-relaxed">
                  Johnson temel döngü algoritması, Tarjan güçlü bağlı bileşen ayrıştırmasıyla. Skor = 0,45·güven + 0,30·√(değer) + 0,25·√(CO₂e), normalize.
                </p>
              </div>
              {result && (
                <dl className="grid grid-cols-2 gap-y-2 font-mono text-[12px]">
                  <dt className="text-ash">Düğüm / kenar</dt><dd className="text-fog">{result.stats.nodes} / {result.stats.edges}</dd>
                  <dt className="text-ash">Döngülü bileşen</dt><dd className="text-fog">{result.stats.nonTrivialScc}</dd>
                  <dt className="text-ash">DFS çağrısı</dt><dd className="text-fog">{fmtInt(result.stats.dfsCalls)}</dd>
                  <dt className="text-ash">Uzunluk budaması</dt><dd className="text-fog">{result.stats.prunedByLength}</dd>
                  <dt className="text-ash">Bulunan döngü</dt><dd className="text-fog">{result.stats.cycles}</dd>
                  <dt className="text-ash">Süre</dt><dd className="text-fog">{result.stats.ms.toFixed(2)} ms</dd>
                </dl>
              )}
              <label className="block">
                <span className="label text-ash">En fazla halka sayısı: {maxLen}</span>
                <input type="range" min={3} max={8} value={maxLen} onChange={(e) => setMaxLen(+e.target.value)} onMouseUp={() => discover(maxLen)} onTouchEnd={() => discover(maxLen)} onKeyUp={() => discover(maxLen)}
                  className="mt-3 w-full accent-[var(--color-molten)]" />
              </label>
              <div>
                <div className="label text-ash">Malzeme türü</div>
                <div className="mt-3 flex flex-wrap gap-2">
                  {(['all', ...CATEGORY_ORDER] as const).map((c) => (
                    <button key={c} onClick={() => { setCat(c); setIndex(0); if (result) setPhase('idle') }} aria-pressed={cat === c}
                      className={`px-2.5 py-1 border rounded-[2px] text-[13px] ${cat === c ? 'border-fog text-fog' : 'border-iron-rule text-ash hover:text-fog'}`}>
                      {c !== 'all' && <span className="mr-1.5" style={{ color: CATEGORY_META[c].color }}>■</span>}
                      {c === 'all' ? 'Tümü' : CATEGORY_META[c].label}
                    </button>
                  ))}
                </div>
              </div>
              <Link to="/calisma-alani/dongu-kesfi" className="btn-line text-fog">Döngü laboratuvarı (çalışma alanı)</Link>
            </div>

            <div className="lg:col-span-8">
              {list.length > 0 && (
                <div className="overflow-x-auto">
                  <table className="w-full text-left min-w-[560px]">
                    <thead className="font-mono text-[11px] text-ash">
                      <tr className="border-b border-iron-rule"><th className="py-2 pr-3">#</th><th className="pr-3">Döngü</th><th className="pr-3 text-right">Skor</th><th className="pr-3 text-right">Güven</th><th className="text-right">Değer / ay</th></tr>
                    </thead>
                    <tbody>
                      {list.map((l, i) => (
                        <tr key={l.id} onClick={() => { setParams({ dongu: l.id }, { replace: true }); form(i) }}
                          className={`border-b border-iron-rule cursor-pointer hover:bg-iron-2 ${i === index && loop ? 'text-molten' : 'text-fog/90'}`}>
                          <td className="py-2 pr-3 font-mono text-[12px]">{i + 1}</td>
                          <td className="pr-3">{l.nodeIds.map((id) => orgById(id).shortName).join(' → ')}</td>
                          <td className="pr-3 text-right font-mono">{l.score.toFixed(2)}</td>
                          <td className="pr-3 text-right font-mono">%{Math.round(l.confidence * 100)}</td>
                          <td className="text-right font-mono">{fmtTRY(l.economic.valueTRYPerMonth)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
              <div className="mt-8">
                <button onClick={() => setShow3d(!show3d)} className="btn-line text-fog">{show3d ? '3B görünümü kapat' : '3B görünümü aç'}</button>
                {show3d && data && (
                  <div className="mt-4 h-[460px] border border-iron-rule">
                    <Suspense fallback={null}>
                      <LoopLab3D orgs={orgs} flows={flows} loopNodes={loop?.nodeIds ?? null} loopFlows={loop?.flowIds ?? null} revealStep={linked} completed={phase === 'complete'} />
                    </Suspense>
                  </div>
                )}
              </div>
            </div>
          </div>
        </details>
      </section>
    </div>
  )
}
