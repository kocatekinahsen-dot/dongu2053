# DÖNGÜ2053 · LOOP2053 — Faz 02: Veri Temeli ve Backend

> Karabük'te hiçbir şey çöp değil.

Yapay zekâ destekli kentsel ve endüstriyel döngüsel ekonomi platformunun ilk aşaması.
GENÇLİK 2053 Yapay Zekâ ve İnovasyon Hackathonu için geliştirilmiştir.

## Çalıştırma

```bash
npm install
npm run dev        # http://localhost:5173
npm test           # Vitest — algoritma ve veri bütünlüğü testleri
npm run build      # tsc + vite production build
```

Ortam değişkeni `VITE_API_BASE` tanımlanırsa servis katmanı mock yerine HTTP (FastAPI) moduna geçer.

### Backend ile birlikte (yerel)

```bash
cd backend
pip install -r requirements.txt
python -m app.cli setup                      # şema (Alembic) + bilgi tabanı + pilot simülasyon verisi
python -m uvicorn app.main:app --port 8000   # Swagger: http://localhost:8000/docs
# ikinci terminalde, proje kökünde:
VITE_API_BASE=http://localhost:8000 npm run dev
```

Ayrıntılar: [backend/README.md](backend/README.md).

### Veri modları (ekranın sol altında her zaman görünür)

| Mod | Ne zaman | Veri |
|---|---|---|
| **Demo modu** | `VITE_API_BASE` tanımlı değil (Vercel varsayılanı) | Tarayıcıdaki yerel demo grafı |
| **Canlı API** | `VITE_API_BASE` tanımlı ve backend yanıt veriyor | Backend'in Karabük pilot ağı (kuruluşlar yine SİMÜLASYON) |
| **Demo modu (bağlantı yok)** | `VITE_API_BASE` tanımlı ama backend'e ulaşılamıyor | Yerel demoya geçilir; hata mesajıyla birlikte açıkça bildirilir |

### Canlı ortam (Vercel)

Vercel yalnızca statik frontend'i yayınlar; **Python backend Vercel'de çalışmaz ve şu an hiçbir yerde canlı değildir.**
Canlı sitede `VITE_API_BASE` tanımlı olmadığı sürece site Demo modunda çalışır — build kırılmaz.
Backend'i canlıya almak için bir Python sunucusuna (ör. `backend/Dockerfile` ile Render / Fly.io / Railway)
dağıtıp Vercel'de `VITE_API_BASE=https://<backend-adresi>` tanımlayın ve backend'de
`DONGU_CORS_ORIGINS` listesine Vercel alan adını ekleyin.

## Sayfalar

Ana menü beş seçenektir; sidebar yoktur.

| Yol | İçerik |
|---|---|
| `/` | Ana sayfa (4 bölüm): Karabük Konveyörü (3D) açılışı, 3 adım, etkileşimli malzeme döngüsü, 2053 vizyonu |
| `/kaynak` | Kaynak Ekle — "Elinde ne var?": fotoğraf / yaz / belge; nerede, nasıl, kim kullanır; teknik pasaport açılır kısımda |
| `/donguler` | Döngüleri Keşfet — büyük ağ sahnesi; düğme gerçek Johnson algoritmasını çalıştırır, döngü animasyonla oluşur; gelişmiş ayrıntılar (istatistik, filtre, 3B) kapalı kısımda |
| `/topluluk` | Yollar (okul, hane, gençlik), mahalle döngü ligi, kanıt bekleyen bağlantılar (Ar-Ge soruları) |
| `/pano` | Şehir Panosu — sade: üç sayı, tek grafik, kanıt durumu |
| `/rol` | Rol seçimi; vatandaş/işletme → `/kaynak`, okul → `/topluluk`, sanayi/belediye/girişimci → çalışma alanı |
| `/calisma-alani` | Kurumsal çalışma alanı: kontrol merkezi, akışlar, pasaport, döngü laboratuvarı, modül kataloğu (eski `/app/*` adresleri buraya yönlenir) |

## Tasarım dili — "Karabük Konveyörü"

Kireç kâğıdı (#ECE7DE), döküm siyahı (#14120F), tek vurgu rengi zincifre (#D63B16 / koyu yüzeyde #FF5A2A); yazı tipleri Big Shoulders (afiş), Instrument Serif italik, IBM Plex Sans/Mono. Köşeler 2–3px. Veri görselleri yalnızca koyu "demir plaka" yüzeylerde; kategori renkleri bu yüzey için doğrulanmıştır.

## Mimari

```
src/
  domain/      Tipler (User, Organization, Material, WastePassport, ResourceFlow, CircularLoop, DataProvenance…)
  data/        Merkezi mock veri katmanı (temsili Karabük şehir grafı, demo pasaport)
  engine/      UI'dan bağımsız hesaplama: cycles.ts (Tarjan + Johnson), loops.ts (skorlama), impact.ts, kpis.ts
  services/    api.ts — MockService / HttpService (FastAPI), React hook'ları
  store/       useCityData — şehir verisi deposu (live / demo / fallback durumları)
  modules/     registry.ts — tüm modüller, menü, durum (aktif/prototip/geliştirme), uç noktalar
  components/  brand · three (LivingLoop, LoopLab3D, SVG fallback) · landing · app · charts · ui
  pages/       Landing, RoleSelect, app/*
backend/       FastAPI + SQLAlchemy + Alembic + NetworkX — bkz. backend/README.md
```

Döngü keşfi (Tarjan + Johnson) tarayıcıdaki TypeScript motorunda kalır. Canlı API modunda motor,
backend'in arz-talep eşleştirmesiyle ürettiği kuruluş-akış grafını (`GET /api/v1/city-graph`) kullanır.
Malzeme dönüşüm grafı (`GET /api/v1/knowledge-graph`) bundan ayrıdır.

### Veri dürüstlüğü
Her sayı bir `ProvenanceKind` rozeti taşır: `GERÇEK VERİ`, `SİMÜLASYON`, `HESAPLANAN`, `DEMO ÖRNEĞİ`, `VARSAYIM`,
`KULLANICI BEYANI`, `AI ÇIKARIMI`, `BİLİNMİYOR`. Backend'in 7 düzeyli köken sistemiyle (VERIFIED … UNKNOWN) eşleşir;
hesaplanan değerler girdilerinin en zayıf kökenini (`effectiveStatus`) taşır.
Gerçek kuruluşlara miktar atanmaz; düğümler sektör arketipleridir. Karbon katsayıları gösterim amaçlıdır.
Yüklenen dosyalar için sahte AI sonucu üretilmez.
