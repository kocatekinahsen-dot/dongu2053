import { Link } from 'react-router-dom'
import { NEIGHBORHOODS } from '../../data/demo'
import { materialById, orgById } from '../../data/cityGraph'
import { useCity } from '../../store/useCityData'

/** Topluluk — mahalle ligi, okullar, gençlik Ar-Ge. Kart yok; yazı satırları. */

const WAYS = [
  {
    who: 'Okullar',
    text: 'Kullanılmayan bilgisayarlar bağışla okula, bozuk olanlar geri kazanıma. Sınıflar kendi kantin atığını kompost döngüsüne bağlar.',
    to: '/kaynak',
    cta: 'Okulun envanterini ekle',
  },
  {
    who: 'Haneler',
    text: 'Atık yağ, eski giysi, çalışan ama kullanılmayan cihazlar. Mahalle toplama noktası, malzemenin nereye gittiğini gösterir.',
    to: '/kaynak',
    cta: 'Elindekini göster',
  },
  {
    who: 'Gençler ve girişimciler',
    text: 'Şehrin henüz kanıtlanmamış bağlantıları birer araştırma sorusu. Bir test, bir prototip, bir pilot — halkayı tamamla.',
    to: '#acik-sorular',
    cta: 'Açık soruları gör',
  },
]

export default function Topluluk() {
  const league = NEIGHBORHOODS.map((n) => ({ ...n, score: Math.round(n.prevention * 0.4 + n.reuse * 0.3 + n.verifiedRecovery * 0.3) })).sort((a, b) => b.score - a.score)
  const open = useCity().flows.filter((f) => f.verification === 'hypothesis')

  return (
    <div className="pt-28 md:pt-36">
      <section className="mx-auto max-w-[1480px] px-5 md:px-10">
        <div className="label">Topluluk</div>
        <h1 className="poster mt-5 text-[clamp(3.2rem,9vw,8.6rem)]">Döngü <span className="serif-i text-vermilion">mahallede</span> başlar.</h1>

        <ul className="mt-16 border-t border-ink">
          {WAYS.map((w) => (
            <li key={w.who} className="grid md:grid-cols-12 gap-4 md:gap-8 py-8 border-b border-rule">
              <h2 className="md:col-span-4 font-display font-bold uppercase text-[2rem] md:text-[2.6rem] leading-none">{w.who}</h2>
              <p className="md:col-span-5 text-ink-2 text-[17px] leading-relaxed">{w.text}</p>
              <div className="md:col-span-3 md:text-right">
                {w.to.startsWith('#') ? <a href={w.to} className="btn-line">{w.cta}</a> : <Link to={w.to} className="btn-line">{w.cta}</Link>}
              </div>
            </li>
          ))}
        </ul>
      </section>

      {/* Mahalle ligi */}
      <section className="mx-auto max-w-[1480px] px-5 md:px-10 py-24 md:py-32">
        <div className="grid md:grid-cols-12 gap-8 items-end">
          <h2 className="poster md:col-span-7 text-[clamp(2.4rem,5.4vw,5rem)]">Mahalle döngü ligi</h2>
          <p className="md:col-span-4 md:col-start-9 text-ink-2 leading-relaxed">
            Çok atık toplayan değil; atığı önleyen, yeniden kullanan ve geri kazanımı belgeleyen mahalle öne çıkar.
          </p>
        </div>
        <ol className="mt-12 border-t border-ink">
          {league.map((n, i) => (
            <li key={n.id} className="grid grid-cols-[3rem_1fr_auto] md:grid-cols-[5rem_1fr_1.4fr_auto] items-center gap-4 md:gap-8 py-5 border-b border-rule">
              <span className={`poster text-[2.4rem] ${i === 0 ? 'text-vermilion' : 'text-stone'}`}>{i + 1}</span>
              <span className="font-display font-bold uppercase text-[1.6rem] md:text-[2rem] leading-none">{n.name}</span>
              <span className="hidden md:block text-[14px] text-ink-2">
                Önleme {n.prevention} · Yeniden kullanım {n.reuse} · Belgeli geri kazanım {n.verifiedRecovery}
              </span>
              <span className="poster text-[2.4rem] tabular-nums">{n.score}</span>
            </li>
          ))}
        </ol>
        <p className="mt-4 font-mono text-[12px] text-stone">Temsili senaryo puanlarıdır; gerçek mahalle performansı değildir. Puan = 0,4·önleme + 0,3·yeniden kullanım + 0,3·belgeli geri kazanım.</p>
      </section>

      {/* Açık sorular — veri setindeki hipotez bağlantılarından */}
      <section id="acik-sorular" className="iron-scope scroll-mt-16">
        <div className="mx-auto max-w-[1480px] px-5 md:px-10 py-24 md:py-32">
          <div className="label text-ash">Gençlik Ar-Ge</div>
          <h2 className="poster mt-4 text-[clamp(2.4rem,5.4vw,5rem)] text-fog">
            {open.length} bağlantı <span className="serif-i text-molten">kanıt bekliyor.</span>
          </h2>
          <p className="mt-5 max-w-[38rem] text-ash leading-relaxed">
            Bunlar şehir ağında mantıklı görünen ama henüz test edilmemiş akışlar. Her biri bir proje konusu olabilir.
          </p>
          <ol className="mt-12 border-t border-iron-rule">
            {open.map((f, i) => (
              <li key={f.id} className="grid md:grid-cols-12 gap-3 md:gap-8 py-6 border-b border-iron-rule">
                <span className="md:col-span-1 font-mono text-[12px] text-ash pt-1">S{i + 1}</span>
                <div className="md:col-span-6 text-fog text-[18px]">
                  {materialById(f.materialId).name}, {orgById(f.from).shortName.toLocaleLowerCase('tr-TR')} çıkışından {orgById(f.to).shortName.toLocaleLowerCase('tr-TR')} için kullanılabilir mi?
                </div>
                <div className="md:col-span-5 text-ash text-[15px]">Gereken: {f.requirements.join(', ').toLocaleLowerCase('tr-TR')}</div>
              </li>
            ))}
          </ol>
        </div>
      </section>
    </div>
  )
}
