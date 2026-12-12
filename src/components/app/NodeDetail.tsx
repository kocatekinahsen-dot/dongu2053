import { ArrowDownLeft, ArrowUpRight, Infinity as InfinityIcon, X } from 'lucide-react'
import type { Organization, ResourceFlow } from '../../domain/types'
import { CATEGORY_META, SECTOR_META, VERIFICATION_META } from '../../domain/categories'
import { materialById, orgById } from '../../data/cityGraph'
import { fmt1 } from '../../engine/impact'
import type { RankedLoop } from '../../engine/loops'
import { SECTOR_ICON } from './sectorIcons'
import { ProvenanceBadge } from '../ui/Provenance'

function FlowRow({ f, dir }: { f: ResourceFlow; dir: 'in' | 'out' }) {
  const m = materialById(f.materialId)
  const other = orgById(dir === 'out' ? f.to : f.from)
  const meta = CATEGORY_META[m.category]
  const v = VERIFICATION_META[f.verification]
  return (
    <li className="flex items-start gap-3 py-2.5 border-b border-line/60 last:border-0">
      <span className="mt-1.5 w-2 h-2 rounded-full shrink-0" style={{ background: meta.color }} />
      <div className="min-w-0 flex-1">
        <div className="text-sm text-soft">{m.name}</div>
        <div className="text-xs text-muted">{dir === 'out' ? '→ ' : '← '}{other.shortName} · {fmt1(f.monthlyQuantity)} {m.unit}/ay</div>
      </div>
      <span className={`text-[10px] font-mono ${v.tone} text-right leading-tight max-w-[90px]`}>{v.label}</span>
    </li>
  )
}

export function NodeDetail({ org, flows, loops, onClose, onPickLoop }: { org: Organization; flows: ResourceFlow[]; loops: RankedLoop[]; onClose: () => void; onPickLoop: (l: RankedLoop) => void }) {
  const Icon = SECTOR_ICON[org.sector]
  const out = flows.filter((f) => f.from === org.id)
  const inc = flows.filter((f) => f.to === org.id)
  const myLoops = loops.filter((l) => l.nodeIds.includes(org.id)).slice(0, 4)
  return (
    <div className="flex flex-col h-full">
      <div className="flex items-start gap-3">
        <span className="w-11 h-11 rounded-2xl bg-lime text-obsidian grid place-items-center shrink-0"><Icon size={20} /></span>
        <div className="min-w-0 flex-1">
          <div className="eyebrow">{SECTOR_META[org.sector].label}{org.representsCount ? ` · ${org.representsCount} aktör` : ''}</div>
          <div className="font-display text-xl font-semibold leading-tight">{org.name}</div>
        </div>
        <button onClick={onClose} className="text-muted hover:text-soft" aria-label="Kapat"><X size={18} /></button>
      </div>
      <p className="mt-3 text-sm text-muted">{org.description}</p>
      <div className="mt-2"><ProvenanceBadge p={org.provenance} /></div>

      <div className="mt-5">
        <div className="eyebrow flex items-center gap-1.5 text-lime"><ArrowUpRight size={13} /> Sağladığı kaynaklar ({out.length})</div>
        <ul className="mt-1">{out.map((f) => <FlowRow key={f.id} f={f} dir="out" />)}</ul>
        {!out.length && <p className="text-xs text-muted mt-2">Kayıtlı çıkış akışı yok.</p>}
      </div>
      <div className="mt-4">
        <div className="eyebrow flex items-center gap-1.5 text-cyan"><ArrowDownLeft size={13} /> İhtiyaç / girdiler ({inc.length})</div>
        <ul className="mt-1">{inc.map((f) => <FlowRow key={f.id} f={f} dir="in" />)}</ul>
      </div>
      {myLoops.length > 0 && (
        <div className="mt-4">
          <div className="eyebrow flex items-center gap-1.5"><InfinityIcon size={13} /> Dahil olduğu döngüler</div>
          <ul className="mt-2 space-y-1.5">
            {myLoops.map((l) => (
              <li key={l.id}>
                <button onClick={() => onPickLoop(l)} className="w-full text-left text-xs rounded-lg border border-line px-3 py-2 hover:border-lime/40 transition-colors">
                  <span className="text-soft">{l.nodeIds.map((id) => orgById(id).shortName).join(' → ')}</span>
                  <span className="text-muted"> · {l.stages} aşama</span>
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  )
}
