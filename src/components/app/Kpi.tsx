import type { LucideIcon } from 'lucide-react'
import type { ProvenanceKind } from '../../domain/types'
import { useCountUp } from '../../lib/hooks'
import { ProvenanceBadge } from '../ui/Provenance'

export function KpiTile({ label, value, format, unit, Icon, kind, hint, accent = '#FF5A2A' }: {
  label: string
  value: number
  format: (n: number) => string
  unit?: string
  Icon: LucideIcon
  kind: ProvenanceKind
  hint?: string
  accent?: string
}) {
  const { value: v, ref } = useCountUp(value)
  return (
    <div className="panel p-4 md:p-5 relative overflow-hidden group" title={hint}>
      <div className="absolute -right-6 -top-6 w-24 h-24 rounded-full opacity-[0.07] group-hover:opacity-[0.14] transition-opacity" style={{ background: accent }} />
      <div className="flex items-center justify-between gap-2">
        <Icon size={17} style={{ color: accent }} />
        <ProvenanceBadge kind={kind} />
      </div>
      <div className="mt-4 font-display text-[clamp(1.35rem,1.9vw,1.95rem)] font-semibold leading-none tabular-nums whitespace-nowrap">
        <span ref={ref}>{format(v)}</span>
        {unit && <span className="text-xs text-muted font-sans font-normal ml-1">{unit}</span>}
      </div>
      <div className="mt-2 text-[13px] text-muted leading-snug">{label}</div>
    </div>
  )
}
