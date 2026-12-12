import { useEffect, useRef, useState } from 'react'
import { useAppStore } from '../store/useAppStore'

export function usePrefersReducedMotion() {
  const [reduced, setReduced] = useState(() => typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches)
  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)')
    const on = () => setReduced(mq.matches)
    mq.addEventListener('change', on)
    return () => mq.removeEventListener('change', on)
  }, [])
  return reduced
}

function hasWebGL() {
  try {
    const c = document.createElement('canvas')
    return !!(c.getContext('webgl2') || c.getContext('webgl'))
  } catch {
    return false
  }
}

/**
 * 3D sahnenin çalıştırılıp çalıştırılmayacağına karar verir.
 * auto: WebGL yoksa, hareket azaltma açıksa, küçük ekran veya düşük çekirdek sayısında hafif SVG moduna düşer.
 */
export function useRichVisuals() {
  const pref = useAppStore((s) => s.motion)
  const reduced = usePrefersReducedMotion()
  const [capable] = useState(() => {
    if (typeof window === 'undefined') return false
    const cores = navigator.hardwareConcurrency ?? 4
    const small = window.innerWidth < 760
    return hasWebGL() && cores >= 4 && !small
  })
  if (pref === 'lite') return false
  if (pref === 'full') return hasWebGLCached()
  return capable && !reduced
}
let _gl: boolean | null = null
function hasWebGLCached() {
  if (_gl === null) _gl = hasWebGL()
  return _gl
}

/** Görünür olduğunda sayıyı yumuşakça sayar. */
export function useCountUp(target: number, duration = 1400) {
  const [v, setV] = useState(0)
  const ref = useRef<HTMLSpanElement | null>(null)
  const reduced = usePrefersReducedMotion()
  useEffect(() => {
    if (reduced) {
      setV(target)
      return
    }
    const el = ref.current
    let raf = 0
    let started = false
    const run = () => {
      const t0 = performance.now()
      const tick = (t: number) => {
        const k = Math.min(1, (t - t0) / duration)
        setV(target * (1 - Math.pow(1 - k, 4)))
        if (k < 1) raf = requestAnimationFrame(tick)
      }
      raf = requestAnimationFrame(tick)
    }
    if (!el) {
      run()
      return () => cancelAnimationFrame(raf)
    }
    const io = new IntersectionObserver(([e]) => {
      if (e.isIntersecting && !started) {
        started = true
        run()
      }
    })
    io.observe(el)
    return () => {
      io.disconnect()
      cancelAnimationFrame(raf)
    }
  }, [target, duration, reduced])
  return { value: v, ref }
}

export function useInView<T extends Element>(opts: IntersectionObserverInit = { threshold: 0.05 }) {
  const ref = useRef<T | null>(null)
  const [inView, setInView] = useState(true)
  useEffect(() => {
    const el = ref.current
    if (!el) return
    const io = new IntersectionObserver(([e]) => setInView(e.isIntersecting), opts)
    io.observe(el)
    return () => io.disconnect()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])
  return { ref, inView }
}
