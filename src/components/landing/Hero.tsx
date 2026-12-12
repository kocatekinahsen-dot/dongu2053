import { lazy, Suspense, useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { motion, useMotionValueEvent, useScroll, useTransform } from 'framer-motion'
import { ArrowRight } from 'lucide-react'
import ConveyorFallback from '../three/ConveyorFallback'
import { FORM_LABEL, TRANSITION_TEXT, type TransformEvent } from '../three/conveyorStory'
import { useInView, usePrefersReducedMotion, useRichVisuals } from '../../lib/hooks'

const Conveyor = lazy(() => import('../three/Conveyor'))

const FALLBACK_EVENTS: TransformEvent[] = [
  { serial: 141, from: 'telve', to: 'mantar' },
  { serial: 142, from: 'hurda', to: 'kutuk' },
  { serial: 143, from: 'mantar', to: 'toprak' },
  { serial: 144, from: 'kumas', to: 'iplik' },
  { serial: 145, from: 'toprak', to: 'filiz' },
  { serial: 146, from: 'filiz', to: 'fincan' },
]

/** Dönüşüm etiketi — konveyördeki son değişimi bir numune fişi gibi yazar */
function Ticket({ e }: { e: TransformEvent | null }) {
  if (!e) return <div className="h-[86px]" />
  const t = TRANSITION_TEXT[`${e.from}>${e.to}`]
  return (
    <motion.div key={e.serial} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5 }} className="w-[300px] border-t-2 border-ink pt-3">
      <div className="flex justify-between font-mono text-[11px] text-stone">
        <span>NO. {String(e.serial).padStart(4, '0')}</span>
        <span>{t?.who}</span>
      </div>
      <div className="mt-2 text-[15px] leading-snug">
        <span className="text-ink-2 line-through decoration-1">{FORM_LABEL[e.from]}</span>
        <span className="mx-2 text-vermilion">→</span>
        <span className="font-medium">{FORM_LABEL[e.to]}</span>
      </div>
      <div className="mt-1 text-[13px] text-ink-2">{t?.text}</div>
    </motion.div>
  )
}

export function Hero() {
  const wrap = useRef<HTMLDivElement>(null)
  const progress = useRef(0)
  const rich = useRichVisuals()
  const reduced = usePrefersReducedMotion()
  const { ref: viewRef, inView } = useInView<HTMLDivElement>()
  const [event, setEvent] = useState<TransformEvent | null>(null)
  const { scrollYProgress } = useScroll({ target: wrap, offset: ['start start', 'end end'] })
  useMotionValueEvent(scrollYProgress, 'change', (v) => {
    progress.current = Math.min(1, Math.max(0, v / 0.85))
  })
  const headOpacity = useTransform(scrollYProgress, [0, 0.4], [1, 0])
  const headY = useTransform(scrollYProgress, [0, 0.4], [0, -60])
  const secondOpacity = useTransform(scrollYProgress, [0.5, 0.75], [0, 1])
  const secondY = useTransform(scrollYProgress, [0.5, 0.75], [30, 0])
  // Açılışta sol sütunu (başlık) sahneden ayır; kaydırdıkça maske kalkar
  const mask = useTransform(scrollYProgress, [0, 0.45], [0.06, 1], { clamp: true })
  const maskImage = useTransform(mask, (a) => `linear-gradient(90deg, rgba(0,0,0,${a}) 0%, rgba(0,0,0,${a}) 34%, #000 58%)`)

  // Hafif modda fişleri sırayla göster
  useEffect(() => {
    if (rich) return
    let i = 0
    setEvent(FALLBACK_EVENTS[0])
    if (reduced) return
    const t = setInterval(() => setEvent(FALLBACK_EVENTS[++i % FALLBACK_EVENTS.length]), 4200)
    return () => clearInterval(t)
  }, [rich, reduced])

  return (
    <section ref={wrap} className={rich ? 'relative h-[220vh]' : 'relative'}>
      <div ref={viewRef} className={rich ? 'sticky top-0 h-screen overflow-hidden' : 'relative overflow-hidden'}>
        {rich && (
          <motion.div className="absolute inset-0 top-16" style={{ maskImage, WebkitMaskImage: maskImage }}>
            <Suspense fallback={null}>
              <Conveyor progress={progress} active={inView} onTransform={setEvent} />
            </Suspense>
          </motion.div>
        )}

        <div className={`relative z-10 mx-auto max-w-[1480px] px-5 md:px-10 ${rich ? 'h-full' : ''} pointer-events-none`}>
          <motion.div style={rich ? { opacity: headOpacity, y: headY } : undefined} className="pt-28 md:pt-32">
            <div className="label">Karabük · pilot şehir · 2053</div>
            <h1 className="poster mt-5 text-[clamp(3.6rem,11.5vw,12.5rem)]">
              Karabük’te<br />
              hiçbir şey<br />
              <span className="serif-i text-vermilion text-[1.08em] leading-[0.8]">çöp değil.</span>
            </h1>
            <div className="mt-8 md:mt-10 flex flex-col md:flex-row md:items-end gap-6 md:gap-14">
              <p className="max-w-[23rem] text-[17px] leading-relaxed text-ink-2">
                Birinin atığını, diğerinin fırsatına dönüştüren yapay zekâ destekli şehir ekosistemi.
              </p>
              <div className="flex items-center gap-7 pointer-events-auto">
                <Link to="/kaynak" className="btn-solid group">
                  Kaynağını Değerlendir <ArrowRight size={18} className="transition-transform group-hover:translate-x-1" />
                </Link>
                <Link to="/donguler" className="btn-line">Döngüleri Keşfet</Link>
              </div>
            </div>
          </motion.div>

          {rich && (
            <motion.p style={{ opacity: secondOpacity, y: secondY }} className="absolute left-5 md:left-10 bottom-10 max-w-[38rem] poster text-[clamp(2.2rem,4.6vw,4.6rem)]">
              Her kapıda bir atık, <span className="serif-i text-vermilion">başka birinin</span> hammaddesi olur.
            </motion.p>
          )}
        </div>

        {!rich && (
          <div className="relative -mt-2 md:-mt-10 px-2 md:px-10 max-w-[1480px] mx-auto">
            <ConveyorFallback />
          </div>
        )}

        {/* Numune fişi */}
        <div className={`z-10 pointer-events-none ${rich ? 'absolute right-5 md:right-10 bottom-10 hidden md:block' : 'relative mx-auto max-w-[1480px] px-5 md:px-10 pt-6 pb-12 flex md:justify-end'}`}>
          <Ticket e={event} />
        </div>
        {rich && (
          <div className="absolute z-10 right-5 md:right-10 top-24 hidden md:block font-mono text-[11px] text-stone text-right leading-relaxed pointer-events-none">
            Kırmızı kapılar: yapay zekâ<br />Malzemelerin üzerine gelin
          </div>
        )}
      </div>
    </section>
  )
}
