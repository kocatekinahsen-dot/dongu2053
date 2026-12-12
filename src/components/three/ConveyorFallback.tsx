import { usePrefersReducedMotion } from '../../lib/hooks'

/** Mobil / düşük güç / azaltılmış hareket için çizgisel konveyör. */
const PATH = 'M 90 120 C 90 60 170 50 260 58 S 470 40 560 62 S 730 60 730 130 S 650 205 540 196 S 330 215 240 200 S 90 185 90 120 Z'
const TOKENS = [
  { c: '#5A3923', s: 'mound' }, { c: '#7E8187', s: 'block' }, { c: '#C7AB84', s: 'cap' }, { c: '#2F3E6B', s: 'block' },
  { c: '#3B2A1F', s: 'block' }, { c: '#5D6168', s: 'block' }, { c: '#B5532C', s: 'pot' }, { c: '#F2EDE4', s: 'cup' },
]

function Glyph({ s, c }: { s: string; c: string }) {
  switch (s) {
    case 'mound': return <path d="M-12 8 Q0 -10 12 8 Z" fill={c} />
    case 'cap': return <g><rect x="-2.5" y="0" width="5" height="9" fill="#E8DCC4" /><path d="M-11 1 Q0 -12 11 1 Z" fill={c} /></g>
    case 'pot': return <g><path d="M-8 -2 L8 -2 L6 9 L-6 9 Z" fill={c} /><path d="M0 -2 L0 -10 M0 -7 L-5 -11 M0 -8 L5 -12" stroke="#6C7C35" strokeWidth="2" /></g>
    case 'cup': return <g><path d="M-9 -4 L9 -4 L7 9 L-7 9 Z" fill={c} stroke="#16130F" strokeWidth=".8" /><path d="M9 -1 q6 2 0 6" fill="none" stroke="#16130F" strokeWidth=".8" /></g>
    default: return <rect x="-10" y="-5" width="20" height="12" fill={c} />
  }
}

export default function ConveyorFallback() {
  const reduced = usePrefersReducedMotion()
  const gates = [[150, 66], [470, 48], [600, 197]]
  const posts = [120, 250, 380, 510, 640, 720]
  return (
    <svg viewBox="40 0 740 330" className="w-full h-auto" role="img" aria-label="Kaynakların dolaştığı ve kapılarda dönüştüğü konveyör hattı">
      <line x1="40" x2="780" y1="300" y2="300" stroke="#16130F" strokeOpacity=".25" />
      {posts.map((x) => <line key={x} x1={x} x2={x} y1="300" y2="120" stroke="#16130F" strokeOpacity=".18" />)}
      <path d={PATH} fill="none" stroke="#16130F" strokeWidth="3" />
      {gates.map(([x, y], i) => (
        <g key={i} transform={`translate(${x} ${y + 34})`}>
          <rect x="-20" y="-26" width="40" height="50" fill="none" stroke="#D63B16" strokeWidth="4" />
        </g>
      ))}
      {TOKENS.map((t, i) => (
        <g key={i}>
          <g>
            <line x1="0" x2="0" y1="0" y2="26" stroke="#16130F" strokeWidth="1" />
            <rect x="-5" y="-4" width="10" height="7" fill="#16130F" />
            <g transform="translate(0 36)"><Glyph s={t.s} c={t.c} /></g>
            {!reduced && <animateMotion dur="36s" begin={`${-(i * 36) / TOKENS.length}s`} repeatCount="indefinite" path={PATH} />}
          </g>
        </g>
      ))}
    </svg>
  )
}
