/**
 * DÖNGÜ2053 sembolü: "Devir".
 * Kalın, kapanmamış bir halka ve aralıktaki zincifre kare: kaynağın bir
 * elden diğerine geçtiği an. Halka asla kendi kendine kapanmaz; onu
 * kapatan, aktarılan kaynaktır.
 */
export function LogoMark({ size = 28, className = '' }: { size?: number; animated?: boolean; className?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" fill="none" aria-hidden className={className}>
      <path d="M45.5 18.5A19 19 0 1 0 51 32" stroke="currentColor" strokeWidth="7" />
      <rect x="44" y="16" width="12" height="12" fill="var(--color-vermilion)" />
    </svg>
  )
}

export function Logo({ compact = false }: { compact?: boolean }) {
  return (
    <span className="inline-flex items-center gap-2 select-none">
      <LogoMark size={26} />
      {!compact && (
        <span className="font-display text-[22px] font-extrabold uppercase tracking-[0.01em] leading-none">
          Döngü<span className="font-mono text-[11px] font-medium align-top ml-0.5 tracking-normal">2053</span>
        </span>
      )}
    </span>
  )
}
