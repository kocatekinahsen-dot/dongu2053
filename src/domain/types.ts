/**
 * DÖNGÜ2053 — Domain modelleri
 * ------------------------------------------------------------------
 * Bu dosya, gelecekte FastAPI backend'inin döndüreceği şemalarla
 * birebir eşleşecek şekilde tasarlanmıştır. Görsel bileşenler yalnızca
 * bu tiplere bağımlıdır; veri kaynağı (mock / API) servis katmanında değişir.
 */

/** Her verinin nereden geldiğini açıkça işaretleriz. */
export type ProvenanceKind =
  | 'real' // doğrulanmış gerçek veri (henüz yok)
  | 'simulation' // senaryo üretimi, temsili veri
  | 'computed' // simülasyon verisinden algoritmik olarak hesaplandı
  | 'demo' // hazır demo örneği (ör. örnek pasaport)
  | 'assumption' // gösterim amaçlı varsayım / katsayı
  | 'user' // kullanıcı beyanı (doğrulanmamış)
  | 'ai' // AI çıkarımı — asla otomatik doğrulanmış sayılmaz
  | 'unknown' // kökeni bilinmiyor

/** Backend'in 7 düzeyli köken sözlüğü (Faz 02) */
export type ProvenanceStatus = 'VERIFIED' | 'USER_PROVIDED' | 'AI_EXTRACTED' | 'CALCULATED' | 'SIMULATED' | 'ASSUMED' | 'UNKNOWN'

export interface DataProvenance {
  kind: ProvenanceKind
  source: string
  note?: string
  updatedAt?: string
  /** Backend köken düzeyi (varsa) */
  status?: ProvenanceStatus
  /** Hesaplanan verinin etkin güveni: girdilerinin en zayıfı (ör. CALCULATED ← SIMULATED = SIMULATED) */
  effectiveStatus?: ProvenanceStatus
  derivedFrom?: ProvenanceStatus[]
  sourceIds?: string[]
}

export type ResourceCategory = 'organic' | 'metal' | 'industrial' | 'textile' | 'electronic'

export type Sector =
  | 'citizen'
  | 'cafe'
  | 'hotel'
  | 'factory'
  | 'school'
  | 'farm'
  | 'recycling'
  | 'entrepreneur'
  | 'municipality'
  | 'university'
  | 'producer'

export type UserRole = 'citizen' | 'business' | 'industry' | 'municipality' | 'school' | 'entrepreneur'

export interface User {
  id: string
  name: string
  role: UserRole
  organizationId?: string
}

export interface Organization {
  id: string
  name: string
  shortName: string
  sector: Sector
  /** Temsili bir kümeyi mi (ör. 40 kafe) yoksa tekil bir aktörü mü temsil ediyor */
  representsCount?: number
  description: string
  provides: string[]
  needs: string[]
  /** Ağ görselleştirmesi için normalize koordinat (0..1) */
  layout: { x: number; y: number; z?: number }
  provenance: DataProvenance
}

export interface Material {
  id: string
  name: string
  category: ResourceCategory
  unit: 'ton' | 'kg' | 'litre' | 'adet' | 'MWh' | 'm3'
  /** Temsili birim değer (TL / birim) — varsayım */
  unitValueTRY: number
}

export type VerificationStatus = 'verified' | 'literature' | 'hypothesis'

/** Graf kenarı: bir kaynağın A'dan B'ye potansiyel/aktif akışı */
export interface ResourceFlow {
  id: string
  from: string
  to: string
  materialId: string
  /** Aylık temsili miktar */
  monthlyQuantity: number
  verification: VerificationStatus
  /** Akışın fiziksel olarak hayata geçmesi için gereken teknik koşullar */
  requirements: string[]
  provenance: DataProvenance
}

export interface ResourceSupply {
  id: string
  organizationId: string
  materialId: string
  quantity: number
  availableFrom: string
  recurring: boolean
}

export interface ResourceDemand {
  id: string
  organizationId: string
  materialId: string
  quantity: number
  neededBy: string
}

export interface ResourceMatch {
  id: string
  supplyId: string
  demandId: string
  score: number
  breakdown: { technical: number; quantity: number; distance: number; cost: number; continuity: number }
}

export interface EnvironmentalImpact {
  co2eTonsPerMonth: number
  rawMaterialTonsPerMonth: number
  waterM3PerMonth?: number
  provenance: DataProvenance
}

export interface EconomicImpact {
  valueTRYPerMonth: number
  provenance: DataProvenance
}

export interface CircularLoop {
  id: string
  /** Düğüm id'leri; ilk düğüm sonda tekrar edilmez */
  nodeIds: string[]
  flowIds: string[]
  stages: number
  categories: ResourceCategory[]
  economic: EconomicImpact
  environmental: EnvironmentalImpact
  /** 0..1 — kenarların doğrulama durumundan türetilen güven skoru */
  confidence: number
  requirements: string[]
  /** Graf döngüsü ≠ doğrulanmış fiziksel döngü */
  physicallyValidated: false
}

export interface TransformationProcess {
  id: string
  inputMaterialId: string
  outputMaterialId: string
  process: string
  verification: VerificationStatus
}

export interface Reservation {
  id: string
  organizationId: string
  materialId: string
  quantity: number
  window: { from: string; to: string }
  status: 'requested' | 'confirmed' | 'cancelled'
}

export interface WastePassport {
  id: string
  title: string
  imageHint: 'coffee' | 'slag' | 'textile' | 'ewaste'
  materialType: string
  category: ResourceCategory
  quantity: number
  unit: string
  source: { organizationLabel: string; district: string; frequency: string }
  composition: { component: string; share: string; method: string; status: VerificationStatus }[]
  potentialUses: { use: string; fit: 'high' | 'medium' | 'low'; note: string }[]
  verification: { label: string; status: 'ok' | 'pending' | 'missing' }[]
  unknowns: string[]
  compliance: { rule: string; status: 'ok' | 'pending' | 'missing' }[]
  provenance: DataProvenance
  createdAt: string
}

export interface Neighborhood {
  id: string
  name: string
  prevention: number
  reuse: number
  verifiedRecovery: number
}
