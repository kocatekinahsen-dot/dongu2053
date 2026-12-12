import type { Neighborhood, WastePassport } from '../domain/types'
import { SIM } from './cityGraph'

/** HAZIR DEMO ÖRNEĞİ — yüklenen bir dosyanın analiz sonucu değildir. */
export const DEMO_PASSPORT: WastePassport = {
  id: 'DP-KRB-2026-0412-CF',
  title: 'Kahve Telvesi — Kafe Kümesi (Merkez)',
  imageHint: 'coffee',
  materialType: 'Kullanılmış kahve telvesi (espresso / filtre karışık)',
  category: 'organic',
  quantity: 9,
  unit: 'ton / ay',
  source: { organizationLabel: 'Kafe kümesi — 45 işletme (temsili)', district: 'Merkez · 100. Yıl', frequency: 'Günlük üretim, haftada 3 toplama' },
  composition: [
    { component: 'Nem', share: '%55–65', method: 'Literatür aralığı', status: 'literature' },
    { component: 'Selüloz + hemiselüloz', share: '%40–50 (kuru)', method: 'Literatür aralığı', status: 'literature' },
    { component: 'Lipit (yağ)', share: '%10–15 (kuru)', method: 'Laboratuvar raporu bekleniyor', status: 'hypothesis' },
    { component: 'Kafein kalıntısı', share: 'Bilinmiyor', method: 'Ölçülmedi', status: 'hypothesis' },
  ],
  potentialUses: [
    { use: 'Mantar yetiştirme substratı', fit: 'high', note: 'Taze telve, 24 saat içinde aşılama' },
    { use: 'Kompost katkısı', fit: 'high', note: 'C/N dengesi için kuru materyalle karıştırma' },
    { use: 'Biyokompozit dolgu', fit: 'medium', note: 'Kurutma maliyeti belirleyici' },
    { use: 'Yağ ekstraksiyonu (biyoyakıt)', fit: 'low', note: 'Ölçek ekonomisi henüz yetersiz' },
  ],
  verification: [
    { label: 'Fotoğraf ile malzeme tanımı', status: 'ok' },
    { label: 'Miktar beyanı (tedarikçi)', status: 'ok' },
    { label: 'Laboratuvar nem/yağ analizi', status: 'pending' },
    { label: 'Mikrobiyolojik test', status: 'missing' },
  ],
  unknowns: ['Kesin yağ oranı', 'Plastik kapsül / filtre kâğıdı karışma oranı', 'Mevsimsel miktar değişimi'],
  compliance: [
    { rule: 'Hayvansal yan ürün içermez', status: 'ok' },
    { rule: 'Atık kodu sınıflandırması', status: 'pending' },
    { rule: 'Lisanslı taşıma gereksinimi', status: 'missing' },
  ],
  provenance: { kind: 'demo', source: 'DÖNGÜ2053 hazır demo pasaportu', note: 'Bu kart gerçek bir AI analizinin çıktısı değildir.' },
  createdAt: '2026-12-01',
}

/** Mahalle Döngü Ligi — SİMÜLASYON skorları (0–100). Gerçek performans verisi değildir. */
export const NEIGHBORHOODS: Neighborhood[] = [
  { id: 'n1', name: '100. Yıl', prevention: 72, reuse: 64, verifiedRecovery: 41 },
  { id: 'n2', name: 'Bayır', prevention: 58, reuse: 71, verifiedRecovery: 36 },
  { id: 'n3', name: 'Kartaltepe', prevention: 66, reuse: 52, verifiedRecovery: 48 },
  { id: 'n4', name: 'Ergenekon', prevention: 49, reuse: 60, verifiedRecovery: 29 },
  { id: 'n5', name: 'Hürriyet', prevention: 61, reuse: 45, verifiedRecovery: 33 },
  { id: 'n6', name: 'Cumhuriyet', prevention: 54, reuse: 57, verifiedRecovery: 38 },
]
export const NEIGHBORHOOD_PROVENANCE = SIM

/** Son kaynak hareketleri — simülasyon akışı */
export const RECENT_EVENTS = [
  { t: '09:12', text: 'Kafe kümesi → Mantar üreticisi', detail: '320 kg kahve telvesi eşleşti', cat: 'organic' as const },
  { t: '10:40', text: 'Okul → Geri kazanım', detail: '14 arızalı cihaz toplama talebi', cat: 'electronic' as const },
  { t: '11:05', text: 'Metal atölye → Geri kazanım', detail: '1,8 t talaş rezervasyonu', cat: 'metal' as const },
  { t: '13:22', text: 'Otel → Tekstil atölyesi', detail: '240 kg çarşaf ayrıştırmada', cat: 'textile' as const },
  { t: '15:47', text: 'Demir-çelik → İnşaat', detail: 'Cüruf agregası test numunesi', cat: 'industrial' as const },
]

/** 12 aylık döngüye kazandırılan kaynak — simülasyon serisi (ton) */
export const MONTHLY_SERIES = [
  { m: 'Oca', tons: 310 }, { m: 'Şub', tons: 335 }, { m: 'Mar', tons: 362 }, { m: 'Nis', tons: 401 },
  { m: 'May', tons: 455 }, { m: 'Haz', tons: 498 }, { m: 'Tem', tons: 512 }, { m: 'Ağu', tons: 540 },
  { m: 'Eyl', tons: 589 }, { m: 'Eki', tons: 633 }, { m: 'Kas', tons: 671 }, { m: 'Ara', tons: 702 },
]

export const NOTIFICATIONS = [
  { id: 1, title: 'Yeni döngü adayı', body: 'Otel → Tekstil → Girişimci → Otel döngüsü keşfedildi.', time: '4 dk' },
  { id: 2, title: 'Doğrulama bekleniyor', body: 'Kahve telvesi pasaportu için laboratuvar raporu eksik.', time: '1 sa' },
  { id: 3, title: 'Rezervasyon talebi', body: 'Kompost tesisi Mart ayı için 20 t organik kaynak istiyor.', time: '3 sa' },
]
