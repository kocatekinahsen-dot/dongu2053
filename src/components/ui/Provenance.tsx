import { Beaker, Bot, Calculator, CircleHelp, FlaskConical, ShieldCheck, Sparkles, UserRound } from 'lucide-react'
import type { DataProvenance, ProvenanceKind } from '../../domain/types'

const META: Record<ProvenanceKind, { label: string; cls: string; Icon: typeof Beaker }> = {
  real: { label: 'GERÇEK VERİ', cls: 'text-mint border-mint/30 bg-mint/5', Icon: ShieldCheck },
  simulation: { label: 'SİMÜLASYON', cls: 'text-amber border-amber/30 bg-amber/5', Icon: FlaskConical },
  computed: { label: 'HESAPLANAN', cls: 'text-cyan border-cyan/30 bg-cyan/5', Icon: Calculator },
  demo: { label: 'DEMO ÖRNEĞİ', cls: 'text-lime border-lime/30 bg-lime/5', Icon: Sparkles },
  assumption: { label: 'VARSAYIM', cls: 'text-rust border-rust/30 bg-rust/5', Icon: Beaker },
  user: { label: 'KULLANICI BEYANI', cls: 'text-cyan border-cyan/30 bg-cyan/5', Icon: UserRound },
  ai: { label: 'AI ÇIKARIMI', cls: 'text-amber border-amber/30 bg-amber/5', Icon: Bot },
  unknown: { label: 'BİLİNMİYOR', cls: 'text-muted border-muted/30 bg-muted/5', Icon: CircleHelp },
}

const tip = (p: DataProvenance) =>
  [p.source, p.note, p.effectiveStatus && p.effectiveStatus !== p.status ? `Etkin güven: ${p.effectiveStatus}` : null]
    .filter(Boolean)
    .join(' — ')

/** Her sayının yanında verinin türünü gösteren rozet. */
export function ProvenanceBadge({ kind, p, className = '' }: { kind?: ProvenanceKind; p?: DataProvenance; className?: string }) {
  const k = kind ?? p?.kind ?? 'simulation'
  const m = META[k]
  return (
    <span className={`chip ${m.cls} ${className}`} title={p ? tip(p) : undefined}>
      <m.Icon size={11} strokeWidth={2.2} />
      {m.label}
    </span>
  )
}
