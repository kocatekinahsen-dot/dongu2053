/**
 * Loop Discovery Engine — Johnson (1975) temel döngü bulma algoritması
 * ------------------------------------------------------------------
 * Yönlü bir graftaki tüm temel (elementary) döngüleri bulur:
 *   1. Tarjan ile güçlü bağlı bileşenler (SCC) çıkarılır.
 *   2. Her SCC'nin en küçük düğümünden başlayan döngüler, "blocked" kümesi
 *      ile gereksiz tekrar ziyaretleri önleyerek DFS ile listelenir.
 *   3. maxLength sınırı: sınırı aşan yollar "bulundu" gibi işlenir; böylece
 *      bloklama mantığı hiçbir kısa döngüyü kaçırmaz (muhafazakâr budama).
 *
 * Saf TypeScript, UI'dan bağımsızdır; ileride Python/NetworkX tarafına
 * taşınabilir veya Web Worker'da çalıştırılabilir.
 */

export interface Edge {
  from: string
  to: string
}

export interface CycleSearchStats {
  nodes: number
  edges: number
  sccCount: number
  nonTrivialScc: number
  dfsCalls: number
  cycles: number
  prunedByLength: number
  ms: number
}

export interface CycleSearchResult {
  /** Her döngü düğüm id dizisi; başlangıç düğümü sonda tekrar edilmez */
  cycles: string[][]
  stats: CycleSearchStats
}

/** Tarjan SCC — verilen düğüm alt kümesi için */
export function stronglyConnectedComponents(nodes: number[], adj: number[][], allowed: (v: number) => boolean): number[][] {
  let index = 0
  const idx = new Map<number, number>()
  const low = new Map<number, number>()
  const onStack = new Set<number>()
  const stack: number[] = []
  const out: number[][] = []

  const strong = (v: number) => {
    idx.set(v, index)
    low.set(v, index)
    index++
    stack.push(v)
    onStack.add(v)
    for (const w of adj[v]) {
      if (!allowed(w)) continue
      if (!idx.has(w)) {
        strong(w)
        low.set(v, Math.min(low.get(v)!, low.get(w)!))
      } else if (onStack.has(w)) {
        low.set(v, Math.min(low.get(v)!, idx.get(w)!))
      }
    }
    if (low.get(v) === idx.get(v)) {
      const comp: number[] = []
      let w: number
      do {
        w = stack.pop()!
        onStack.delete(w)
        comp.push(w)
      } while (w !== v)
      out.push(comp)
    }
  }
  for (const v of nodes) if (allowed(v) && !idx.has(v)) strong(v)
  return out
}

export function findElementaryCycles(nodeIds: string[], edges: Edge[], opts: { maxLength?: number; maxCycles?: number; trace?: string[]; traceLimit?: number } = {}): CycleSearchResult {
  const t0 = typeof performance !== 'undefined' ? performance.now() : Date.now()
  const maxLength = opts.maxLength ?? Infinity
  const maxCycles = opts.maxCycles ?? 10_000
  const ids = [...nodeIds].sort()
  const indexOf = new Map(ids.map((id, i) => [id, i]))
  const n = ids.length
  const adjAll: number[][] = Array.from({ length: n }, () => [])
  for (const e of edges) {
    const a = indexOf.get(e.from)
    const b = indexOf.get(e.to)
    if (a === undefined || b === undefined) continue
    if (!adjAll[a].includes(b)) adjAll[a].push(b)
  }

  const cycles: number[][] = []
  const stats: CycleSearchStats = { nodes: n, edges: edges.length, sccCount: 0, nonTrivialScc: 0, dfsCalls: 0, cycles: 0, prunedByLength: 0, ms: 0 }

  const blocked = new Array<boolean>(n).fill(false)
  const B: Set<number>[] = Array.from({ length: n }, () => new Set())
  const path: number[] = []

  const unblock = (u: number) => {
    blocked[u] = false
    for (const w of B[u]) {
      B[u].delete(w)
      if (blocked[w]) unblock(w)
    }
  }

  let s = 0
  const all = ids.map((_, i) => i)
  while (s < n && cycles.length < maxCycles) {
    const sccs = stronglyConnectedComponents(all, adjAll, (v) => v >= s)
    stats.sccCount += sccs.length
    const candidates = sccs.filter((c) => c.length > 1 || adjAll[c[0]].includes(c[0]))
    if (candidates.length === 0) break
    // En küçük düğümü içeren bileşeni seç
    let best = candidates[0]
    let bestMin = Math.min(...best)
    for (const c of candidates) {
      const m = Math.min(...c)
      if (m < bestMin) {
        best = c
        bestMin = m
      }
    }
    stats.nonTrivialScc++
    s = bestMin
    const inComp = new Set(best)
    for (const v of best) {
      blocked[v] = false
      B[v].clear()
    }

    const circuit = (v: number): boolean => {
      stats.dfsCalls++
      if (opts.trace && opts.trace.length < (opts.traceLimit ?? 600)) opts.trace.push(ids[v])
      let found = false
      path.push(v)
      blocked[v] = true
      for (const w of adjAll[v]) {
        if (!inComp.has(w)) continue
        if (w === s) {
          cycles.push([...path])
          found = true
          if (cycles.length >= maxCycles) break
        } else if (!blocked[w]) {
          if (path.length >= maxLength) {
            stats.prunedByLength++
            found = true // muhafazakâr: blokla(ma)
          } else if (circuit(w)) {
            found = true
          }
        }
      }
      if (found) unblock(v)
      else for (const w of adjAll[v]) if (inComp.has(w)) B[w].add(v)
      path.pop()
      return found
    }
    circuit(s)
    s++
  }

  const result = cycles.filter((c) => c.length <= maxLength).map((c) => c.map((i) => ids[i]))
  stats.cycles = result.length
  stats.ms = (typeof performance !== 'undefined' ? performance.now() : Date.now()) - t0
  return { cycles: result, stats }
}

/** Döngüyü belirli bir düğümden başlayacak şekilde döndürür (görsel anlatım için) */
export function rotateCycle(cycle: string[], startId: string): string[] {
  const i = cycle.indexOf(startId)
  if (i <= 0) return cycle
  return [...cycle.slice(i), ...cycle.slice(0, i)]
}
