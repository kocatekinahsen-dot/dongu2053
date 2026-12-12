import { useEffect, useMemo, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { AnimatePresence, motion } from 'framer-motion'
import { ArrowRight } from 'lucide-react'
import { hasMaterial, materialById, orgById, resolveMaterialId } from '../../data/cityGraph'
import { useCity } from '../../store/useCityData'
import { discoverLoops } from '../../engine/loops'
import { CATEGORY_META, VERIFICATION_META } from '../../domain/categories'
import { fmtTRY } from '../../engine/impact'
import { api, type PassportAnalysisResponse } from '../../services/api'
import { fmtBytes, inspectImage, inspectPdf, type ImageInspection, type PdfInspection } from '../../lib/fileInspect'
import { PassportCard } from '../../components/app/PassportCard'
import { DEMO_PASSPORT } from '../../data/demo'

type Mode = 'foto' | 'yaz' | 'belge'
const MODES: { id: Mode; label: string; hint: string }[] = [
  { id: 'foto', label: 'Fotoğraf', hint: 'Çek ya da seç' },
  { id: 'yaz', label: 'Yaz', hint: 'Birkaç kelime yeter' },
  { id: 'belge', label: 'Belge', hint: 'Analiz raporu, PDF' },
]

/** Seçilebilir malzemeler — şehir grafında en az bir kullanıcısı olanlar. */
const PICKABLE = ['coffee', 'oil', 'foodwaste', 'greenwaste', 'swarf', 'cscrap', 'clothes', 'linen', 'pc', 'ewaste', 'slagsample']

/** Kural tabanlı eşleştirme: kelime → malzeme. Yapay zekâ değildir. */
const WORDS: [RegExp, string][] = [
  [/telve|kahve/i, 'coffee'],
  [/yağ|kızartma/i, 'oil'],
  [/yemek|gıda|sebze|meyve|ekmek/i, 'foodwaste'],
  [/yaprak|dal|çim|bahçe|budama/i, 'greenwaste'],
  [/talaş|metal|çelik|celik/i, 'swarf'],
  [/hurda|demir|inşaat|insaat|metal/i, 'cscrap'],
  [/giysi|kıyafet|elbise|pantolon|ceket|mont/i, 'clothes'],
  [/çarşaf|carsaf|havlu|nevresim|perde|kumaş/i, 'linen'],
  [/bilgisayar|laptop|dizüstü|masaüstü/i, 'pc'],
  [/telefon|elektronik|kablo|şarj|arızalı|tablet/i, 'ewaste'],
  [/cüruf|curuf/i, 'slagsample'],
]
const matchWords = (t: string) => [...new Set(WORDS.filter(([re]) => re.test(t)).map(([, id]) => id))]

const PLAIN_NAME: Record<string, string> = { slagsample: 'Cüruf', cscrap: 'Hurda metal', pc: 'Eski ama çalışan bilgisayar', ewaste: 'Bozuk elektronik' }
const nameOf = (id: string) => PLAIN_NAME[id] ?? materialById(id).name

function Picker({ ids, value, onPick, title }: { ids: string[]; value: string | null; onPick: (id: string) => void; title: string }) {
  return (
    <div className="mt-8">
      <div className="text-[15px] text-ink-2">{title}</div>
      <div className="mt-3 flex flex-wrap gap-2">
        {ids.map((id) => (
          <button key={id} onClick={() => onPick(id)} aria-pressed={value === id}
            className={`px-3.5 py-2 text-[15px] border transition-colors rounded-[2px] ${value === id ? 'bg-ink text-paper border-ink' : 'border-ink/25 hover:border-ink'}`}>
            {nameOf(id)}
          </button>
        ))}
      </div>
    </div>
  )
}

export default function Kaynak() {
  const [mode, setMode] = useState<Mode>('foto')
  const [file, setFile] = useState<File | null>(null)
  const [url, setUrl] = useState<string | null>(null)
  const [img, setImg] = useState<ImageInspection | null>(null)
  const [pdf, setPdf] = useState<PdfInspection | null>(null)
  const [text, setText] = useState('')
  const [err, setErr] = useState<string | null>(null)
  const [material, setMaterial] = useState<string | null>(null)
  const [ai, setAi] = useState<PassportAnalysisResponse | null>(null)
  const input = useRef<HTMLInputElement>(null)
  const resultRef = useRef<HTMLDivElement>(null)
  const city = useCity()
  const { loops } = useMemo(() => discoverLoops({ maxLength: 6, flows: city.flows, nodeIds: city.organizations.map((o) => o.id) }), [city])
  // Etkin şehir verisinde karşılığı olan malzemeler (backend ve demo kimlikleri eşlenir)
  const pickable = useMemo(() => PICKABLE.filter((id) => hasMaterial(id) && city.flows.some((f) => f.materialId === resolveMaterialId(id))), [city])

  useEffect(() => () => { if (url) URL.revokeObjectURL(url) }, [url])

  const switchMode = (m: Mode) => {
    setMode(m); setFile(null); setUrl(null); setImg(null); setPdf(null); setErr(null); setMaterial(null); setAi(null)
  }

  const onFile = (f: File | undefined) => {
    if (!f) return
    setErr(null)
    const isImg = f.type.startsWith('image/')
    const isPdf = f.type === 'application/pdf' || f.name.toLowerCase().endsWith('.pdf')
    if (mode === 'foto' && !isImg) return setErr('Bu bir görsel dosyası değil. JPG, PNG ya da WEBP seç.')
    if (mode === 'belge' && !isPdf) return setErr('Belge olarak şimdilik PDF kabul ediliyor.')
    if (f.size > 15 * 1024 * 1024) return setErr('Dosya 15 MB’tan büyük.')
    setFile(f)
    if (isImg) {
      const u = URL.createObjectURL(f)
      setUrl(u)
      inspectImage(u).then(setImg).catch(() => setImg(null))
    } else {
      inspectPdf(f).then(setPdf).catch(() => setPdf(null))
    }
    // Yapay zekâ servisine sor — bağlı değilse dürüstçe söyler
    api.analyzeMaterial({ mode: isImg ? 'photo' : 'report', file: f }).then(setAi)
  }

  const textMatches = mode === 'yaz' ? matchWords(text).filter(hasMaterial) : []
  const pick = (id: string) => {
    setMaterial(id)
    setTimeout(() => resultRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 80)
  }

  const uses = material ? city.flows.filter((f) => f.materialId === resolveMaterialId(material)) : []
  const loop = material ? loops.find((l) => l.flowIds.some((id) => uses.some((u) => u.id === id))) : undefined
  const mat = material ? materialById(material) : null

  return (
    <div className="pt-28 md:pt-36">
      <section className="mx-auto max-w-[1480px] px-5 md:px-10">
        <div className="label">Kaynak ekle</div>
        <h1 className="poster mt-5 text-[clamp(3.4rem,10vw,9.5rem)]">Elinde <span className="serif-i text-vermilion">ne var?</span></h1>
        <p className="mt-6 max-w-[34rem] text-[17px] text-ink-2 leading-relaxed">
          Atık, artık, fazla ya da kullanılmayan bir şey. Göster; şehirde kimin işine yarayabileceğini birlikte bulalım.
        </p>

        {/* Seçenekler */}
        <div role="tablist" className="mt-12 grid grid-cols-3 border-y border-ink">
          {MODES.map((m, i) => (
            <button key={m.id} role="tab" aria-selected={mode === m.id} onClick={() => switchMode(m.id)}
              className={`text-left py-5 md:py-7 ${i ? 'pl-4 md:pl-8 border-l border-rule' : ''} transition-colors ${mode === m.id ? '' : 'text-stone hover:text-ink'}`}>
              <div className="font-display font-bold uppercase text-[1.7rem] md:text-[2.6rem] leading-none tracking-tight flex items-center gap-3">
                {mode === m.id && <span className="w-3 h-3 bg-vermilion shrink-0" />}{m.label}
              </div>
              <div className="mt-2 font-mono text-[11px] hidden sm:block">{m.hint}</div>
            </button>
          ))}
        </div>

        <div className="grid lg:grid-cols-12 gap-10 py-10">
          <div className="lg:col-span-7">
            {mode === 'yaz' ? (
              <>
                <textarea value={text} onChange={(e) => { setText(e.target.value); setMaterial(null) }} rows={5}
                  placeholder="Örn: Kafemizde her gün iki kova kahve telvesi çıkıyor."
                  aria-label="Elindekini yaz"
                  className="w-full bg-paper-3 border border-ink/20 focus:border-ink outline-none p-5 text-lg leading-relaxed rounded-[2px] placeholder:text-stone/70 resize-none" />
                {text.trim().length > 2 && (
                  textMatches.length ? (
                    <Picker ids={textMatches} value={material} onPick={pick} title="Yazdıklarında bunları gördük. Hangisi?" />
                  ) : (
                    <Picker ids={pickable} value={material} onPick={pick} title="Tanıdık bir kelime bulamadık. Listeden en yakınını seç:" />
                  )
                )}
              </>
            ) : (
              <>
                <input ref={input} type="file" className="hidden" accept={mode === 'foto' ? 'image/*' : 'application/pdf,.pdf'}
                  onChange={(e) => onFile(e.target.files?.[0])} />
                <button onClick={() => input.current?.click()}
                  onDragOver={(e) => e.preventDefault()} onDrop={(e) => { e.preventDefault(); onFile(e.dataTransfer.files?.[0]) }}
                  className="w-full min-h-[240px] border border-dashed border-ink/40 hover:border-ink bg-paper-3/60 grid place-items-center p-6 rounded-[2px] transition-colors">
                  {url ? (
                    <img src={url} alt="Yüklenen malzeme" className="max-h-[320px] w-auto" />
                  ) : file ? (
                    <div className="text-left">
                      <div className="font-display font-bold uppercase text-2xl">{file.name}</div>
                      <div className="font-mono text-[12px] text-stone mt-1">{fmtBytes(file.size)}{pdf?.pages ? ` · ${pdf.pages} sayfa` : ''}</div>
                    </div>
                  ) : (
                    <div className="text-center">
                      <div className="font-display font-bold uppercase text-3xl">{mode === 'foto' ? 'Fotoğrafı buraya bırak' : 'Belgeyi buraya bırak'}</div>
                      <div className="mt-2 text-stone">ya da dokunup seç</div>
                    </div>
                  )}
                </button>
                {err && <p className="mt-3 text-vermilion">{err}</p>}
                {file && (
                  <Picker ids={pickable} value={material} onPick={pick}
                    title={mode === 'foto' ? 'Hangisine benziyor? Otomatik görsel tanıma henüz bağlı değil; en yakınını sen seç.' : 'Belge hangi malzemeyle ilgili?'} />
                )}
              </>
            )}
          </div>

          <aside className="lg:col-span-4 lg:col-start-9 text-[15px] text-ink-2 leading-relaxed">
            <p className="border-t border-ink pt-4">
              Malzemeni tanımlaman yeterli. Miktar, analiz, belge gibi ayrıntılar sonra eklenebilir.
            </p>
            <p className="mt-4 font-mono text-[12px] text-stone">
              Gösterilen kullanıcılar ve miktarlar Karabük pilot senaryosuna aittir, gerçek kuruluş verisi değildir.
            </p>
          </aside>
        </div>
      </section>

      {/* Sonuç */}
      <div ref={resultRef} className="scroll-mt-20">
        <AnimatePresence mode="wait">
          {mat && (
            <motion.section key={mat.id} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.4 }}
              className="iron-scope">
              <div className="mx-auto max-w-[1480px] px-5 md:px-10 py-20 md:py-28">
                <div className="label text-ash">{nameOf(mat.id)}</div>
                <h2 className="poster mt-4 text-[clamp(2.6rem,6vw,5.4rem)] text-fog">
                  {uses.length === 1 ? 'Bir yer' : `${uses.length} yer`} <span className="serif-i text-molten">bekliyor.</span>
                </h2>

                <ol className="mt-12 border-t border-iron-rule">
                  {uses.map((f, i) => {
                    const to = orgById(f.to)
                    return (
                      <li key={f.id} className="grid md:grid-cols-12 gap-4 md:gap-8 py-8 border-b border-iron-rule">
                        <div className="md:col-span-1 font-mono text-[12px] text-ash pt-2">0{i + 1}</div>
                        <div className="md:col-span-4">
                          <div className="font-display font-bold uppercase text-[2rem] leading-none text-fog">{to.shortName}</div>
                          <div className="mt-2 text-ash text-[15px]">{to.description}</div>
                        </div>
                        <div className="md:col-span-4 text-fog/90">
                          <div className="label text-ash">Nasıl</div>
                          <div className="mt-2">{f.requirements.join(' · ')}</div>
                        </div>
                        <div className="md:col-span-3">
                          <div className="label text-ash">Ne kadar güvenilir</div>
                          <div className="mt-2 text-fog/90">{VERIFICATION_META[f.verification].label}</div>
                        </div>
                      </li>
                    )
                  })}
                </ol>

                {loop && (
                  <div className="mt-12 flex flex-col md:flex-row md:items-end justify-between gap-6">
                    <p className="max-w-[40rem] text-[19px] text-fog leading-relaxed">
                      Bu kaynak, <span className="text-molten">{loop.nodeIds.map((id) => orgById(id).shortName).join(' → ')}</span> arasında
                      {` ${loop.stages}`} adımda kapanabilen bir döngünün ilk halkası olabilir.
                    </p>
                    <Link to={`/donguler?dongu=${encodeURIComponent(loop.id)}`} className="btn-solid group shrink-0">
                      Döngüyü gör <ArrowRight size={18} className="transition-transform group-hover:translate-x-1" />
                    </Link>
                  </div>
                )}

                {/* Teknik pasaport — varsayılan kapalı */}
                <details className="mt-16 border-t border-iron-rule pt-6 group">
                  <summary className="cursor-pointer list-none flex items-center justify-between text-fog">
                    <span className="font-display font-bold uppercase text-xl tracking-tight">Teknik pasaport ayrıntıları</span>
                    <span className="font-mono text-[12px] text-ash group-open:hidden">Aç +</span>
                    <span className="font-mono text-[12px] text-ash hidden group-open:inline">Kapat −</span>
                  </summary>
                  <div className="mt-8 grid md:grid-cols-2 gap-10 text-[15px]">
                    <dl className="grid grid-cols-[auto_1fr] gap-x-6 gap-y-3 text-fog/90">
                      <dt className="text-ash">Kategori</dt><dd>{CATEGORY_META[mat.category].label}</dd>
                      <dt className="text-ash">Ölçü birimi</dt><dd>{mat.unit}</dd>
                      <dt className="text-ash">Birim değer varsayımı</dt><dd>{fmtTRY(mat.unitValueTRY)} / {mat.unit} <span className="text-ash">(senaryo)</span></dd>
                      <dt className="text-ash">Gereken testler</dt><dd>{[...new Set(uses.flatMap((u) => u.requirements))].join(', ')}</dd>
                      {img && (<><dt className="text-ash">Görsel</dt><dd>{img.width}×{img.height} px · ortalama parlaklık %{Math.round(img.brightness * 100)}</dd></>)}
                      {img && (<><dt className="text-ash">Baskın renkler</dt><dd className="flex gap-1.5">{img.palette.map((c) => <span key={c.hex} className="w-5 h-5 inline-block border border-iron-rule" style={{ background: c.hex }} title={c.hex} />)}</dd></>)}
                      {pdf && (<><dt className="text-ash">Belge</dt><dd>PDF {pdf.version ?? '?'} · {pdf.pages ?? '?'} sayfa · {pdf.hasText ? 'metin katmanı var' : 'taranmış olabilir'}</dd></>)}
                      <dt className="text-ash">Yapay zekâ analizi</dt>
                      <dd>{ai?.status === 'not-connected' ? ai.message : ai?.status === 'ok' ? 'Tamamlandı' : 'Çalıştırılmadı'}</dd>
                    </dl>
                    <p className="text-ash leading-relaxed">
                      Görsel ve belge bilgileri tarayıcıda dosyadan okunur. Malzeme türü senin seçimindir; bileşim, kirlilik ve uygunluk
                      ancak laboratuvar analizi ile doğrulanabilir. Aşağıda tamamlanmış bir pasaportun nasıl görüneceğine dair örnek var.
                    </p>
                  </div>
                  <div className="paper-scope mt-10 bg-paper text-ink p-4 md:p-8">
                    <div className="label mb-4">Örnek pasaport · demo verisi</div>
                    <PassportCard p={DEMO_PASSPORT} />
                  </div>
                </details>
              </div>
            </motion.section>
          )}
        </AnimatePresence>
      </div>
    </div>
  )
}
