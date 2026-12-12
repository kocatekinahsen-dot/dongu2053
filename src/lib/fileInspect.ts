/**
 * Tarayıcıda yapılan GERÇEK dosya ön incelemesi.
 * Bu fonksiyonlar malzemeyi "tanımaz"; yalnızca dosyadan ölçülebilen
 * teknik özellikleri çıkarır (boyut, baskın renkler, PDF sayfa sayısı).
 * Malzeme tanıma Faz 2'de Waste Passport AI tarafından yapılacaktır.
 */

export interface ImageInspection {
  width: number
  height: number
  palette: { hex: string; share: number }[]
  brightness: number
}

export async function inspectImage(url: string): Promise<ImageInspection> {
  const img = await new Promise<HTMLImageElement>((res, rej) => {
    const i = new Image()
    i.onload = () => res(i)
    i.onerror = rej
    i.src = url
  })
  const S = 48
  const c = document.createElement('canvas')
  c.width = S
  c.height = S
  const ctx = c.getContext('2d', { willReadFrequently: true })!
  ctx.drawImage(img, 0, 0, S, S)
  const { data } = ctx.getImageData(0, 0, S, S)
  const buckets = new Map<string, { r: number; g: number; b: number; n: number }>()
  let lum = 0
  for (let i = 0; i < data.length; i += 4) {
    const r = data[i]
    const g = data[i + 1]
    const b = data[i + 2]
    lum += 0.2126 * r + 0.7152 * g + 0.0722 * b
    const key = `${r >> 5}-${g >> 5}-${b >> 5}`
    const e = buckets.get(key) ?? { r: 0, g: 0, b: 0, n: 0 }
    e.r += r
    e.g += g
    e.b += b
    e.n++
    buckets.set(key, e)
  }
  const total = S * S
  const palette = [...buckets.values()]
    .sort((a, b) => b.n - a.n)
    .slice(0, 5)
    .map((e) => {
      const h = (v: number) => Math.round(v / e.n).toString(16).padStart(2, '0')
      return { hex: `#${h(e.r)}${h(e.g)}${h(e.b)}`, share: e.n / total }
    })
  return { width: img.naturalWidth, height: img.naturalHeight, palette, brightness: lum / total / 255 }
}

export interface PdfInspection {
  version: string | null
  pages: number | null
  hasText: boolean
}

export async function inspectPdf(file: File): Promise<PdfInspection> {
  const buf = await file.slice(0, Math.min(file.size, 8 * 1024 * 1024)).arrayBuffer()
  const s = new TextDecoder('latin1').decode(buf)
  const version = s.match(/%PDF-(\d\.\d)/)?.[1] ?? null
  const pageMatches = s.match(/\/Type\s*\/Page(?!s)/g)
  const countMatch = [...s.matchAll(/\/Type\s*\/Pages[\s\S]{0,200}?\/Count\s+(\d+)/g)].map((m) => +m[1])
  const pages = countMatch.length ? Math.max(...countMatch) : pageMatches ? pageMatches.length : null
  return { version, pages, hasText: /\/Font\b/.test(s) }
}

/** Kural tabanlı anahtar kelime ön taraması — yapay zekâ değildir. */
const KEYWORDS: [RegExp, string][] = [
  [/telve|kahve/i, 'kahve / organik'],
  [/yağ|kızartma/i, 'atık yağ'],
  [/cüruf|curuf/i, 'cüruf / endüstriyel'],
  [/talaş|hurda|metal|çelik|celik/i, 'metal'],
  [/kumaş|tekstil|giysi|kıyafet/i, 'tekstil'],
  [/bilgisayar|elektronik|telefon|kablo/i, 'elektronik'],
  [/palet|ahşap|tahta/i, 'ahşap'],
  [/plastik|ambalaj|pet/i, 'plastik / ambalaj'],
  [/\d+\s*(kg|ton|t|lt|litre|adet)/i, 'miktar beyanı var'],
]
export function scanText(text: string): string[] {
  return KEYWORDS.filter(([re]) => re.test(text)).map(([, l]) => l)
}

export const fmtBytes = (n: number) => (n > 1048576 ? `${(n / 1048576).toFixed(2)} MB` : `${(n / 1024).toFixed(1)} KB`)
