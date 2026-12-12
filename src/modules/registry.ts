import {
  Bot, Box, CalendarClock, Database, FlaskConical, GitMerge, GraduationCap, HeartHandshake, Hourglass, Infinity as InfinityIcon,
  Layers, LayoutDashboard, Leaf, Puzzle, ScanLine, Settings, Sparkles, TrendingUp, Trophy, Truck, Waves, type LucideIcon,
} from 'lucide-react'

export type ModuleStatus = 'live' | 'prototype' | 'planned'

export interface ModuleDef {
  id: string
  path: string
  label: string
  /** İngilizce AI motoru adı (varsa) */
  engine?: string
  icon: LucideIcon
  status: ModuleStatus
  summary: string
  capabilities?: string[]
  /** Gelecekte bağlanacak backend uç noktası */
  endpoint?: string
  dataModels?: string[]
}

export interface NavGroup {
  label: string
  items: ModuleDef[]
}

export const NAV: NavGroup[] = [
  {
    label: 'GENEL BAKIŞ',
    items: [
      { id: 'control', path: '/calisma-alani', label: 'Şehir Kontrol Merkezi', icon: LayoutDashboard, status: 'live', summary: 'Karabük kaynak metabolizmasının canlı görünümü.' },
      { id: 'flows', path: '/calisma-alani/akislar', label: 'Kaynak Akışları', icon: Waves, status: 'prototype', summary: 'Tüm kaynak akışlarının kategori ve doğrulama durumuna göre listesi.', endpoint: 'GET /api/v1/flows', dataModels: ['ResourceFlow', 'Material', 'DataProvenance'] },
    ],
  },
  {
    label: 'YAPAY ZEKÂ',
    items: [
      { id: 'passport', path: '/calisma-alani/pasaport', label: 'Atık Pasaportu', engine: 'Waste Passport AI', icon: ScanLine, status: 'live', summary: 'Fotoğraf, rapor ve metinden dijital atık pasaportu.' },
      { id: 'match', path: '/calisma-alani/eslestirme', label: 'Akıllı Eşleştirme', engine: 'Match AI', icon: GitMerge, status: 'planned', summary: 'Kaynakları teknik uygunluk, miktar, mesafe, maliyet ve süreklilik skoruyla alıcılarla eşleştirir.', capabilities: ['Çok kriterli eşleştirme skoru', 'Skor açıklaması (neden bu alıcı?)', 'Tedarik sürekliliği riski'], endpoint: 'POST /api/v1/match', dataModels: ['ResourceSupply', 'ResourceDemand', 'ResourceMatch'] },
      { id: 'loops', path: '/calisma-alani/dongu-kesfi', label: 'Döngü Keşfi', engine: 'Loop Discovery AI', icon: InfinityIcon, status: 'live', summary: 'Şehir grafında çok halkalı kaynak döngülerini keşfeder.' },
      { id: 'transform', path: '/calisma-alani/donusum', label: 'Dönüşüm Fırsatları', engine: 'Transform AI', icon: Sparkles, status: 'planned', summary: 'Bir malzemenin hangi ürün ve kaynaklara dönüşebileceğini araştırır.', capabilities: ['Literatür taraması (RAG)', 'Proses gereksinimleri', 'Teknoloji hazırlık seviyesi'], endpoint: 'POST /api/v1/transform', dataModels: ['TransformationProcess', 'Material'] },
    ],
  },
  {
    label: 'KAYNAK EKONOMİSİ',
    items: [
      { id: 'aggregate', path: '/calisma-alani/birlestirme', label: 'Kaynak Birleştirme', engine: 'Aggregate AI', icon: Layers, status: 'planned', summary: 'Küçük sağlayıcıları birleştirerek ekonomik olarak anlamlı ham madde arzı oluşturur.', capabilities: ['Kümeleme', 'Ortak toplama rotası', 'Minimum ekonomik parti hesabı'], endpoint: 'POST /api/v1/aggregate', dataModels: ['ResourceSupply', 'Organization'] },
      { id: 'future', path: '/calisma-alani/gelecek-arz', label: 'Gelecek Arz Tahmini', engine: 'Future Supply AI', icon: TrendingUp, status: 'planned', summary: 'Geçmiş veri ve üretim planlarından gelecekteki kaynak miktarlarını tahmin eder.', capabilities: ['Zaman serisi tahmini', 'Güven aralığı', 'Üretim planı entegrasyonu'], endpoint: 'GET /api/v1/forecast', dataModels: ['ResourceSupply'] },
      { id: 'reservation', path: '/calisma-alani/rezervasyon', label: 'Rezervasyonlar', engine: 'Resource Reservation', icon: CalendarClock, status: 'planned', summary: 'İşletmelerin gelecekte oluşacak kaynakları önceden rezerve etmesi.', endpoint: 'POST /api/v1/reservations', dataModels: ['Reservation'] },
      { id: 'carbon', path: '/calisma-alani/etki', label: 'Karbon ve Ekonomik Etki', engine: 'Carbon Intelligence', icon: Leaf, status: 'prototype', summary: 'Potansiyel karbon, ham madde, su ve maliyet tasarrufu — şu an gösterim katsayılarıyla.', capabilities: ['Doğrulanmış emisyon faktörü tablosu', 'Yaşam döngüsü (LCA) sınırları', 'Belirsizlik aralığı'], endpoint: 'POST /api/v1/impact', dataModels: ['EnvironmentalImpact', 'EconomicImpact'] },
      { id: 'route', path: '/calisma-alani/lojistik', label: 'Akıllı Lojistik', engine: 'Route AI', icon: Truck, status: 'planned', summary: 'Toplama ve taşıma rotalarını optimize eder.', capabilities: ['Araç rotalama (VRP)', 'Zaman pencereleri', 'Karbon-optimal rota'], endpoint: 'POST /api/v1/routes' },
    ],
  },
  {
    label: 'TOPLUM',
    items: [
      { id: 'league', path: '/calisma-alani/mahalle-ligi', label: 'Mahalle Döngü Ligi', icon: Trophy, status: 'prototype', summary: 'Mahallelerin önleme, yeniden kullanım ve doğrulanmış geri kazanım performansı.' },
      { id: 'schools', path: '/calisma-alani/okullar', label: 'Okullar', icon: GraduationCap, status: 'planned', summary: 'Öğrencileri ve okulları döngüsel ekonomiye dahil eder.', capabilities: ['Sınıf görevleri', 'Okul envanteri', 'Eğitim içerikleri'] },
      { id: 'social', path: '/calisma-alani/sosyal', label: 'Sosyal Dayanışma', engine: 'Social AI', icon: HeartHandshake, status: 'planned', summary: 'Kullanılabilir eşyaları tamir, bağış ve sosyal yardım seçenekleriyle eşleştirir.', endpoint: 'POST /api/v1/social-match' },
      { id: 'youth', path: '/calisma-alani/genclik-arge', label: 'Gençlik Ar-Ge', icon: FlaskConical, status: 'planned', summary: 'Değerlendirilemeyen kaynakları öğrencilere ve genç girişimcilere problem olarak sunar.', capabilities: ['Açık çağrılar', 'Problem kartları', 'Mentor eşleştirme'] },
    ],
  },
  {
    label: 'ŞEHİR VİZYONU',
    items: [
      { id: 'twin', path: '/calisma-alani/dijital-ikiz', label: 'Şehir Dijital İkizi', icon: Box, status: 'planned', summary: 'Karabük kaynak akışlarının üç boyutlu dijital ikizi.', capabilities: ['Coğrafi katman', 'Gerçek zamanlı akış', 'Senaryo karşılaştırma'] },
      { id: 'missing', path: '/calisma-alani/eksik-yatirim', label: 'Eksik Yatırım Keşfi', engine: 'Missing Link AI', icon: Puzzle, status: 'planned', summary: 'Değerlendirilemeyen kaynaklardan eksik tesis ve girişim fırsatlarını çıkarır.', endpoint: 'GET /api/v1/missing-links' },
      { id: 'timemachine', path: '/calisma-alani/2053', label: '2053 Zaman Makinesi', engine: 'Reverse AI', icon: Hourglass, status: 'planned', summary: 'Bugünkü kararların 2053 döngüsel ekonomi performansına olası etkileri.', capabilities: ['Senaryo simülasyonu', 'Hedeften geriye planlama', 'Yatırım yol haritası'] },
    ],
  },
  {
    label: 'SİSTEM',
    items: [
      { id: 'assistant', path: '/calisma-alani/asistan', label: 'AI Asistan', icon: Bot, status: 'planned', summary: 'Platform verisi üzerinde doğal dilde soru-cevap.', endpoint: 'POST /api/v1/assistant' },
      { id: 'sources', path: '/calisma-alani/veri-kaynaklari', label: 'Veri Kaynakları', icon: Database, status: 'prototype', summary: 'Platformdaki her verinin kaynağı ve türü (gerçek / simülasyon / hesaplanan / varsayım).' },
      { id: 'settings', path: '/calisma-alani/ayarlar', label: 'Ayarlar', icon: Settings, status: 'prototype', summary: 'Rol, görünüm ve performans tercihleri.' },
    ],
  },
]

export const ALL_MODULES = NAV.flatMap((g) => g.items)
export const moduleByPath = (path: string) => ALL_MODULES.find((m) => m.path === path)

export const STATUS_META: Record<ModuleStatus, { label: string; cls: string }> = {
  live: { label: 'Faz 1 · Aktif', cls: 'text-lime border-lime/30 bg-lime/10' },
  prototype: { label: 'Prototip', cls: 'text-cyan border-cyan/30 bg-cyan/10' },
  planned: { label: 'Geliştirme aşamasında', cls: 'text-amber border-amber/30 bg-amber/10' },
}
