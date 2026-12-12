import { Area, AreaChart, Bar, BarChart, CartesianGrid, Cell, LabelList, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { CATEGORY_META } from '../../domain/categories'
import type { ResourceCategory } from '../../domain/types'
import { fmt1, fmtInt } from '../../engine/impact'

const axis = { stroke: '#9A9183', fontSize: 11, tickLine: false, axisLine: false } as const

function TipBox({ title, value }: { title: string; value: string }) {
  return (
    <div className="rounded-lg border border-line bg-obsidian/95 px-3 py-2 text-xs shadow-xl">
      <div className="text-muted">{title}</div>
      <div className="text-soft font-medium mt-0.5">{value}</div>
    </div>
  )
}

/** Kategoriye göre aylık ton — tek ölçü, kategori kimliği renkle + doğrudan etiketle */
export function CategoryBars({ data }: { data: { category: ResourceCategory; tons: number }[] }) {
  const rows = data.map((d) => ({ ...d, label: CATEGORY_META[d.category].label })).sort((a, b) => b.tons - a.tons)
  return (
    <ResponsiveContainer width="100%" height={220}>
      <BarChart data={rows} layout="vertical" margin={{ left: 8, right: 56, top: 4, bottom: 4 }} barCategoryGap={10}>
        <XAxis type="number" hide />
        <YAxis type="category" dataKey="label" width={86} {...axis} tick={{ fill: '#ECE6DA', fontSize: 12 }} />
        <Tooltip cursor={{ fill: 'rgba(255,255,255,0.03)' }} content={({ active, payload }) => active && payload?.[0] ? <TipBox title={String(payload[0].payload.label)} value={`${fmt1(Number(payload[0].value))} t / ay`} /> : null} />
        <Bar dataKey="tons" radius={[0, 4, 4, 0]} isAnimationActive>
          {rows.map((r) => <Cell key={r.category} fill={CATEGORY_META[r.category].color} />)}
          <LabelList dataKey="tons" position="right" formatter={(v: unknown) => `${fmtInt(Number(v))} t`} style={{ fill: '#9A9183', fontSize: 11 }} />
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  )
}

export function MonthlyArea({ data }: { data: { m: string; tons: number }[] }) {
  return (
    <ResponsiveContainer width="100%" height={220}>
      <AreaChart data={data} margin={{ left: -12, right: 8, top: 10, bottom: 0 }}>
        <defs>
          <linearGradient id="ma" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#FF5A2A" stopOpacity={0.35} />
            <stop offset="1" stopColor="#FF5A2A" stopOpacity={0} />
          </linearGradient>
        </defs>
        <CartesianGrid stroke="#16302A" vertical={false} />
        <XAxis dataKey="m" {...axis} />
        <YAxis {...axis} width={44} />
        <Tooltip cursor={{ stroke: '#FF5A2A', strokeOpacity: 0.4 }} content={({ active, payload }) => active && payload?.[0] ? <TipBox title={String(payload[0].payload.m)} value={`${fmtInt(Number(payload[0].value))} t döngüye kazandırıldı`} /> : null} />
        <Area type="monotone" dataKey="tons" stroke="#FF5A2A" strokeWidth={2} fill="url(#ma)" activeDot={{ r: 5, stroke: '#14120F', strokeWidth: 2 }} />
      </AreaChart>
    </ResponsiveContainer>
  )
}
