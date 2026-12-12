import { useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { useMotionValueEvent, useScroll } from 'framer-motion'
import { ArrowRight } from 'lucide-react'
import { usePrefersReducedMotion } from '../../lib/hooks'

/** Ana sayfa · 4. bölüm — kaydırdıkça doğrusal ekonomi çizgisi kapanıp bir halkaya dönüşür. */

const N = 72
const W = 1000
const H = 420
const CX = W / 2
const CY = H / 2
const RAD = 160
const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2)

function point(k: number, t: number) {
  const u = k / (N - 1)
  const lx = 70 + u * (W - 140)
  const ly = CY
  const a = Math.PI + u * Math.PI * 2
  const cx = CX + Math.cos(a) * RAD
  const cy = CY + Math.sin(a) * RAD
  return { x: lx + (cx - lx) * t, y: ly + (cy - ly) * t }
}
const pathAt = (t: number) => Array.from({ length: N }, (_, k) => point(k, t)).map((p, i) => `${i ? 'L' : 'M'}${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join('')

const LINE = [
  { k: 0, label: 'Üret' },
  { k: 36, label: 'Tüket' },
  { k: N - 1, label: 'At' },
]
const RING = [
  { a: Math.PI, label: 'Üret', anchor: 'end' as const, dx: -22, dy: 0 },
  { a: -Math.PI / 2, label: 'Kullan', anchor: 'middle' as const, dx: 0, dy: -26 },
  { a: 0, label: 'Dönüştür', anchor: 'start' as const, dx: 22, dy: 0 },
  { a: Math.PI / 2, label: 'Yeniden kullan', anchor: 'middle' as const, dx: 0, dy: 38 },
]

export function Vision2053() {
  const ref = useRef<HTMLDivElement>(null)
  const reduced = usePrefersReducedMotion()
  const [t, setT] = useState(reduced ? 1 : 0)
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start 0.75', 'end 0.6'] })
  useMotionValueEvent(scrollYProgress, 'change', (v) => {
    if (!reduced) setT(ease(Math.min(1, Math.max(0, (v - 0.1) / 0.7))))
  })
  const lineOp = Math.max(0, 1 - t * 3)
  const ringOp = Math.max(0, (t - 0.75) * 4)
  const end = point(N - 1, t)

  return (
    <section className="relative bg-paper border-t border-ink/80">
      <div ref={ref} className="mx-auto max-w-[1480px] px-5 md:px-10 pt-24 md:pt-32 pb-24">
        <div className="label">2053</div>
        <h2 className="poster mt-5 text-[clamp(2.8rem,7.5vw,7.4rem)]">
          Gelecek doğrusal değil.<br /><span className="serif-i text-vermilion">Döngüsel.</span>
        </h2>

        <div className="mt-10 md:mt-16">
          <svg viewBox={`0 0 ${W} ${H}`} className="w-full" role="img" aria-label="Doğrusal ekonomiden döngüsel ekonomiye geçiş">
            <path d={pathAt(t)} fill="none" stroke="var(--color-ink)" strokeWidth={3} />
            {/* doğrusal etiketler */}
            <g opacity={lineOp}>
              {LINE.map(({ k, label }) => {
                const p = point(k, t)
                return (
                  <g key={label}>
                    <rect x={p.x - 7} y={p.y - 7} width={14} height={14} fill="var(--color-paper)" stroke="var(--color-ink)" strokeWidth={2} />
                    <text x={p.x} y={p.y + 44} textAnchor="middle" className="font-display uppercase" fontWeight={700} fontSize={30} fill="var(--color-ink)">{label}</text>
                  </g>
                )
              })}
              <text x={end.x} y={end.y - 30} textAnchor="middle" className="font-mono" fontSize={13} fill="var(--color-stone)">çöp</text>
            </g>
            {/* döngü etiketleri */}
            <g opacity={ringOp}>
              {RING.map(({ a, label, anchor, dx, dy }) => {
                const x = CX + Math.cos(a) * RAD
                const y = CY + Math.sin(a) * RAD
                return (
                  <g key={label}>
                    <rect x={x - 8} y={y - 8} width={16} height={16} fill={label === 'Dönüştür' ? 'var(--color-vermilion)' : 'var(--color-paper)'} stroke={label === 'Dönüştür' ? 'var(--color-vermilion)' : 'var(--color-ink)'} strokeWidth={2} />
                    <text x={x + dx} y={y + dy} textAnchor={anchor} dominantBaseline="middle" className="font-display uppercase" fontWeight={700} fontSize={28} fill="var(--color-ink)">{label}</text>
                  </g>
                )
              })}
            </g>
            {/* uç nokta */}
            <rect x={end.x - 6} y={end.y - 6} width={12} height={12} fill="var(--color-vermilion)" opacity={1 - ringOp} />
          </svg>
        </div>

        <div className="mt-12 md:mt-16 grid md:grid-cols-12 gap-8 items-end border-t border-ink pt-8">
          <p className="md:col-span-6 text-[19px] leading-relaxed text-ink-2">
            Türkiye’nin ilk entegre demir-çelik fabrikasının temeli 1937’de Karabük’te atıldı. 2053’te aynı şehir, malzemenin çöpe değil bir sonraki kullanıcıya gittiği döngüsel bir sanayi kenti olabilir — her ev, her atölye bir halka.
          </p>
          <div className="md:col-span-5 md:col-start-8 flex flex-wrap items-center gap-7 md:justify-end">
            <Link to="/kaynak" className="btn-solid group">
              Kaynağını Değerlendir <ArrowRight size={18} className="transition-transform group-hover:translate-x-1" />
            </Link>
            <Link to="/donguler" className="btn-line">Döngüleri Keşfet</Link>
          </div>
        </div>
      </div>
    </section>
  )
}
