import { AlertTriangle, CheckCircle2, CircleDashed, CircleHelp, Clock3, FileText, MapPin, Repeat } from 'lucide-react'
import type { WastePassport } from '../../domain/types'
import { CATEGORY_META, VERIFICATION_META } from '../../domain/categories'
import { ProvenanceBadge } from '../ui/Provenance'

/** Pasaport ID'sinden türetilen deterministik kimlik deseni (dekoratif, QR değildir). */
function IdGlyph({ id }: { id: string }) {
  let h = 2166136261
  const bits: boolean[] = []
  for (let i = 0; i < 49; i++) {
    h ^= id.charCodeAt(i % id.length) + i
    h = Math.imul(h, 16777619)
    bits.push(((h >>> 0) & 3) === 0 || ((h >>> 3) & 1) === 1)
  }
  return (
    <svg viewBox="0 0 7 7" className="w-16 h-16" shapeRendering="crispEdges" aria-hidden>
      {bits.map((b, i) => {
        const x = i % 7
        const y = Math.floor(i / 7)
        const mirror = x > 3 ? bits[y * 7 + (6 - x)] : b
        return mirror ? <rect key={i} x={x} y={y} width="1" height="1" fill="var(--color-lime)" /> : null
      })}
    </svg>
  )
}

export function MaterialImage({ hint }: { hint: WastePassport['imageHint'] }) {
  // Kahve telvesi dokusu — prosedürel SVG (fotoğraf değildir)
  const dots = Array.from({ length: 260 }, (_, i) => {
    const a = (i * 137.508 * Math.PI) / 180
    const r = Math.sqrt(i) * 6.2
    return { x: 100 + Math.cos(a) * r, y: 100 + Math.sin(a) * r, s: 1.4 + ((i * 7) % 5) * 0.6, c: ['#3B2414', '#5A3A22', '#7A5032', '#2A190D', '#8B5E3C'][i % 5] }
  })
  return (
    <svg viewBox="0 0 200 200" className="w-full h-full" role="img" aria-label={hint === 'coffee' ? 'Kahve telvesi dokusu (çizim)' : 'Malzeme görseli'}>
      <rect width="200" height="200" fill="#24150B" />
      {dots.map((d, i) => <circle key={i} cx={d.x} cy={d.y} r={d.s} fill={d.c} />)}
      <rect width="200" height="200" fill="url(#vg)" />
      <defs>
        <radialGradient id="vg"><stop offset=".55" stopColor="#000" stopOpacity="0" /><stop offset="1" stopColor="#000" stopOpacity=".6" /></radialGradient>
      </defs>
    </svg>
  )
}

const statusIcon = {
  ok: <CheckCircle2 size={15} className="text-mint" />,
  pending: <Clock3 size={15} className="text-amber" />,
  missing: <CircleDashed size={15} className="text-rust" />,
}
const statusLabel = { ok: 'Tamam', pending: 'Bekliyor', missing: 'Eksik' }
const fitMeta = { high: { w: '92%', label: 'Yüksek', c: 'var(--color-lime)' }, medium: { w: '58%', label: 'Orta', c: 'var(--color-cyan)' }, low: { w: '26%', label: 'Düşük', c: 'var(--color-muted)' } }

export function PassportCard({ p }: { p: WastePassport }) {
  const cat = CATEGORY_META[p.category]
  return (
    <article className="panel relative overflow-hidden" aria-label={`Dijital atık pasaportu ${p.id}`}>
            {/* Başlık şeridi */}
      <div className="relative flex flex-wrap items-center justify-between gap-3 px-6 py-4 border-b border-line bg-white/[0.015]">
        <div className="flex items-center gap-3">
          <span className="font-mono text-[11px] tracking-[0.25em] text-lime">DİJİTAL ATIK PASAPORTU</span>
          <span className="hidden sm:inline text-muted/50">/</span>
          <span className="hidden sm:inline font-mono text-[11px] text-muted">LOOP2053 · KARABÜK</span>
        </div>
        <ProvenanceBadge p={p.provenance} />
      </div>

      <div className="relative grid lg:grid-cols-[280px_1fr] gap-0">
        {/* Sol: görsel + kimlik */}
        <div className="p-6 border-b lg:border-b-0 lg:border-r border-line">
          <div className="relative aspect-square rounded-2xl overflow-hidden border border-line">
            <MaterialImage hint={p.imageHint} />
            {['top-2 left-2 border-l border-t', 'top-2 right-2 border-r border-t', 'bottom-2 left-2 border-l border-b', 'bottom-2 right-2 border-r border-b'].map((c) => (
              <span key={c} className={`absolute w-5 h-5 border-lime ${c}`} />
            ))}
            <span className="absolute bottom-3 left-1/2 -translate-x-1/2 chip whitespace-nowrap bg-obsidian/80 text-soft text-[10px]">çizim · gerçek fotoğraf değil</span>
          </div>
          <div className="mt-5 flex items-center gap-4">
            <IdGlyph id={p.id} />
            <div className="min-w-0">
              <div className="eyebrow !text-[10px]">Pasaport ID</div>
              <div className="font-mono text-[12px] text-soft break-all">{p.id}</div>
              <div className="text-xs text-muted mt-1">Oluşturma: {p.createdAt}</div>
            </div>
          </div>
          <div className="mt-5 space-y-2 text-sm">
            <div className="flex items-start gap-2 text-muted"><MapPin size={14} className="mt-0.5 shrink-0" /> <span><span className="text-soft">{p.source.organizationLabel}</span><br />{p.source.district}</span></div>
            <div className="flex items-start gap-2 text-muted"><Repeat size={14} className="mt-0.5 shrink-0" /> {p.source.frequency}</div>
          </div>
        </div>

        {/* Sağ: içerik */}
        <div className="p-6 space-y-6">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <span className="chip text-soft"><span className="w-2 h-2 rounded-full" style={{ background: cat.color }} />{cat.label}</span>
              <h2 className="mt-3 font-display text-2xl md:text-3xl font-semibold leading-tight">{p.title}</h2>
              <p className="text-muted text-sm mt-1">{p.materialType}</p>
            </div>
            <div className="text-right">
              <div className="font-display text-4xl font-semibold tabular-nums">{p.quantity}</div>
              <div className="text-xs text-muted font-mono">{p.unit}</div>
            </div>
          </div>

          <div className="grid md:grid-cols-2 gap-5">
            <section>
              <h3 className="eyebrow">Kimyasal bileşim</h3>
              <table className="mt-2 w-full text-sm">
                <tbody>
                  {p.composition.map((c) => (
                    <tr key={c.component} className="border-b border-line/60 last:border-0">
                      <td className="py-2 pr-2">{c.component}</td>
                      <td className="py-2 pr-2 font-mono text-xs text-soft/90 whitespace-nowrap">{c.share}</td>
                      <td className={`py-2 text-[10px] font-mono text-right ${VERIFICATION_META[c.status].tone}`}>{c.method}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </section>
            <section>
              <h3 className="eyebrow">Potansiyel kullanım alanları</h3>
              <ul className="mt-3 space-y-3">
                {p.potentialUses.map((u) => (
                  <li key={u.use}>
                    <div className="flex justify-between text-sm"><span>{u.use}</span><span className="text-xs text-muted">{fitMeta[u.fit].label}</span></div>
                    <div className="mt-1 h-1.5 rounded-full bg-line overflow-hidden"><div className="h-full rounded-full" style={{ width: fitMeta[u.fit].w, background: fitMeta[u.fit].c }} /></div>
                    <div className="text-[11px] text-muted mt-1">{u.note}</div>
                  </li>
                ))}
              </ul>
            </section>
          </div>

          <div className="grid md:grid-cols-3 gap-4">
            <section className="rounded-2xl border border-line p-4">
              <h3 className="eyebrow">Teknik doğrulama</h3>
              <ul className="mt-3 space-y-2">
                {p.verification.map((v) => (
                  <li key={v.label} className="flex items-center gap-2 text-sm">{statusIcon[v.status]}<span className="flex-1">{v.label}</span><span className="text-[10px] font-mono text-muted">{statusLabel[v.status]}</span></li>
                ))}
              </ul>
            </section>
            <section className="rounded-2xl border border-line p-4">
              <h3 className="eyebrow">Uygunluk kontrolü</h3>
              <ul className="mt-3 space-y-2">
                {p.compliance.map((v) => (
                  <li key={v.rule} className="flex items-center gap-2 text-sm">{statusIcon[v.status]}<span className="flex-1">{v.rule}</span></li>
                ))}
              </ul>
            </section>
            <section className="rounded-2xl border border-amber/25 bg-amber/[0.03] p-4">
              <h3 className="eyebrow text-amber flex items-center gap-1.5"><CircleHelp size={13} /> Bilinmeyen alanlar</h3>
              <ul className="mt-3 space-y-2">
                {p.unknowns.map((u) => <li key={u} className="text-sm flex gap-2"><AlertTriangle size={14} className="text-amber mt-0.5 shrink-0" />{u}</li>)}
              </ul>
            </section>
          </div>

          <div className="flex flex-wrap items-center gap-2 text-xs text-muted border-t border-line pt-4">
            <FileText size={13} /> Veri kaynağı: {p.provenance.source}{p.provenance.note ? ` — ${p.provenance.note}` : ''}
          </div>
        </div>
      </div>
    </article>
  )
}
