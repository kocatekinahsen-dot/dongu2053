import { Factory, GraduationCap, Landmark, Rocket, Store, Users, type LucideIcon } from 'lucide-react'
import type { UserRole } from './types'

export interface RoleDef {
  id: UserRole
  label: string
  Icon: LucideIcon
  tagline: string
  experience: 'simple' | 'analytic'
  features: string[]
}

export const ROLES: RoleDef[] = [
  { id: 'citizen', label: 'Vatandaş', Icon: Users, experience: 'simple', tagline: 'Elindekini değerlendir, mahallene katkını gör.', features: ['Fotoğrafla atık pasaportu', 'En yakın toplama noktası', 'Bağış ve tamir eşleşmesi', 'Mahalle Döngü Ligi'] },
  { id: 'business', label: 'İşletme / Esnaf', Icon: Store, experience: 'simple', tagline: 'Atığını gelire, ihtiyacını yerel kaynağa çevir.', features: ['Düzenli kaynak ilanı', 'Akıllı eşleştirme', 'Toplama takvimi', 'Etki raporu'] },
  { id: 'industry', label: 'Sanayi Kuruluşu', Icon: Factory, experience: 'analytic', tagline: 'Yan ürünlerini endüstriyel simbiyoza aç.', features: ['Laboratuvar raporlu pasaport', 'Gelecek arz tahmini', 'Kaynak rezervasyonu', 'Karbon ve ekonomik etki'] },
  { id: 'municipality', label: 'Belediye / OSB', Icon: Landmark, experience: 'analytic', tagline: 'Şehrin metabolizmasını yönet, yatırımı planla.', features: ['Şehir kontrol merkezi', 'Döngü keşfi', 'Eksik yatırım keşfi', '2053 Zaman Makinesi'] },
  { id: 'school', label: 'Okul', Icon: GraduationCap, experience: 'simple', tagline: 'Öğrencileri döngüsel ekonominin parçası yap.', features: ['Okul envanteri', 'Sınıf görevleri', 'Elektronik bağış eşleşmesi', 'Okul ligi'] },
  { id: 'entrepreneur', label: 'Girişimci', Icon: Rocket, experience: 'analytic', tagline: 'Şehrin değerlendirilemeyen kaynaklarında fırsat bul.', features: ['Gençlik Ar-Ge çağrıları', 'Eksik halka fırsatları', 'Hammadde eşleşmesi', 'Pilot ortaklık'] },
]
