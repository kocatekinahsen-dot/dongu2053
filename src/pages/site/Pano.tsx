import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { computeCityKpis } from '../../engine/kpis'
import { discoverLoops } from '../../engine/loops'
import { CATEGORY_META, VERIFICATION_META } from '../../domain/categories'
import { useCity } from '../../store/useCityData'
import { fmtInt, fmtTRY } from '../../engine/impact'
import { useAppStore } from '../../store/useAppStore'
import { hasWorkspace } from '../../components/site/SiteLayout'

/** Şehir Panosu — vatandaş için sade: üç sayı, tek grafik, kanıt durumu. Ayrıntılı analitik çalışma alanında. */
export default function Pano() {
  const role = useAppStore((s) => s.role)
  const city = useCity()
  const FLOWS = city.flows
  const loops = useMemo(() => discoverLoops({ maxLength: 6, flows: city.flows, nodeIds: city.organizations.map((o) => o.id) }).loops.length, [city])
  const k = useMemo(() => computeCityKpis(loops, city), [loops, city])
  const max = Math.max(...k.byCategory.map((c) => c.tons))
  const total = k.byCategory.reduce((s, c) => s + c.tons, 0)
  const [hover, setHover] = useState<string | null>(null)
  const evidence = (['verified', 'literature', 'hypothesis'] as const).map((v) => ({ v, n: FLOWS.filter((f) => f.verification === v).length }))

  const figures = [
    { n: fmtInt(k.tons), unit: 'ton', text: 'malzeme her ay çöp yerine başka bir kullanıcıya gidebilir.' },
    { n: fmtInt(k.co2), unit: 't CO₂e', text: 'aylık emisyon kaçınılabilir — literatür katsayılarıyla yapılan bir varsayım.' },
    { n: String(loops), unit: 'döngü', text: 'şehir ağında kendi içinde kapanan zincir algoritmayla bulundu.' },
  ]

  return (
    <div className="pt-28 md:pt-36">
      <section className="mx-auto max-w-[1480px] px-5 md:px-10">
        <div className="label">Şehir panosu</div>
        <h1 className="poster mt-5 text-[clamp(3.2rem,9vw,8.6rem)]">Karabük <span className="serif-i text-vermilion">bu ay</span></h1>
        <p className="mt-6 max-w-[38rem] text-[17px] text-ink-2 leading-relaxed">
          Bu sayılar gerçek ölçüm değil. Karabük pilot senaryosundaki {FLOWS.length} temsili akıştan hesaplanır;
          veri bağlandıkça gerçek değerlere dönüşecekler.
        </p>

        <div className="mt-14 grid md:grid-cols-3 border-t border-ink">
          {figures.map((f, i) => (
            <div key={f.unit} className={`py-8 md:pr-10 ${i ? 'md:pl-10 md:border-l border-t md:border-t-0 border-rule' : ''}`}>
              <div className="flex items-baseline gap-3">
                <span className="poster text-[clamp(3.6rem,6.5vw,6rem)] tabular-nums">{f.n}</span>
                <span className="font-display font-bold text-2xl text-ink-2">{f.unit}</span>
              </div>
              <p className="mt-3 max-w-[20rem] text-ink-2 leading-relaxed">{f.text}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Tek grafik — koyu plaka üzerinde (kategori renkleri bu yüzey için doğrulandı) */}
      <section className="mx-auto max-w-[1480px] px-5 md:px-10 py-20">
        <div className="iron-scope p-6 md:p-12">
          <div className="grid md:grid-cols-12 gap-8">
            <div className="md:col-span-4">
              <h2 className="font-display font-bold uppercase text-[2.2rem] leading-none text-fog">Hangi malzeme dolaşıyor?</h2>
              <p className="mt-4 text-ash leading-relaxed">Aylık, ton cinsinden. Litre ve adet olarak tanımlanan akışlar yaklaşık ağırlığa çevrilmiştir.</p>
            </div>
            <figure className="md:col-span-8">
              <ul className="space-y-[2px]" role="list" aria-label="Kategorilere göre aylık malzeme">
                {k.byCategory.map((c) => {
                  const m = CATEGORY_META[c.category]
                  const on = hover === c.category
                  return (
                    <li key={c.category} onMouseEnter={() => setHover(c.category)} onMouseLeave={() => setHover(null)}
                      className="grid grid-cols-[7.5rem_1fr_6rem] md:grid-cols-[9rem_1fr_9rem] items-center gap-4 py-2.5 cursor-default">
                      <span className="text-fog text-[15px]">{m.label}</span>
                      <span className="relative h-3 bg-iron-3">
                        <span className="absolute inset-y-0 left-0" style={{ width: `${(c.tons / max) * 100}%`, background: m.color, opacity: hover && !on ? 0.45 : 1 }} />
                      </span>
                      <span className="text-right font-mono text-[13px] text-fog tabular-nums">
                        {on ? `%${Math.round((c.tons / total) * 100)}` : `${fmtInt(c.tons)} t`}
                      </span>
                    </li>
                  )
                })}
              </ul>
              <figcaption className="mt-4 font-mono text-[11px] text-ash">Temsili senaryo · üzerine gelince payı gösterir</figcaption>
            </figure>
          </div>
        </div>
      </section>

      {/* Kanıt durumu — düz cümle */}
      <section className="mx-auto max-w-[1480px] px-5 md:px-10 pb-28">
        <div className="grid md:grid-cols-12 gap-8 border-t border-ink pt-10">
          <h2 className="md:col-span-4 font-display font-bold uppercase text-[2.2rem] leading-none">Ne kadarı kanıtlı?</h2>
          <div className="md:col-span-7 md:col-start-6 text-[19px] leading-relaxed text-ink-2">
            {FLOWS.length} bağlantının <b className="text-ink font-medium">{evidence[0].n}</b> tanesi sahada benzer örneği görülmüş türden,{' '}
            <b className="text-ink font-medium">{evidence[1].n}</b> tanesinin literatürde karşılığı var,{' '}
            <b className="text-ink font-medium">{evidence[2].n}</b> tanesi ise henüz test edilmesi gereken bir fikir.
            <div className="mt-6 flex h-2 gap-[2px]" aria-hidden>
              {evidence.map((e) => (
                <span key={e.v} title={VERIFICATION_META[e.v].label} style={{ flex: e.n }} className={e.v === 'verified' ? 'bg-ink' : e.v === 'literature' ? 'bg-ink-2/60' : 'bg-vermilion'} />
              ))}
            </div>
            <div className="mt-2 flex justify-between font-mono text-[11px] text-stone">
              <span>Sahada görülmüş</span><span>Literatür</span><span className="text-vermilion">Test gerekli</span>
            </div>
          </div>
        </div>

        <div className="mt-16 flex flex-wrap items-center justify-between gap-6 border-t border-rule pt-8">
          <p className="text-ink-2 max-w-[36rem]">
            Belediye ve sanayi için akış tablosu, aylık seriler, veri kaynakları ve modül kataloğu çalışma alanında. Ekonomik değer varsayımı: ayda {fmtTRY(k.value)}.
          </p>
          <Link to={hasWorkspace(role) ? '/calisma-alani' : '/rol'} className="btn-line">
            {hasWorkspace(role) ? 'Çalışma alanına git' : 'Kurum olarak giriş yap'}
          </Link>
        </div>
      </section>
    </div>
  )
}
