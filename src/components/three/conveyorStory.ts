/** Konveyör üzerindeki malzeme biçimleri ve dönüşüm zincirleri. */
export type FormKind = 'telve' | 'mantar' | 'toprak' | 'filiz' | 'fincan' | 'hurda' | 'kutuk' | 'profil' | 'kumas' | 'iplik'

export const FORM_LABEL: Record<FormKind, string> = {
  telve: 'Kahve telvesi',
  mantar: 'Mantar',
  toprak: 'Kompost',
  filiz: 'Fide',
  fincan: 'Kafe ürünü',
  hurda: 'Hurda metal',
  kutuk: 'Çelik kütük',
  profil: 'Çelik profil',
  kumas: 'Eski çarşaf',
  iplik: 'Geri kazanılmış iplik',
}

export const CHAINS: Record<'organik' | 'metal' | 'tekstil', FormKind[]> = {
  organik: ['telve', 'mantar', 'toprak', 'filiz', 'fincan'],
  metal: ['hurda', 'kutuk', 'profil'],
  tekstil: ['kumas', 'iplik'],
}

/** Dönüşüm anında gösterilen kısa cümle: kim, neyi, neye çevirir. */
export const TRANSITION_TEXT: Record<string, { who: string; text: string }> = {
  'telve>mantar': { who: 'Kafe → Mantar üreticisi', text: 'Telve, mantarın yetiştirme ortamı olur.' },
  'mantar>toprak': { who: 'Mantar üreticisi → Kompost tesisi', text: 'Hasattan kalan ortam, toprağa döner.' },
  'toprak>filiz': { who: 'Kompost tesisi → Çiftçi', text: 'Kompost, yeni bir fideyi besler.' },
  'filiz>fincan': { who: 'Çiftçi → Kafe', text: 'Ürün, telvenin geldiği kafeye geri gelir.' },
  'fincan>telve': { who: 'Kafe', text: 'Ve döngü yeniden başlar.' },
  'hurda>kutuk': { who: 'Geri kazanım → Çelik üretimi', text: 'Hurda, yeniden dökülür.' },
  'kutuk>profil': { who: 'Çelik üretimi → Metal atölyesi', text: 'Kütük, bir yapının taşıyıcısı olur.' },
  'profil>hurda': { who: 'İnşaat → Geri kazanım', text: 'Ömrünü tamamlayan profil hatta geri döner.' },
  'kumas>iplik': { who: 'Otel → Tekstil atölyesi', text: 'Eski çarşaf, ipliğe ayrışır.' },
  'iplik>kumas': { who: 'Tekstil → Genç girişimci', text: 'İplik, yeni bir kumaşa dönüşür.' },
}

export interface TransformEvent {
  serial: number
  from: FormKind
  to: FormKind
}
