import { afterAll, describe, expect, it } from 'vitest'
import fixture from './__fixtures__/pilot-city-graph.json'
import { mapCityGraph } from '../services/api'
import { demoCityData, materialById, registerCityData } from '../data/cityGraph'
import { discoverLoops } from './loops'
import { computeCityKpis } from './kpis'

/**
 * Frontend ↔ backend sözleşmesi: backend'in ürettiği şehir grafı (python -m app.cli export-fixture)
 * mevcut TypeScript döngü motoruyla DEĞİŞTİRİLMEDEN çalışmalı.
 */
const city = mapCityGraph(fixture as unknown as Parameters<typeof mapCityGraph>[0])

describe('backend şehir grafı + TS döngü motoru', () => {
  afterAll(() => registerCityData(demoCityData()))

  it('API yanıtını frontend modeline eşler ve kökeni korur', () => {
    expect(city.organizations.length).toBeGreaterThanOrEqual(20)
    expect(city.flows.length).toBeGreaterThan(20)
    for (const o of city.organizations) expect(o.provenance.kind).toBe('simulation')
    for (const f of city.flows) {
      expect(f.provenance.status).toBe('CALCULATED')
      expect(f.provenance.effectiveStatus).toBe('SIMULATED')
      expect(f.verification).not.toBe('verified')
    }
  })

  it('kayıt defteri backend kimliklerini çözer (demo kimliği takma adla eşlenir)', () => {
    registerCityData(city)
    expect(materialById('gbf_slag').name).toBeTruthy()
    expect(materialById('slagsample').id).toBe('gbf_slag')
  })

  it('beklenen pilot döngülerini bulur', () => {
    registerCityData(city)
    const { loops, stats } = discoverLoops({ maxLength: 6 })
    expect(stats.nodes).toBe(city.organizations.length)
    const keys = loops.map((l) => [...l.nodeIds].sort().join(','))
    const has = (...ids: string[]) => keys.includes([...ids].sort().join(','))
    expect(has('cafes', 'mushroom', 'compost', 'farmers')).toBe(true) // kahve
    expect(has('metalworks', 'recycling', 'steel')).toBe(true) // metal
    expect(has('hotels', 'textile', 'entrepreneurs')).toBe(true) // tekstil
    expect(has('citizens', 'schools', 'recycling', 'repair')).toBe(true) // elektronik
    expect(loops.every((l) => l.physicallyValidated === false)).toBe(true)
  })

  it('uygun olmayan eşleşmeler grafa girmez', () => {
    expect(city.flows.some((f) => f.materialId === 'treated_wood_waste')).toBe(false)
    expect(city.flows.some((f) => f.from !== 'compost' && f.to === 'farmers' && f.materialId === 'foodwaste')).toBe(false)
  })

  it('KPI hesabı backend verisiyle çalışır (m3 tonaja katılmaz)', () => {
    const k = computeCityKpis(1, city)
    expect(Number.isFinite(k.tons) && k.tons > 0).toBe(true)
    expect(Number.isFinite(k.value)).toBe(true)
  })
})
