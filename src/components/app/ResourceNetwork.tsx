import { memo, useMemo } from 'react'
import type { Organization, ResourceCategory, ResourceFlow } from '../../domain/types'
import { CATEGORY_META } from '../../domain/categories'
import { materialById } from '../../data/cityGraph'
import { SECTOR_ICON } from './sectorIcons'
import { usePrefersReducedMotion } from '../../lib/hooks'

const W = 1000
const H = 640
const PAD = 70

export interface NetworkProps {
  orgs: Organization[]
  flows: ResourceFlow[]
  activeCategories?: ResourceCategory[]
  selectedId?: string | null
  onSelect?: (id: string | null) => void
  /** Vurgulanan döngü: düğüm ve kenar id'leri */
  highlightNodes?: Set<string> | null
  highlightFlows?: Set<string> | null
  /** Sıralı oluşum animasyonu için: bu sıradaki ilk N kenar görünür */
  revealOrder?: string[]
  revealStep?: number
  completed?: boolean
  showLabels?: boolean
  particles?: boolean
}

export const nodeXY = (o: Organization) => ({ x: PAD + o.layout.x * (W - PAD * 2), y: PAD * 0.8 + o.layout.y * (H - PAD * 1.8) })

export function edgePath(a: { x: number; y: number }, b: { x: number; y: number }, bend = 0.16) {
  const dx = b.x - a.x
  const dy = b.y - a.y
  const len = Math.hypot(dx, dy) || 1
  // Uçları düğüm yarıçapı kadar kısalt
  const r = 30
  const ax = a.x + (dx / len) * r
  const ay = a.y + (dy / len) * r
  const bx = b.x - (dx / len) * (r + 6)
  const by = b.y - (dy / len) * (r + 6)
  const cx = (a.x + b.x) / 2 - dy * bend
  const cy = (a.y + b.y) / 2 + dx * bend
  return { d: `M${ax.toFixed(1)},${ay.toFixed(1)} Q${cx.toFixed(1)},${cy.toFixed(1)} ${bx.toFixed(1)},${by.toFixed(1)}`, mid: { x: (ax + 2 * cx + bx) / 4, y: (ay + 2 * cy + by) / 4 } }
}

function ResourceNetworkImpl({
  orgs, flows, activeCategories, selectedId, onSelect, highlightNodes, highlightFlows, revealOrder, revealStep = Infinity, completed, showLabels = true, particles = true,
}: NetworkProps) {
  const reduced = usePrefersReducedMotion()
  const pos = useMemo(() => Object.fromEntries(orgs.map((o) => [o.id, nodeXY(o)])), [orgs])
  const active = new Set(activeCategories ?? Object.keys(CATEGORY_META))
  const revealed = revealOrder ? new Set(revealOrder.slice(0, revealStep)) : null
  const hl = !!highlightFlows

  const selectedFlows = selectedId ? new Set(flows.filter((f) => f.from === selectedId || f.to === selectedId).map((f) => f.id)) : null
  const neighbors = selectedId ? new Set(flows.filter((f) => f.from === selectedId || f.to === selectedId).flatMap((f) => [f.from, f.to])) : null

  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-full select-none" role="group" aria-label="Şehir kaynak ağı">
      <defs>
        {Object.entries(CATEGORY_META).map(([k, m]) => (
          <marker key={k} id={`arr-${k}`} viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5" markerHeight="5" orient="auto">
            <path d="M0 0 L10 5 L0 10 z" fill={m.glow} />
          </marker>
        ))}
        <filter id="nglow" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="6" /></filter>
      </defs>
      <rect width={W} height={H} fill="transparent" onClick={() => onSelect?.(null)} />

      {/* Kenarlar */}
      {flows.map((f) => {
        const cat = materialById(f.materialId).category
        const meta = CATEGORY_META[cat]
        const a = pos[f.from]
        const b = pos[f.to]
        if (!a || !b) return null
        const { d } = edgePath(a, b)
        const filteredOut = !active.has(cat)
        const isHl = hl ? highlightFlows!.has(f.id) : selectedFlows ? selectedFlows.has(f.id) : true
        const hidden = revealed && highlightFlows?.has(f.id) && !revealed.has(f.id)
        const opacity = filteredOut ? 0.04 : hidden ? 0.06 : isHl ? 1 : 0.12
        const strong = (hl && isHl && !hidden) || (!!selectedFlows && isHl)
        return (
          <g key={f.id} style={{ opacity, transition: 'opacity .5s' }}>
            {strong && <path d={d} fill="none" stroke={meta.glow} strokeWidth="8" opacity=".25" filter="url(#nglow)" />}
            <path id={`e-${f.id}`} d={d} fill="none" stroke={strong ? meta.glow : meta.color} strokeWidth={strong ? 2.6 : 1.5} strokeDasharray={meta.dash || undefined} markerEnd={`url(#arr-${cat})`} />
            {particles && !reduced && !filteredOut && !hidden && (isHl || !hl) && (
              <circle r={strong ? 4.5 : 3} fill={meta.glow}>
                <animateMotion dur={`${strong ? 2.2 : 3.6 + (f.id.length % 3)}s`} repeatCount="indefinite" begin={`${(parseInt(f.id.slice(1)) % 7) * 0.4}s`}>
                  <mpath href={`#e-${f.id}`} />
                </animateMotion>
              </circle>
            )}
          </g>
        )
      })}

      {/* Döngü tamamlanma halkası */}
      {completed && highlightNodes && (
        <g pointerEvents="none">
          {[...highlightNodes].map((id) => (
            <circle key={id} cx={pos[id].x} cy={pos[id].y} r="34" fill="none" stroke="#FF5A2A" strokeWidth="2" className={reduced ? '' : 'animate-pulse-ring'} style={{ transformBox: 'fill-box', transformOrigin: 'center' }} />
          ))}
        </g>
      )}

      {/* Düğümler */}
      {orgs.map((o) => {
        const p = pos[o.id]
        const Icon = SECTOR_ICON[o.sector]
        const isSel = selectedId === o.id
        const inHl = highlightNodes ? highlightNodes.has(o.id) : neighbors ? neighbors.has(o.id) : true
        const r = 26 + Math.min(10, Math.log10((o.representsCount ?? 1) + 1) * 3)
        return (
          <g
            key={o.id}
            transform={`translate(${p.x} ${p.y})`}
            className="cursor-pointer"
            style={{ opacity: inHl ? 1 : 0.28, transition: 'opacity .5s' }}
            onClick={(e) => {
              e.stopPropagation()
              onSelect?.(isSel ? null : o.id)
            }}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault()
                onSelect?.(isSel ? null : o.id)
              }
            }}
            tabIndex={0}
            role="button"
            aria-pressed={isSel}
            aria-label={`${o.name}`}
          >
            {(isSel || (highlightNodes?.has(o.id) && completed)) && <circle r={r + 10} fill="#FF5A2A" opacity=".14" filter="url(#nglow)" />}
            <circle r={r} fill={isSel ? '#FF5A2A' : '#0A1813'} stroke={isSel ? '#FF5A2A' : highlightNodes?.has(o.id) ? '#FF5A2A' : '#2a4a40'} strokeWidth={1.5} />
            <foreignObject x={-11} y={-11} width={22} height={22} pointerEvents="none">
              <Icon size={22} color={isSel ? '#14120F' : '#ECE6DA'} strokeWidth={1.6} />
            </foreignObject>
            {o.representsCount && (
              <g transform={`translate(${r * 0.72} ${-r * 0.72})`}>
                <rect x={-14} y={-9} width={28} height={18} rx={9} fill="#14120F" stroke="#2a4a40" />
                <text textAnchor="middle" y={4} fontSize={10} className="fill-muted font-mono">{o.representsCount > 999 ? `${Math.round(o.representsCount / 100) / 10}B` : o.representsCount}</text>
              </g>
            )}
            {showLabels && (
              <text y={r + 20} textAnchor="middle" fontSize={16} className="fill-soft font-display" style={{ paintOrder: 'stroke', stroke: '#14120F', strokeWidth: 4 }}>
                {o.shortName}
              </text>
            )}
          </g>
        )
      })}
    </svg>
  )
}

export const ResourceNetwork = memo(ResourceNetworkImpl)

export function CategoryLegend({ active, onToggle }: { active?: ResourceCategory[]; onToggle?: (c: ResourceCategory) => void }) {
  return (
    <div className="flex flex-wrap gap-2" role="group" aria-label="Kaynak türü filtreleri">
      {(Object.keys(CATEGORY_META) as ResourceCategory[]).map((c) => {
        const m = CATEGORY_META[c]
        const on = !active || active.includes(c)
        return (
          <button
            key={c}
            onClick={() => onToggle?.(c)}
            aria-pressed={on}
            className={`chip transition-all ${on ? 'text-soft border-white/15 bg-white/[0.03]' : 'text-muted/50 border-line line-through'}`}
          >
            <svg width="22" height="6" aria-hidden>
              <line x1="0" x2="22" y1="3" y2="3" stroke={m.color} strokeWidth="2.5" strokeDasharray={m.dash || undefined} />
            </svg>
            {m.label}
          </button>
        )
      })}
    </div>
  )
}
