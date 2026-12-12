import { useCallback, useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { Camera, FileText, FileUp, Info, Loader2, PenLine, PlugZap, RotateCcw, ScanLine, Sparkles, Upload, X } from 'lucide-react'
import { PageHeader } from '../../components/app/AppLayout'
import { PassportCard } from '../../components/app/PassportCard'
import { ProvenanceBadge } from '../../components/ui/Provenance'
import { api, type PassportAnalysisResponse } from '../../services/api'
import type { WastePassport } from '../../domain/types'
import { fmtBytes, inspectImage, inspectPdf, scanText, type ImageInspection, type PdfInspection } from '../../lib/fileInspect'

type Mode = 'photo' | 'report' | 'text'
const MODES: { id: Mode; label: string; Icon: typeof Camera; hint: string }[] = [
  { id: 'photo', label: 'Fotoğraf yükle', Icon: Camera, hint: 'JPG, PNG, WEBP · en fazla 15 MB' },
  { id: 'report', label: 'Laboratuvar raporu yükle', Icon: FileText, hint: 'PDF · analiz raporu, SDS, bileşim belgesi' },
  { id: 'text', label: 'Metinle tanımla', Icon: PenLine, hint: 'Malzemeyi, miktarı ve kaynağını anlatın' },
]

type Stage = 'idle' | 'scanning' | 'result' | 'demo'

export default function PassportPage() {
  const [mode, setMode] = useState<Mode>('photo')
  const [file, setFile] = useState<File | null>(null)
  const [url, setUrl] = useState<string | null>(null)
  const [text, setText] = useState('')
  const [drag, setDrag] = useState(false)
  const [stage, setStage] = useState<Stage>('idle')
  const [img, setImg] = useState<ImageInspection | null>(null)
  const [pdf, setPdf] = useState<PdfInspection | null>(null)
  const [resp, setResp] = useState<PassportAnalysisResponse | null>(null)
  const [demo, setDemo] = useState<WastePassport | null>(null)
  const [err, setErr] = useState<string | null>(null)
  const input = useRef<HTMLInputElement>(null)
  const resultRef = useRef<HTMLDivElement>(null)

  useEffect(() => () => { if (url) URL.revokeObjectURL(url) }, [url])

  const reset = () => {
    setFile(null)
    setUrl(null)
    setImg(null)
    setPdf(null)
    setResp(null)
    setStage('idle')
    setErr(null)
  }

  const accept = useCallback(async (f: File) => {
    setErr(null)
    const isImg = f.type.startsWith('image/')
    const isPdf = f.type === 'application/pdf' || f.name.toLowerCase().endsWith('.pdf')
    if (mode === 'photo' && !isImg) return setErr('Lütfen bir görsel dosyası seçin (JPG, PNG, WEBP).')
    if (mode === 'report' && !isPdf) return setErr('Lütfen PDF formatında bir rapor seçin.')
    if (f.size > 15 * 1024 * 1024) return setErr('Dosya 15 MB sınırını aşıyor.')
    setFile(f)
    setResp(null)
    setStage('idle')
    if (isImg) {
      const u = URL.createObjectURL(f)
      setUrl(u)
      inspectImage(u).then(setImg).catch(() => setImg(null))
    } else {
      setUrl(null)
      inspectPdf(f).then(setPdf).catch(() => setPdf(null))
    }
  }, [mode])

  const analyze = async () => {
    setStage('scanning')
    const [r] = await Promise.all([api.analyzeMaterial({ mode, file: file ?? undefined, text }), new Promise((res) => setTimeout(res, 2800))])
    setResp(r)
    setStage('result')
  }

  const showDemo = async () => {
    setDemo(await api.getDemoPassport())
    setStage('demo')
    setTimeout(() => resultRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 60)
  }

  const canAnalyze = mode === 'text' ? text.trim().length >= 10 : !!file
  const keywords = mode === 'text' ? scanText(text) : []

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Waste Passport AI"
        title="Elindeki kaynağın gerçek potansiyelini keşfet."
        desc="Fotoğraf, laboratuvar raporu veya kısa bir açıklama. Her malzeme izlenebilir bir dijital pasaportla şehrin kaynak ağına katılır."
        right={<button onClick={showDemo} className="btn-ghost !py-2.5 !text-sm whitespace-nowrap"><Sparkles size={15} className="text-lime" /> Hazır demo pasaportu görüntüle</button>}
      />

      <div className="grid xl:grid-cols-[1.1fr_0.9fr] gap-5">
        {/* Giriş */}
        <div className="panel p-5 md:p-6">
          <div className="grid grid-cols-3 gap-2 p-1 rounded-2xl bg-white/[0.02] border border-line" role="tablist">
            {MODES.map((m) => (
              <button
                key={m.id}
                role="tab"
                aria-selected={mode === m.id}
                onClick={() => { setMode(m.id); reset() }}
                className={`flex flex-col sm:flex-row items-center justify-center gap-2 rounded-xl px-2 py-3 text-xs sm:text-sm transition-all ${mode === m.id ? 'bg-lime text-obsidian font-semibold' : 'text-muted hover:text-soft'}`}
              >
                <m.Icon size={17} /> <span className="text-center">{m.label}</span>
              </button>
            ))}
          </div>

          <div className="mt-5">
            {mode === 'text' ? (
              <div>
                <textarea
                  value={text}
                  onChange={(e) => setText(e.target.value)}
                  rows={8}
                  placeholder="Örn: Kafemizde günde yaklaşık 25 kg espresso telvesi çıkıyor. Filtre kâğıdı karışmıyor, haftada 3 kez teslim edebiliriz."
                  className="w-full rounded-2xl bg-obsidian border border-line p-4 text-sm leading-relaxed placeholder:text-muted/50 focus:outline-none focus:border-lime/40 resize-none"
                  aria-label="Malzeme açıklaması"
                />
                <div className="mt-2 flex flex-wrap items-center gap-2 text-xs text-muted">
                  <span>{text.length} karakter</span>
                  {keywords.length > 0 && <span className="text-muted/70">· Kural tabanlı ön tarama:</span>}
                  {keywords.map((k) => <span key={k} className="chip text-soft/80">{k}</span>)}
                </div>
              </div>
            ) : (
              <div
                onDragOver={(e) => { e.preventDefault(); setDrag(true) }}
                onDragLeave={() => setDrag(false)}
                onDrop={(e) => {
                  e.preventDefault()
                  setDrag(false)
                  const f = e.dataTransfer.files?.[0]
                  if (f) void accept(f)
                }}
                className={`relative rounded-2xl border-2 border-dashed transition-all overflow-hidden ${drag ? 'border-lime bg-lime/5' : 'border-line'} ${file ? 'p-0' : 'p-10'}`}
              >
                <input
                  ref={input}
                  type="file"
                  className="sr-only"
                  accept={mode === 'photo' ? 'image/*' : 'application/pdf,.pdf'}
                  onChange={(e) => { const f = e.target.files?.[0]; if (f) void accept(f); e.target.value = '' }}
                  aria-label={mode === 'photo' ? 'Fotoğraf seç' : 'PDF rapor seç'}
                />
                {!file ? (
                  <div className="text-center">
                    <div className="mx-auto w-16 h-16 rounded-2xl bg-lime/10 text-lime grid place-items-center animate-float"><Upload size={26} /></div>
                    <div className="mt-5 font-display text-lg">Dosyayı buraya sürükleyin</div>
                    <div className="text-sm text-muted mt-1">{MODES.find((m) => m.id === mode)!.hint}</div>
                    <button onClick={() => input.current?.click()} className="mt-5 btn-ghost !py-2.5 !text-sm"><FileUp size={15} /> Dosya seç</button>
                  </div>
                ) : url ? (
                  <div className="relative">
                    <img src={url} alt="Yüklenen malzeme önizlemesi" className="w-full max-h-[420px] object-contain bg-black" />
                    <ScanOverlay active={stage === 'scanning'} />
                    <button onClick={reset} className="absolute top-3 right-3 w-9 h-9 rounded-full bg-obsidian/80 grid place-items-center hover:bg-obsidian" aria-label="Dosyayı kaldır"><X size={16} /></button>
                  </div>
                ) : (
                  <div className="relative p-6 flex items-center gap-5">
                    <div className="relative w-20 h-24 rounded-lg bg-white/[0.04] border border-line grid place-items-center overflow-hidden">
                      <FileText size={30} className="text-cyan" />
                      {stage === 'scanning' && <div className="scanline" />}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="font-medium truncate">{file.name}</div>
                      <div className="text-xs text-muted mt-1 space-x-3">
                        <span>{fmtBytes(file.size)}</span>
                        <span>PDF {pdf?.version ?? '—'}</span>
                        <span>{pdf?.pages != null ? `${pdf.pages} sayfa` : 'sayfa sayısı okunamadı'}</span>
                        <span>{pdf ? (pdf.hasText ? 'metin katmanı var' : 'taranmış olabilir (OCR gerekir)') : ''}</span>
                      </div>
                      <div className="text-xs text-muted mt-1">Son değişiklik: {new Date(file.lastModified).toLocaleDateString('tr-TR')}</div>
                    </div>
                    <button onClick={reset} className="w-9 h-9 rounded-full border border-line grid place-items-center" aria-label="Dosyayı kaldır"><X size={16} /></button>
                  </div>
                )}
              </div>
            )}
            {err && <p className="mt-3 text-sm text-rust" role="alert">{err}</p>}

            {file && img && (
              <div className="mt-4 flex flex-wrap items-center gap-3 text-xs text-muted">
                <span>{img.width}×{img.height}px · {fmtBytes(file.size)}</span>
                <span className="flex items-center gap-1">Baskın renkler:
                  {img.palette.map((p) => <span key={p.hex} title={`${p.hex} · %${Math.round(p.share * 100)}`} className="inline-block w-4 h-4 rounded border border-white/10" style={{ background: p.hex }} />)}
                </span>
                <span>Parlaklık %{Math.round(img.brightness * 100)}</span>
                <ProvenanceBadge kind="computed" />
              </div>
            )}
          </div>

          <div className="mt-6 flex flex-wrap items-center gap-3">
            <button disabled={!canAnalyze || stage === 'scanning'} onClick={analyze} className="btn-primary disabled:opacity-40 disabled:cursor-not-allowed">
              {stage === 'scanning' ? <><Loader2 size={17} className="animate-spin" /> Taranıyor…</> : <><ScanLine size={17} /> Pasaport oluştur</>}
            </button>
            {(file || text) && <button onClick={() => { reset(); setText('') }} className="chip hover:text-soft"><RotateCcw size={12} /> Temizle</button>}
          </div>
        </div>

        {/* Süreç / sonuç */}
        <div className="panel p-5 md:p-6 relative overflow-hidden">
          <AnimatePresence mode="wait">
            {stage === 'scanning' ? (
              <motion.div key="scan" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
                <div className="eyebrow text-lime">Ön işleme hattı</div>
                <ul className="mt-5 space-y-4">
                  {['Dosya bütünlüğü ve format kontrolü', 'Teknik özellik çıkarımı', 'Waste Passport AI bağlantısı', 'Pasaport şeması doldurma'].map((s, i) => (
                    <motion.li key={s} initial={{ opacity: 0, x: -8 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.55 }} className="flex items-center gap-3 text-sm">
                      <motion.span initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ delay: i * 0.55 + 0.3 }} className="w-5 h-5 rounded-full border border-lime/50 grid place-items-center">
                        <span className="w-2 h-2 rounded-full bg-lime animate-blink" />
                      </motion.span>
                      {s}
                    </motion.li>
                  ))}
                </ul>
                <DataParticles />
              </motion.div>
            ) : stage === 'result' && resp?.status === 'not-connected' ? (
              <motion.div key="nc" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
                <div className="flex items-center gap-2 text-amber"><PlugZap size={18} /><span className="font-mono text-xs tracking-widest">AI MOTORU HENÜZ BAĞLI DEĞİL</span></div>
                <h3 className="mt-3 font-display text-2xl font-semibold">Dosyanız güvenle alındı — ama sonuç uydurmuyoruz.</h3>
                <p className="mt-2 text-sm text-muted">{resp.message}</p>
                <div className="mt-5 rounded-2xl border border-line p-4">
                  <div className="eyebrow">Taslak pasaport · ölçülebilen alanlar</div>
                  <dl className="mt-3 grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 text-sm">
                    <dt className="text-muted">Giriş türü</dt><dd>{MODES.find((m) => m.id === mode)!.label}</dd>
                    {file && <><dt className="text-muted">Dosya</dt><dd className="truncate">{file.name} · {fmtBytes(file.size)}</dd></>}
                    {img && <><dt className="text-muted">Çözünürlük</dt><dd>{img.width}×{img.height}px</dd></>}
                    {pdf && <><dt className="text-muted">Sayfa</dt><dd>{pdf.pages ?? 'okunamadı'}</dd></>}
                    {mode === 'text' && <><dt className="text-muted">Ön tarama</dt><dd>{keywords.length ? keywords.join(', ') : 'eşleşme yok'}</dd></>}
                    <dt className="text-muted">Malzeme türü</dt><dd className="text-amber">Bilinmiyor · AI gerekli</dd>
                    <dt className="text-muted">Bileşim</dt><dd className="text-amber">Bilinmiyor · AI / laboratuvar gerekli</dd>
                    <dt className="text-muted">Kullanım alanları</dt><dd className="text-amber">Bilinmiyor · Transform AI</dd>
                  </dl>
                </div>
                <div className="mt-4 flex items-start gap-2 text-xs text-muted"><Info size={14} className="mt-0.5 shrink-0" /> Faz 2'de: multimodal görüntü modeli, OCR ile rapor okuma ve LLM tabanlı şema doldurma bu hatta bağlanacak.</div>
                <button onClick={showDemo} className="mt-5 btn-ghost !py-2.5 !text-sm"><Sparkles size={15} className="text-lime" /> Tamamlanmış bir pasaport nasıl görünür?</button>
              </motion.div>
            ) : (
              <motion.div key="how" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
                <div className="eyebrow">Pasaport nasıl oluşur?</div>
                <ol className="mt-5 space-y-5">
                  {[
                    ['Tanımla', 'Fotoğraf, rapor veya metin; birden fazla kaynak birlikte kullanılabilir.'],
                    ['Ölç', 'Dosyadan ölçülebilen her şey çıkarılır; bilinmeyen alanlar açıkça işaretlenir.'],
                    ['Doğrula', 'Laboratuvar, saha veya tedarikçi beyanıyla her alanın güven düzeyi belirlenir.'],
                    ['Döngüye kat', 'Pasaport Match AI ve Loop Discovery AI tarafından şehir grafına bağlanır.'],
                  ].map(([t, d], i) => (
                    <li key={t} className="flex gap-4">
                      <span className="font-mono text-xs text-lime w-6 pt-1">0{i + 1}</span>
                      <div><div className="font-display text-lg">{t}</div><div className="text-sm text-muted">{d}</div></div>
                    </li>
                  ))}
                </ol>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>

      <div ref={resultRef} className="scroll-mt-24">
        <AnimatePresence>
          {stage === 'demo' && demo && (
            <motion.div initial={{ opacity: 0, y: 30, filter: 'blur(6px)' }} animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }} exit={{ opacity: 0 }} transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1] }}>
              <div className="mb-3 flex flex-wrap items-center gap-2 text-sm">
                <span className="chip text-lime border-lime/40 bg-lime/10"><Sparkles size={12} /> HAZIR DEMO ÖRNEĞİ</span>
                <span className="text-muted">Bu pasaport, yüklediğiniz bir dosyanın analiz sonucu değildir; Faz 2 çıktısının şablonunu gösterir.</span>
              </div>
              <PassportCard p={demo} />
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  )
}

function ScanOverlay({ active }: { active: boolean }) {
  if (!active) return null
  const pts = [[22, 30], [64, 22], [48, 58], [30, 72], [76, 66], [58, 40]]
  return (
    <div className="absolute inset-0 pointer-events-none">
      <div className="absolute inset-0 bg-[linear-gradient(transparent_49%,#FF5A2A10_50%,transparent_51%)] bg-[length:100%_8px]" />
      <div className="scanline" />
      {pts.map(([x, y], i) => (
        <motion.span key={i} initial={{ scale: 0, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ delay: 0.3 + i * 0.3 }} className="absolute" style={{ left: `${x}%`, top: `${y}%` }}>
          <span className="block w-3 h-3 -ml-1.5 -mt-1.5 rounded-full border-2 border-lime" />
          <span className="absolute left-3 -top-2 font-mono text-[9px] text-lime whitespace-nowrap bg-obsidian/70 px-1 rounded">P{i + 1}</span>
        </motion.span>
      ))}
    </div>
  )
}

function DataParticles() {
  return (
    <div className="relative h-36 mt-8" aria-hidden>
      {Array.from({ length: 24 }, (_, i) => (
        <motion.span
          key={i}
          className="absolute w-1.5 h-1.5 rounded-full bg-lime"
          initial={{ x: 0, y: 60, opacity: 0 }}
          animate={{ x: [0, 40 + (i % 6) * 50], y: [60, 10 + ((i * 37) % 110)], opacity: [0, 1, 0] }}
          transition={{ duration: 1.6, delay: i * 0.1, repeat: Infinity, ease: 'easeOut' }}
        />
      ))}
    </div>
  )
}
