import type { ResourceCategory, Sector, VerificationStatus } from './types'

/**
 * Kaynak kategorisi renkleri — koyu yüzey (#08130F) için dataviz
 * doğrulayıcısından geçirildi (lightness band, chroma, kontrast PASS).
 * Bitişik çiftlerde CVD ayrımı 6.0 (uyarı bandı) olduğundan her kategori
 * ayrıca çizgi deseni (dash) ve metin etiketiyle de kodlanır.
 */
export const CATEGORY_ORDER: ResourceCategory[] = ['organic', 'metal', 'industrial', 'textile', 'electronic']

export const CATEGORY_META: Record<
  ResourceCategory,
  { label: string; color: string; glow: string; dash: string; short: string }
> = {
  organic: { label: 'Organik', short: 'ORG', color: '#2EA864', glow: '#4FFFB0', dash: '' },
  metal: { label: 'Metal', short: 'MET', color: '#5A82E0', glow: '#9DB8FF', dash: '10 4' },
  industrial: { label: 'Endüstriyel', short: 'END', color: '#D48A1E', glow: '#F5B544', dash: '2 4' },
  textile: { label: 'Tekstil', short: 'TKS', color: '#B56AD6', glow: '#D9A2F2', dash: '6 3 2 3' },
  electronic: { label: 'Elektronik', short: 'ELK', color: '#14A6B5', glow: '#4DE6F5', dash: '14 3 2 3 2 3' },
}

export const SECTOR_META: Record<Sector, { label: string; plural: string }> = {
  citizen: { label: 'Vatandaş', plural: 'Vatandaşlar' },
  cafe: { label: 'Kafe / Restoran', plural: 'Kafeler' },
  hotel: { label: 'Otel', plural: 'Oteller' },
  factory: { label: 'Fabrika', plural: 'Fabrikalar' },
  school: { label: 'Okul', plural: 'Okullar' },
  farm: { label: 'Çiftçi', plural: 'Çiftçiler' },
  recycling: { label: 'Geri Kazanım', plural: 'Geri kazanım tesisleri' },
  entrepreneur: { label: 'Girişimci', plural: 'Girişimciler' },
  municipality: { label: 'Belediye', plural: 'Belediye' },
  university: { label: 'Üniversite', plural: 'Üniversite' },
  producer: { label: 'Üretici', plural: 'Üreticiler' },
}

export const VERIFICATION_META: Record<VerificationStatus, { label: string; weight: number; tone: string }> = {
  verified: { label: 'Saha doğrulamalı', weight: 0.95, tone: 'text-mint' },
  literature: { label: 'Literatürde örneği var', weight: 0.75, tone: 'text-cyan' },
  hypothesis: { label: 'Hipotez — test gerekli', weight: 0.45, tone: 'text-amber' },
}
