import { useEffect, useState } from 'react'
import type { Organization, ResourceFlow } from '../domain/types'
import type { LoopDiscoveryOutput } from '../engine/loops'
import { ensureCityData, useCityData } from '../store/useCityData'
import { api } from './api'

/** Şehir grafını depodan okur (mock → anında, http → ağ; hata → açıkça bildirilen demo). */
export function useCityGraph() {
  const { data: city, status, error } = useCityData()
  useEffect(() => {
    void ensureCityData()
  }, [])
  const data: { orgs: Organization[]; flows: ResourceFlow[] } | null =
    status === 'loading' ? null : { orgs: city.organizations, flows: city.flows }
  return { data, error, status }
}

export function useLoopDiscovery(maxLength = 6, auto = true) {
  const [out, setOut] = useState<LoopDiscoveryOutput | null>(null)
  const [running, setRunning] = useState(false)
  const city = useCityData((s) => s.data)
  const status = useCityData((s) => s.status)
  const run = async (len = maxLength) => {
    setRunning(true)
    try {
      await ensureCityData()
      const r = await api.discoverLoops({ maxLength: len })
      setOut(r)
      return r
    } finally {
      setRunning(false)
    }
  }
  useEffect(() => {
    if (auto && status !== 'loading') void run()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [city, status])
  return { out, running, run }
}
