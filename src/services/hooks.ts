import { useEffect, useState } from 'react'
import type { Organization, ResourceFlow } from '../domain/types'
import type { LoopDiscoveryOutput } from '../engine/loops'
import { api } from './api'

/** Şehir grafını servis katmanından yükler (mock → anında, http → ağ). */
export function useCityGraph() {
  const [data, setData] = useState<{ orgs: Organization[]; flows: ResourceFlow[] } | null>(null)
  const [error, setError] = useState<string | null>(null)
  useEffect(() => {
    let live = true
    Promise.all([api.getOrganizations(), api.getFlows()])
      .then(([orgs, flows]) => live && setData({ orgs, flows }))
      .catch((e: Error) => live && setError(e.message))
    return () => {
      live = false
    }
  }, [])
  return { data, error }
}

export function useLoopDiscovery(maxLength = 6, auto = true) {
  const [out, setOut] = useState<LoopDiscoveryOutput | null>(null)
  const [running, setRunning] = useState(false)
  const run = async (len = maxLength) => {
    setRunning(true)
    try {
      const r = await api.discoverLoops({ maxLength: len })
      setOut(r)
      return r
    } finally {
      setRunning(false)
    }
  }
  useEffect(() => {
    if (auto) void run()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])
  return { out, running, run }
}
