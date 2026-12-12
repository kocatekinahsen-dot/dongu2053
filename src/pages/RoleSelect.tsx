import { useNavigate } from 'react-router-dom'
import { ROLES } from '../domain/roles'
import { useAppStore } from '../store/useAppStore'


/** Rol → nereye gider. Vatandaş ve işletme sade sayfalara; kurumlar çalışma alanına. */
const DEST: Record<string, string> = {
  citizen: '/kaynak',
  business: '/kaynak',
  school: '/topluluk',
  industry: '/calisma-alani',
  municipality: '/calisma-alani',
  entrepreneur: '/calisma-alani',
}

export default function RoleSelect() {
  const nav = useNavigate()
  const current = useAppStore((s) => s.role)
  const setRole = useAppStore((s) => s.setRole)
  return (
    <div className="pt-28 md:pt-36 pb-24">
      <section className="mx-auto max-w-[1480px] px-5 md:px-10">
        <div className="label">Giriş</div>
        <h1 className="poster mt-5 text-[clamp(3rem,8vw,7.4rem)]">Sen hangi <span className="serif-i text-vermilion">halkasın?</span></h1>
        <p className="mt-6 max-w-[34rem] text-[17px] text-ink-2 leading-relaxed">
          Herkes aynı şehir ağını paylaşır. Sanayi, belediye ve girişimciler için ayrıca ayrıntılı bir çalışma alanı açılır.
        </p>

        <ul className="mt-14 border-t border-ink">
          {ROLES.map((r) => (
            <li key={r.id} className="border-b border-rule">
              <button
                onClick={() => { setRole(r.id); nav(DEST[r.id] ?? '/') }}
                className="group w-full grid md:grid-cols-12 gap-2 md:gap-8 items-baseline py-6 text-left"
              >
                <span className="md:col-span-4 font-display font-bold uppercase text-[2rem] md:text-[2.6rem] leading-none flex items-center gap-3">
                  {current === r.id && <span className="w-3 h-3 bg-vermilion shrink-0" />}
                  {r.label}
                </span>
                <span className="md:col-span-5 text-ink-2 text-[17px]">{r.tagline}</span>
                <span className="md:col-span-3 md:text-right font-mono text-[12px] text-stone group-hover:text-ink transition-colors">
                  {DEST[r.id] === '/calisma-alani' ? 'Çalışma alanı →' : 'Devam et →'}
                </span>
              </button>
            </li>
          ))}
        </ul>
        <p className="mt-6 font-mono text-[12px] text-stone">Prototipte kimlik doğrulama yok; seçimin yalnızca bu tarayıcıda saklanır.</p>
      </section>
    </div>
  )
}
