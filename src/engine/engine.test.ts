import { describe, expect, it } from 'vitest'
import { findElementaryCycles, rotateCycle, stronglyConnectedComponents } from './cycles'
import { discoverLoops } from './loops'
import { computeCityKpis } from './kpis'
import { FLOWS, MATERIALS, ORGANIZATIONS } from '../data/cityGraph'

const canon = (c: string[]) => {
  const min = [...c].sort()[0]
  return rotateCycle(c, min).join('>')
}

describe('Johnson döngü bulma', () => {
  it('bilinen küçük grafın tüm temel döngülerini bulur', () => {
    // a→b→c→a, a→c→a? (c→a var), b→a  => döngüler: abc, ab, ac? (a→c yok)
    const edges = [
      { from: 'a', to: 'b' },
      { from: 'b', to: 'c' },
      { from: 'c', to: 'a' },
      { from: 'b', to: 'a' },
      { from: 'c', to: 'd' },
    ]
    const { cycles } = findElementaryCycles(['a', 'b', 'c', 'd'], edges)
    expect(cycles.map(canon).sort()).toEqual(['a>b', 'a>b>c'])
  })

  it('tam yönlü K4 grafında 20 temel döngü bulur', () => {
    const ns = ['a', 'b', 'c', 'd']
    const edges = ns.flatMap((x) => ns.filter((y) => y !== x).map((y) => ({ from: x, to: y })))
    const { cycles } = findElementaryCycles(ns, edges)
    // K4: C(4,2)*1 + C(4,3)*2 + C(4,4)*6 = 6 + 8 + 6 = 20
    expect(cycles.length).toBe(20)
    expect(new Set(cycles.map(canon)).size).toBe(20)
  })

  it('maxLength sınırına uyar ve kısa döngüleri kaçırmaz', () => {
    const ns = ['a', 'b', 'c', 'd']
    const edges = ns.flatMap((x) => ns.filter((y) => y !== x).map((y) => ({ from: x, to: y })))
    const { cycles } = findElementaryCycles(ns, edges, { maxLength: 2 })
    expect(cycles.length).toBe(6)
    expect(cycles.every((c) => c.length <= 2)).toBe(true)
  })

  it('döngüsüz grafta döngü bulmaz', () => {
    const { cycles } = findElementaryCycles(['a', 'b', 'c'], [{ from: 'a', to: 'b' }, { from: 'b', to: 'c' }])
    expect(cycles).toEqual([])
  })

  it('Tarjan SCC bileşenlerini ayırır', () => {
    const adj = [[1], [0], [3], []]
    const sccs = stronglyConnectedComponents([0, 1, 2, 3], adj, () => true)
    expect(sccs.map((c) => c.sort().join(',')).sort()).toEqual(['0,1', '2', '3'])
  })
})

describe('Şehir grafı ve Loop Discovery', () => {
  it('tüm akışlar var olan düğüm ve malzemelere bağlanır', () => {
    const ids = new Set(ORGANIZATIONS.map((o) => o.id))
    const mids = new Set(MATERIALS.map((m) => m.id))
    for (const f of FLOWS) {
      expect(ids.has(f.from)).toBe(true)
      expect(ids.has(f.to)).toBe(true)
      expect(mids.has(f.materialId)).toBe(true)
    }
  })

  it('kahve telvesi döngüsünü keşfeder', () => {
    const { loops } = discoverLoops()
    const coffee = loops.find((l) => l.nodeIds.join('>') === 'cafes>mushroom>compost>farmers')
    expect(coffee).toBeDefined()
    expect(coffee!.stages).toBe(4)
    expect(coffee!.physicallyValidated).toBe(false)
    expect(coffee!.confidence).toBeGreaterThan(0.9)
  })

  it('her döngü kapalıdır ve kenarları gerçek akışlardır', () => {
    const { loops } = discoverLoops()
    expect(loops.length).toBeGreaterThan(5)
    for (const l of loops) {
      l.flowIds.forEach((fid, i) => {
        const f = FLOWS.find((x) => x.id === fid)!
        expect(f.from).toBe(l.nodeIds[i])
        expect(f.to).toBe(l.nodeIds[(i + 1) % l.nodeIds.length])
      })
    }
    // skor sıralı
    for (let i = 1; i < loops.length; i++) expect(loops[i - 1].score).toBeGreaterThanOrEqual(loops[i].score)
  })

  it('KPI değerleri simülasyon grafından hesaplanır', () => {
    const k = computeCityKpis(10)
    expect(k.tons).toBeGreaterThan(0)
    expect(k.byCategory.reduce((s, c) => s + c.tons, 0)).toBeCloseTo(k.tons, 6)
  })
})
