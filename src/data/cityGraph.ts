import type { DataProvenance, Material, Organization, ResourceFlow } from '../domain/types'

/**
 * Karabük pilot senaryosu — TEMSİLİ ŞEHİR GRAFI
 * ------------------------------------------------------------------
 * Düğümler gerçek şirketleri DEĞİL, sektör arketiplerini / kümelerini temsil eder.
 * Miktarlar senaryo üretimidir; hiçbir gerçek kuruluşa atfedilmez.
 */

export const SIM: DataProvenance = {
  kind: 'simulation',
  source: 'DÖNGÜ2053 Karabük pilot senaryosu v0.1',
  note: 'Temsili sektör kümeleri; gerçek kuruluş verisi değildir.',
  updatedAt: '2026-12-01',
}

const org = (o: Omit<Organization, 'provenance'>): Organization => ({ ...o, provenance: SIM })

export const ORGANIZATIONS: Organization[] = [
  org({ id: 'citizens', name: 'Haneler & Vatandaşlar', shortName: 'Vatandaşlar', sector: 'citizen', representsCount: 1200,
    description: 'Mahallelerdeki gönüllü haneler. Atık yağ, giysi ve kullanılabilir eşya kaynağı.',
    provides: ['Atık bitkisel yağ', 'Kullanılmış giysi', 'Kullanılabilir bilgisayar', 'Evsel organik atık'], needs: ['Tamir edilmiş cihaz', 'Sosyal destek'],
    layout: { x: 0.12, y: 0.5 } }),
  org({ id: 'cafes', name: 'Kafeler & Restoranlar', shortName: 'Kafeler', sector: 'cafe', representsCount: 45,
    description: 'Merkez ve üniversite çevresindeki kafe/restoran kümesi.',
    provides: ['Kahve telvesi', 'Atık bitkisel yağ'], needs: ['Taze tarım ürünü'],
    layout: { x: 0.36, y: 0.16 } }),
  org({ id: 'hotels', name: 'Oteller & Konaklama', shortName: 'Oteller', sector: 'hotel', representsCount: 12,
    description: 'Safranbolu hattındaki konaklama tesisleri (temsili).',
    provides: ['Gıda atığı', 'Eski çarşaf & havlu'], needs: ['Taze ürün', 'Geri dönüştürülmüş tekstil'],
    layout: { x: 0.58, y: 0.1 } }),
  org({ id: 'steel', name: 'Demir-Çelik Üretimi (temsili)', shortName: 'Demir-Çelik', sector: 'factory',
    description: 'Şehrin sanayi omurgasını temsil eden ağır sanayi arketipi. Gerçek bir tesisin verisi değildir.',
    provides: ['Cüruf', 'Atık ısı', 'Çelik sac'], needs: ['Hurda metal'],
    layout: { x: 0.8, y: 0.72 } }),
  org({ id: 'metalworks', name: 'Metal İşleme Atölyeleri', shortName: 'Metal Atölye', sector: 'factory', representsCount: 30,
    description: 'OSB içindeki küçük ve orta ölçekli metal işleme atölyeleri.',
    provides: ['Metal talaşı'], needs: ['Çelik sac'],
    layout: { x: 0.94, y: 0.46 } }),
  org({ id: 'schools', name: 'Okullar', shortName: 'Okullar', sector: 'school', representsCount: 60,
    description: 'İlk ve ortaöğretim kurumları.',
    provides: ['Arızalı elektronik', 'Kantin organik atığı'], needs: ['Kullanılabilir bilgisayar', 'Taze ürün'],
    layout: { x: 0.24, y: 0.82 } }),
  org({ id: 'farmers', name: 'Çiftçi Kooperatifi', shortName: 'Çiftçiler', sector: 'farm', representsCount: 80,
    description: 'Eflani, Ovacık ve Yenice hattındaki üreticiler (temsili küme).',
    provides: ['Taze tarım ürünü'], needs: ['Kompost', 'Atık ısı (sera)'],
    layout: { x: 0.5, y: 0.52 } }),
  org({ id: 'recycling', name: 'Geri Kazanım Tesisi', shortName: 'Geri Kazanım', sector: 'recycling',
    description: 'Metal ve elektronik ayrıştırma tesisi.',
    provides: ['Hurda metal', 'Elektronik bileşen'], needs: ['Metal talaşı', 'Arızalı elektronik', 'İnşaat hurdası'],
    layout: { x: 0.62, y: 0.9 } }),
  org({ id: 'compost', name: 'Kompost Tesisi', shortName: 'Kompost', sector: 'recycling',
    description: 'Organik atıkları kontrollü kompostlaştıran tesis.',
    provides: ['Kompost'], needs: ['Kullanılmış yetiştirme ortamı', 'Gıda atığı', 'Park/bahçe atığı'],
    layout: { x: 0.36, y: 0.62 } }),
  org({ id: 'mushroom', name: 'Mantar Üreticisi', shortName: 'Mantar', sector: 'producer',
    description: 'Kahve telvesi bazlı substratta istiridye mantarı üretimi.',
    provides: ['Kullanılmış yetiştirme ortamı', 'Mantar'], needs: ['Kahve telvesi'],
    layout: { x: 0.2, y: 0.28 } }),
  org({ id: 'biodiesel', name: 'Biyodizel Üreticisi', shortName: 'Biyodizel', sector: 'producer',
    description: 'Atık bitkisel yağdan lisanslı biyodizel üretimi.',
    provides: ['Biyodizel'], needs: ['Atık bitkisel yağ'],
    layout: { x: 0.06, y: 0.14 } }),
  org({ id: 'municipality', name: 'Belediye Toplama Hizmetleri', shortName: 'Belediye', sector: 'municipality',
    description: 'Toplama filosu, parklar ve kamu alanları.',
    provides: ['Park/bahçe atığı', 'Evsel organik atık'], needs: ['Biyodizel', 'Kompost'],
    layout: { x: 0.04, y: 0.78 } }),
  org({ id: 'textile', name: 'Tekstil Atölyeleri', shortName: 'Tekstil', sector: 'factory', representsCount: 15,
    description: 'Konfeksiyon ve onarım atölyeleri.',
    provides: ['Tekstil kırpıntısı'], needs: ['Kullanılmış giysi', 'Eski çarşaf & havlu'],
    layout: { x: 0.78, y: 0.24 } }),
  org({ id: 'entrepreneurs', name: 'Genç Girişimciler', shortName: 'Girişimciler', sector: 'entrepreneur', representsCount: 18,
    description: 'Upcycling, tamir ve malzeme girişimleri.',
    provides: ['Geri dönüştürülmüş tekstil', 'Tamir edilmiş cihaz'], needs: ['Tekstil kırpıntısı', 'Elektronik bileşen'],
    layout: { x: 0.7, y: 0.42 } }),
  org({ id: 'university', name: 'Üniversite Ar-Ge Laboratuvarları', shortName: 'Üniversite', sector: 'university',
    description: 'Malzeme analizi ve yeni dönüşüm süreçleri araştırması.',
    provides: ['Cüruf agregası reçetesi'], needs: ['Cüruf numunesi'],
    layout: { x: 0.96, y: 0.9 } }),
  org({ id: 'construction', name: 'İnşaat & Altyapı', shortName: 'İnşaat', sector: 'factory', representsCount: 25,
    description: 'Yol, beton ve altyapı projeleri.',
    provides: ['İnşaat hurdası'], needs: ['Cüruf agregası'],
    layout: { x: 0.84, y: 0.96 } }),
]

export const MATERIALS: Material[] = [
  { id: 'coffee', name: 'Kahve telvesi', category: 'organic', unit: 'ton', unitValueTRY: 1800 },
  { id: 'substrate', name: 'Kullanılmış yetiştirme ortamı', category: 'organic', unit: 'ton', unitValueTRY: 900 },
  { id: 'compost', name: 'Kompost', category: 'organic', unit: 'ton', unitValueTRY: 2500 },
  { id: 'produce', name: 'Taze tarım ürünü', category: 'organic', unit: 'ton', unitValueTRY: 22000 },
  { id: 'foodwaste', name: 'Gıda atığı', category: 'organic', unit: 'ton', unitValueTRY: 400 },
  { id: 'oil', name: 'Atık bitkisel yağ', category: 'organic', unit: 'litre', unitValueTRY: 18 },
  { id: 'biodiesel', name: 'Biyodizel', category: 'industrial', unit: 'litre', unitValueTRY: 38 },
  { id: 'greenwaste', name: 'Park/bahçe atığı', category: 'organic', unit: 'ton', unitValueTRY: 300 },
  { id: 'household', name: 'Evsel organik atık', category: 'organic', unit: 'ton', unitValueTRY: 250 },
  { id: 'slag', name: 'Cüruf', category: 'industrial', unit: 'ton', unitValueTRY: 450 },
  { id: 'heat', name: 'Atık ısı', category: 'industrial', unit: 'MWh', unitValueTRY: 1200 },
  { id: 'steelsheet', name: 'Çelik sac', category: 'metal', unit: 'ton', unitValueTRY: 31000 },
  { id: 'swarf', name: 'Metal talaşı', category: 'metal', unit: 'ton', unitValueTRY: 9000 },
  { id: 'scrap', name: 'Hurda metal', category: 'metal', unit: 'ton', unitValueTRY: 11000 },
  { id: 'cscrap', name: 'İnşaat hurdası (metal)', category: 'metal', unit: 'ton', unitValueTRY: 7000 },
  { id: 'clothes', name: 'Kullanılmış giysi', category: 'textile', unit: 'ton', unitValueTRY: 6000 },
  { id: 'linen', name: 'Eski çarşaf & havlu', category: 'textile', unit: 'ton', unitValueTRY: 4000 },
  { id: 'scraps', name: 'Tekstil kırpıntısı', category: 'textile', unit: 'ton', unitValueTRY: 3500 },
  { id: 'upcycled', name: 'Geri dönüştürülmüş tekstil ürünü', category: 'textile', unit: 'adet', unitValueTRY: 160 },
  { id: 'pc', name: 'Kullanılabilir bilgisayar', category: 'electronic', unit: 'adet', unitValueTRY: 4500 },
  { id: 'ewaste', name: 'Arızalı elektronik', category: 'electronic', unit: 'ton', unitValueTRY: 14000 },
  { id: 'components', name: 'Elektronik bileşen', category: 'electronic', unit: 'kg', unitValueTRY: 90 },
  { id: 'repaired', name: 'Tamir edilmiş cihaz', category: 'electronic', unit: 'adet', unitValueTRY: 2500 },
  { id: 'slagsample', name: 'Cüruf numunesi', category: 'industrial', unit: 'ton', unitValueTRY: 450 },
  { id: 'aggregate', name: 'Cüruf agregası', category: 'industrial', unit: 'ton', unitValueTRY: 650 },
  { id: 'canteen', name: 'Kantin organik atığı', category: 'organic', unit: 'ton', unitValueTRY: 250 },
]

type FlowSeed = [id: string, from: string, to: string, material: string, qty: number, v: ResourceFlow['verification'], req: string[]]

const seeds: FlowSeed[] = [
  // Kahve döngüsü (imza hikâye)
  ['f1', 'cafes', 'mushroom', 'coffee', 9, 'verified', ['Günlük toplama (küf riski)', 'Yabancı madde ayrıştırma']],
  ['f2', 'mushroom', 'compost', 'substrate', 14, 'verified', ['Patojen kontrolü']],
  ['f3', 'compost', 'farmers', 'compost', 40, 'verified', ['Kompost olgunluk testi', 'Ağır metal analizi']],
  ['f4', 'farmers', 'cafes', 'produce', 6, 'verified', ['Gıda güvenliği sertifikası']],
  // Otel organik
  ['f5', 'hotels', 'compost', 'foodwaste', 22, 'verified', ['Ambalaj ayrıştırma']],
  ['f6', 'farmers', 'hotels', 'produce', 4, 'verified', ['Soğuk zincir']],
  // Atık yağ → biyodizel
  ['f7', 'cafes', 'biodiesel', 'oil', 5200, 'verified', ['Lisanslı toplayıcı', 'Su/tortu ayrıştırma']],
  ['f8', 'citizens', 'biodiesel', 'oil', 3100, 'verified', ['Toplama noktası ağı']],
  ['f9', 'biodiesel', 'municipality', 'biodiesel', 6800, 'literature', ['EN 14214 yakıt standardı', 'Araç uyumluluk testi']],
  ['f10', 'municipality', 'compost', 'greenwaste', 35, 'verified', ['Öğütme']],
  ['f11', 'compost', 'municipality', 'compost', 18, 'verified', ['Park kullanım standardı']],
  ['f12', 'citizens', 'municipality', 'household', 120, 'literature', ['Kaynağında ayrı toplama']],
  // Çelik – inşaat – geri kazanım
  ['f13', 'steel', 'construction', 'aggregate', 900, 'literature', ['Hacim genleşme testi', 'Sızma (liç) analizi']],
  ['f14', 'construction', 'recycling', 'cscrap', 60, 'verified', ['Saha ayrıştırma']],
  ['f15', 'recycling', 'steel', 'scrap', 140, 'verified', ['Kimyasal bileşim analizi', 'Radyasyon taraması']],
  ['f16', 'steel', 'metalworks', 'steelsheet', 300, 'verified', ['Kalite sertifikası']],
  ['f17', 'metalworks', 'recycling', 'swarf', 45, 'verified', ['Yağ arındırma']],
  ['f18', 'steel', 'farmers', 'heat', 650, 'hypothesis', ['Isı hattı fizibilitesi', 'Mesafe/ısı kaybı modeli']],
  ['f19', 'steel', 'university', 'slagsample', 2, 'verified', ['Numune protokolü']],
  ['f20', 'university', 'construction', 'aggregate', 1, 'hypothesis', ['Pilot uygulama', 'Standart uygunluğu']],
  // Tekstil döngüsü
  ['f21', 'citizens', 'textile', 'clothes', 8, 'verified', ['Hijyen ayrıştırma']],
  ['f22', 'hotels', 'textile', 'linen', 3, 'literature', ['Yıkama/dezenfeksiyon']],
  ['f23', 'textile', 'entrepreneurs', 'scraps', 5, 'literature', ['Lif türü sınıflandırma']],
  ['f24', 'entrepreneurs', 'hotels', 'upcycled', 900, 'hypothesis', ['Yangın dayanımı testi', 'Tasarım/ürün onayı']],
  // Elektronik döngüsü
  ['f25', 'citizens', 'schools', 'pc', 40, 'literature', ['Veri silme sertifikası', 'Donanım testi']],
  ['f26', 'schools', 'recycling', 'ewaste', 1.2, 'verified', ['Lisanslı AEEE toplayıcı']],
  ['f27', 'recycling', 'entrepreneurs', 'components', 300, 'hypothesis', ['Bileşen test protokolü']],
  ['f28', 'entrepreneurs', 'citizens', 'repaired', 70, 'literature', ['Garanti/güvenlik testi']],
  // Okul organik
  ['f29', 'schools', 'compost', 'canteen', 6, 'verified', ['Kaynağında ayrıştırma eğitimi']],
  ['f30', 'farmers', 'schools', 'produce', 3, 'literature', ['Okul beslenme yönetmeliği']],
]

export const FLOWS: ResourceFlow[] = seeds.map(([id, from, to, materialId, monthlyQuantity, verification, requirements]) => ({
  id, from, to, materialId, monthlyQuantity, verification, requirements, provenance: SIM,
}))

/* ------------------------------------------------------------------
 * Etkin şehir verisi (kayıt defteri)
 * Varsayılan: yukarıdaki yerel DEMO verisi. Backend bağlıysa
 * `registerCityData` ile API'den gelen pilot ağ yüklenir; arama
 * fonksiyonları ve döngü motoru her zaman etkin veriyi kullanır.
 * ------------------------------------------------------------------ */
export interface CityData {
  organizations: Organization[]
  flows: ResourceFlow[]
  materials: Material[]
}

const DEMO_DATA: CityData = { organizations: ORGANIZATIONS, flows: FLOWS, materials: MATERIALS }
let current: CityData = DEMO_DATA
let mIndex = new Map<string, Material>()
let oIndex = new Map<string, Organization>()

function reindex() {
  mIndex = new Map(current.materials.map((m) => [m.id, m]))
  oIndex = new Map(current.organizations.map((o) => [o.id, o]))
}
reindex()

export const demoCityData = (): CityData => DEMO_DATA
export const getCityData = (): CityData => current
export function registerCityData(d: CityData) {
  current = d
  reindex()
}

/** Demo kimliklerinin backend bilgi tabanındaki karşılıkları (yalnızca etkin veride yoksa kullanılır). */
const ALIASES: Record<string, string> = {
  slagsample: 'gbf_slag',
  slag: 'gbf_slag',
  aggregate: 'slag_aggregate',
  scraps: 'cotton_scraps',
  canteen: 'foodwaste',
  household: 'foodwaste',
}
export const resolveMaterialId = (id: string) => (mIndex.has(id) ? id : ALIASES[id] && mIndex.has(ALIASES[id]) ? ALIASES[id] : id)
export const hasMaterial = (id: string) => mIndex.has(resolveMaterialId(id))

export const materialById = (id: string) => {
  const m = mIndex.get(resolveMaterialId(id))
  if (!m) throw new Error(`Bilinmeyen malzeme: ${id}`)
  return m
}
export const orgById = (id: string) => {
  const o = oIndex.get(id)
  if (!o) throw new Error(`Bilinmeyen kuruluş: ${id}`)
  return o
}
export const flowCategory = (f: ResourceFlow) => materialById(f.materialId).category
