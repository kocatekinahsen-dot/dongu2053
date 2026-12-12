/** Ana sayfa · 2. bölüm — üç adım. İkon yok, kart yok: büyük rakam + ince çizgili sütunlar + küçük teknik çizim. */

function DrawShow() {
  return (
    <svg viewBox="0 0 120 80" className="h-20 w-auto" fill="none" stroke="currentColor" strokeWidth="1.5">
      <rect x="8" y="14" width="64" height="52" />
      <circle cx="40" cy="40" r="14" />
      <path d="M28 14V8h24v6" />
      <path d="M82 40h30" strokeDasharray="3 4" />
      <rect x="104" y="34" width="12" height="12" fill="var(--color-vermilion)" stroke="none" />
    </svg>
  )
}
function DrawPassport() {
  return (
    <svg viewBox="0 0 120 80" className="h-20 w-auto" fill="none" stroke="currentColor" strokeWidth="1.5">
      <path d="M14 6h60l14 14v54H14z" />
      <path d="M74 6v14h14" />
      <path d="M24 32h40M24 42h52M24 52h28M24 62h44" />
      <rect x="96" y="56" width="12" height="12" fill="var(--color-vermilion)" stroke="none" />
    </svg>
  )
}
function DrawLoop() {
  return (
    <svg viewBox="0 0 120 80" className="h-20 w-auto" fill="none" stroke="currentColor" strokeWidth="1.5">
      <circle cx="60" cy="40" r="30" />
      {[0, 1, 2, 3].map((i) => {
        const a = (i / 4) * Math.PI * 2 - Math.PI / 2
        return <circle key={i} cx={60 + Math.cos(a) * 30} cy={40 + Math.sin(a) * 30} r="5" fill="var(--color-paper)" />
      })}
      <rect x="54" y="4" width="12" height="12" fill="var(--color-vermilion)" stroke="none" />
    </svg>
  )
}

const STEPS = [
  {
    n: '01',
    title: 'Göster',
    text: 'Elindeki malzemenin fotoğrafını çek, birkaç kelimeyle yaz ya da belgesini ekle. Ne olduğunu bilmen gerekmez.',
    Draw: DrawShow,
  },
  {
    n: '02',
    title: 'Pasaportunu al',
    text: 'Malzeme bir kimlik kazanır: ne olduğu, nasıl taşınacağı, kimin işine yarayacağı. Teknik ayrıntılar istersen açılır.',
    Draw: DrawPassport,
  },
  {
    n: '03',
    title: 'Döngüye katıl',
    text: 'Sistem, kaynağının şehirde kapanabilecek bir döngüye nasıl bağlandığını gösterir — ve sıradaki halkayı bulur.',
    Draw: DrawLoop,
  },
]

export function HowItWorks() {
  return (
    <section className="relative bg-paper border-t border-ink/80">
      <div className="mx-auto max-w-[1480px] px-5 md:px-10 py-24 md:py-36">
        <div className="grid md:grid-cols-12 gap-8 items-end">
          <h2 className="poster md:col-span-7 text-[clamp(2.6rem,6vw,5.6rem)]">
            Üç adım. <span className="serif-i text-vermilion">Hepsi bu.</span>
          </h2>
          <p className="md:col-span-4 md:col-start-9 text-ink-2 text-[17px] leading-relaxed">
            Atık bir son değil, yanlış yerde duran bir kaynak. Doğru yere ulaşması için önce görünür olması gerekir.
          </p>
        </div>

        <ol className="mt-16 md:mt-24 grid md:grid-cols-3 border-t border-ink">
          {STEPS.map(({ n, title, text, Draw }, i) => (
            <li key={n} className={`pt-8 pb-10 md:pr-10 ${i > 0 ? 'md:pl-10 md:border-l border-t md:border-t-0 border-rule' : ''}`}>
              <div className="flex items-start justify-between">
                <span className="poster text-[5.5rem] md:text-[7.5rem] leading-[0.8]">{n}</span>
                <span className="text-ink-2"><Draw /></span>
              </div>
              <h3 className="mt-8 font-display font-bold uppercase text-[1.9rem] tracking-tight">{title}</h3>
              <p className="mt-3 max-w-[22rem] text-ink-2 leading-relaxed">{text}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  )
}
