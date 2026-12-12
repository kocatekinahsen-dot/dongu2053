import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { AnimatePresence, motion } from 'framer-motion'
import { discoverLoops, type RankedLoop } from '../../engine/loops'
import { getCityData, materialById, orgById } from '../../data/cityGraph'
import { useCity } from '../../store/useCityData'
import { fmt1 } from '../../engine/impact'
import { usePrefersReducedMotion } from '../../lib/hooks'

/** Ana sayfa · 3. bölüm — bir malzeme seç, gerçek döngü arama algoritmasının bulduğu döngüyü izle. */

const CHOICES = [
  { material: 'coffee', label: 'Kahve telvesi', from: 'Bir kafeden' },
  { material: 'swarf', label: 'Metal talaşı', from: 'Bir atölyeden' },
  { material: 'linen', label: 'Eski çarşaf', from: 'Bir otelden' },
  { material: 'pc', label: 'Eski bilgisayar', from: 'Bir evden' },
]

const R = 178
const C = 260
const pt = (i: number, n: number, r = R) => {
  const a = (i / n) * Math.PI * 2 - Math.PI / 2
  return { x: C + Math.cos(a) * r, y: C + Math.sin(a) * r }
}

function pickLoop(loops: RankedLoop[], materialId: string): RankedLoop | null {
  const ids = new Set(getCityData().flows.filter((f) => f.materialId === materialId).map((f) => f.id))
  const loop = loops.find((l) => l.flowIds.some((id) => ids.has(id)))
  if (!loop) return null
  // Döngüyü seçilen malzemenin çıktığı düğümden başlat
  const startFlow = loop.flowIds.findIndex((id) => ids.has(id))
  const rot = (a: string[]) => [...a.slice(startFlow), ...a.slice(0, startFlow)]
  return { ...loop, nodeIds: rot(loop.nodeIds), flowIds: rot(loop.flowIds) }
}

function LoopDrawing({ loop, step, onStep }: { loop: RankedLoop; step: number; onStep: (i: number) => void }) {
  const reduced = usePrefersReducedMotion()
  const n = loop.nodeIds.length
  const flows = loop.flowIds.map((id) => getCityData().flows.find((f) => f.id === id)!)
  const a0 = pt(step, n)
  const a1 = pt((step + 1) % n, n)
  const arc = `M${a0.x} ${a0.y} A${R} ${R} 0 0 1 ${a1.x} ${a1.y}`
  return (
    <svg viewBox="-80 -10 680 540" className="w-full max-w-[560px] mx-auto overflow-visible" role="img" aria-label="Seçilen malzemenin döngüsü">
      {/* ölçü halkaları */}
      <circle cx={C} cy={C} r={R + 46} fill="none" stroke="var(--color-iron-rule)" strokeDasharray="1 7" />
      <circle cx={C} cy={C} r={R} fill="none" stroke="var(--color-ash)" strokeOpacity={0.45} strokeWidth={1.5} />
      {Array.from({ length: 72 }).map((_, i) => {
        const p0 = pt(i, 72, R + 40)
        const p1 = pt(i, 72, R + (i % 6 === 0 ? 30 : 36))
        return <line key={i} x1={p0.x} y1={p0.y} x2={p1.x} y2={p1.y} stroke="var(--color-iron-rule)" />
      })}
      {/* aktif adım yayı */}
      <motion.path key={`${loop.id}-${step}`} d={arc} fill="none" stroke="var(--color-molten)" strokeWidth={4}
        initial={{ pathLength: reduced ? 1 : 0 }} animate={{ pathLength: 1 }} transition={{ duration: 0.9, ease: 'easeInOut' }} />
      {/* malzeme yolu üzerinde dolaşan nokta */}
      {!reduced && (
        <circle r={5} fill="var(--color-molten)">
          <animateMotion dur={`${n * 3}s`} repeatCount="indefinite"
            path={`M${C} ${C - R} A${R} ${R} 0 1 1 ${C - 0.01} ${C - R}`} />
        </circle>
      )}
      {/* kenar etiketleri */}
      {flows.map((f, i) => {
        const mid = pt(i + 0.5, n, R - 34)
        return (
          <text key={f.id} x={mid.x} y={mid.y} textAnchor="middle" dominantBaseline="middle"
            className="font-mono" fontSize={11} fill={i === step ? 'var(--color-fog)' : 'var(--color-ash)'}>
            {materialById(f.materialId).name.length > 18 ? materialById(f.materialId).name.slice(0, 16) + '…' : materialById(f.materialId).name}
          </text>
        )
      })}
      {/* düğümler */}
      {loop.nodeIds.map((id, i) => {
        const p = pt(i, n)
        const lp = pt(i, n, R + 66)
        const active = i === step || i === (step + 1) % n
        return (
          <g key={id} className="cursor-pointer" onClick={() => onStep(i)}>
            <circle cx={p.x} cy={p.y} r={22} fill="transparent" />
            <rect x={p.x - 8} y={p.y - 8} width={16} height={16}
              fill={active ? 'var(--color-molten)' : 'var(--color-iron)'} stroke={active ? 'var(--color-molten)' : 'var(--color-fog)'} strokeWidth={1.5} />
            <text x={lp.x} y={lp.y} textAnchor={lp.x < C - 20 ? 'end' : lp.x > C + 20 ? 'start' : 'middle'} dominantBaseline="middle"
              className="font-display uppercase" fontWeight={700} fontSize={19} letterSpacing="0.02em" fill={active ? 'var(--color-fog)' : 'var(--color-ash)'}>
              {orgById(id).shortName}
            </text>
          </g>
        )
      })}
      <text x={C} y={C - 6} textAnchor="middle" className="font-display" fontWeight={800} fontSize={64} fill="var(--color-fog)">{n}</text>
      <text x={C} y={C + 22} textAnchor="middle" className="font-mono" fontSize={11} fill="var(--color-ash)">halkalı döngü</text>
    </svg>
  )
}

export function LoopJourney() {
  const city = useCity()
  const { loops } = useMemo(() => discoverLoops({ maxLength: 6, flows: city.flows, nodeIds: city.organizations.map((o) => o.id) }), [city])
  const [choice, setChoice] = useState(0)
  const [step, setStep] = useState(0)
  const loop = useMemo(() => pickLoop(loops, CHOICES[choice].material), [loops, choice])

  const flow = loop ? city.flows.find((f) => f.id === loop.flowIds[step]) : undefined
  const mat = flow ? materialById(flow.materialId) : undefined

  return (
    <section className="iron-scope relative">
      <div className="mx-auto max-w-[1480px] px-5 md:px-10 py-24 md:py-32">
        <div className="grid lg:grid-cols-12 gap-12 lg:gap-8">
          <div className="lg:col-span-5">
            <div className="label text-ash">Bir malzeme seç</div>
            <h2 className="poster mt-5 text-[clamp(2.6rem,5.4vw,5rem)] text-fog">
              Nereye gider,<br /><span className="serif-i text-molten">nasıl döner?</span>
            </h2>

            <ul className="mt-10 border-t border-iron-rule">
              {CHOICES.map((c, i) => (
                <li key={c.material} className="border-b border-iron-rule">
                  <button
                    onClick={() => { setChoice(i); setStep(0) }}
                    aria-pressed={i === choice}
                    className={`group w-full flex items-baseline justify-between py-4 text-left transition-colors ${i === choice ? 'text-fog' : 'text-ash hover:text-fog'}`}
                  >
                    <span className="font-display font-bold uppercase text-[1.75rem] md:text-[2.1rem] tracking-tight">
                      {i === choice && <span className="inline-block w-3 h-3 bg-molten mr-3 -translate-y-1" />}
                      {c.label}
                    </span>
                    <span className="font-mono text-[11px]">{c.from}</span>
                  </button>
                </li>
              ))}
            </ul>
          </div>

          <div className="lg:col-span-7">
            {loop ? (
              <>
                <LoopDrawing loop={loop} step={step} onStep={setStep} />
                <AnimatePresence mode="wait">
                  {flow && mat && (
                    <motion.div key={flow.id} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.3 }}
                      className="mt-6 grid sm:grid-cols-[auto_1fr] gap-x-8 gap-y-3 border-t border-iron-rule pt-5">
                      <div className="font-mono text-[12px] text-ash">Adım {step + 1}/{loop.stages}</div>
                      <div>
                        <div className="text-fog text-lg">
                          <span className="font-medium">{orgById(flow.from).shortName}</span>, <span className="text-molten">{mat.name.toLocaleLowerCase('tr-TR')}</span> verir → <span className="font-medium">{orgById(flow.to).shortName}</span> kullanır.
                        </div>
                        <div className="mt-1 text-ash text-[15px]">Gereken: {flow.requirements.join(', ').toLocaleLowerCase('tr-TR')}.</div>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
                <div className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-3">
                  <button className="btn-line text-fog" onClick={() => setStep((step + 1) % loop.stages)}>Sonraki adım</button>
                  <Link to="/donguler" className="btn-line text-fog">Tüm şehir ağını gör</Link>
                  <span className="font-mono text-[11px] text-ash ml-auto">
                    Temsili senaryo · aylık ≈ {fmt1(loop.environmental.co2eTonsPerMonth)} t CO₂e varsayımı
                  </span>
                </div>
              </>
            ) : (
              <p className="text-ash">Bu malzeme için şehir grafında kapalı döngü bulunamadı.</p>
            )}
          </div>
        </div>
      </div>
    </section>
  )
}
