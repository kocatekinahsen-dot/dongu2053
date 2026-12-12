# DÖNGÜ2053 Backend — Faz 02: Veri Temeli

FastAPI + Pydantic + SQLAlchemy 2 + Alembic + NetworkX. Varsayılan veritabanı SQLite; URL değiştirilerek PostgreSQL'e geçilebilir.
Mikroservis yoktur; tek, modüler bir uygulamadır.

## Kurulum ve komutlar

```bash
cd backend
python -m venv .venv && . .venv/bin/activate      # Windows: .venv\Scripts\activate
pip install -r requirements.txt
cp .env.example .env                               # isteğe bağlı

python -m app.cli init        # veritabanı şeması (alembic upgrade head)
python -m app.cli seed        # bilgi tabanı + Karabük pilot (SİMÜLASYON) verisi — mevcut veriyi siler
python -m app.cli setup       # init + seed
python -m uvicorn app.main:app --reload --port 8000
python -m pytest              # testler

# Frontend sözleşme testi için şehir grafını dışa aktar:
python -m app.cli export-fixture ../src/engine/__fixtures__/pilot-city-graph.json
```

Swagger: <http://localhost:8000/docs> · ReDoc: <http://localhost:8000/redoc>

Docker (isteğe bağlı): `docker build -t dongu2053-api . && docker run -p 8000:8000 dongu2053-api`

### Ortam değişkenleri

| Değişken | Varsayılan | Açıklama |
|---|---|---|
| `DONGU_DATABASE_URL` | `sqlite:///backend/dongu2053.db` | PostgreSQL: `postgresql+psycopg://…` (sürücü ayrıca kurulmalı) |
| `DONGU_CORS_ORIGINS` | localhost:5173/5317/4173 + `https://dongu2053.vercel.app` | Virgülle ayrılmış liste. `*` yok sayılır |
| `DONGU_ENV` | `development` | |

CORS: yalnızca listelenen origin'ler, yalnızca `GET`/`POST`, kimlik bilgisi (cookie) yok, yalnızca `Content-Type` başlığı.

## Klasörler

```
app/
  main.py               FastAPI uygulaması, CORS, doğrulama hata biçimi
  cli.py                init / seed / setup / export-fixture
  core/config.py        ortam değişkenleri (gizli anahtar kodda yok)
  db/                   SQLAlchemy taban, oturum, tablolar (JSON sütunları SQLite+PostgreSQL uyumlu)
  domain/               enum'lar (köken, dönüşüm durumu, uyumluluk sonucu, birim) ve Pydantic şemaları
  knowledge/data/       sources.json · materials.json · transformations.json  (+ loader.py: doğrulama)
  seed/data/            pilot_karabuk.json (27 temsili kuruluş — tamamı SİMÜLASYON)
  repositories/         sorgu katmanı
  services/             provenance · units · compatibility · knowledge_graph (NetworkX) · city · statistics
  api/routes/           catalog (salt okunur) · exchanges (arz/talep, uyumluluk, şehir grafı) · ai (501)
alembic/                göçler (0001_initial_schema)
tests/                  pytest
```

## Uç noktalar (`/api/v1`)

| Yöntem | Yol | Not |
|---|---|---|
| GET | `/health` | DB durumu, seed durumu, modül durumları |
| GET | `/materials` | `q` (ad/takma ad; Türkçe İ/ı duyarsız), `category`, `kind`, `verification_status`, `full` |
| GET | `/materials/{id}` | Tüm alanlar + bilinmeyen alan listesi + giren/çıkan dönüşümler |
| GET | `/organizations` · `/organizations/{id}` | `q`, `org_type`, `material_id`; detayda arz/talep |
| GET | `/transformations` · `/transformations/{id}` | `input`, `output`, `status` |
| GET | `/knowledge-graph` | Malzeme dönüşüm grafı (kuruluş grafından ayrı) |
| GET | `/knowledge-graph/paths` | `source`, `target`, `max_depth`; yol başına en zayıf durum |
| GET/POST | `/supplies` · `/demands` | POST kaydı her zaman `USER_PROVIDED` olarak saklar |
| POST | `/compatibility/check` | Kayıtlı (`supply_id`/`demand_id`) veya satır içi tanım |
| GET | `/flows` · `/city-graph` | Arz-talep eşleştirmesinden üretilen kuruluş-akış grafı (frontend şeması) |
| GET | `/data-sources` · `/statistics` | Kaynaklar (+ inceleme derinliği, araştırma listesi), sayımlar |
| POST | `/passports/analyze` · `/matching/semantic` | **501 not-connected** — Faz 03. Gövde okunmaz, dosya kabul edilmez |

Hata biçimi: `{"detail": {"code": "...", "message": "..."}}` (404 `not_found`, 422 `validation_error` / `invalid_reference` / `invalid_unit`).

## Veri politikası

- **Kaynaklı iddia:** Malzeme teknik alanları `{text, source_ids}` biçimindedir. Kaynaksız iddia şema tarafından reddedilir; bilinmeyen alan `null`.
- **Tahmin yok:** Atık kodu (Ek-4 / AB LoW) ve tehlike sınıfı hiçbir malzeme için doldurulmadı. Verim değeri yalnızca kaynakta açıkça geçerse yazılabilir (şu an hiçbiri yok). Yoğunluk bilinmediğinden `litre↔ton`, `adet↔kg` dönüştürülmez.
- **Kaynak inceleme derinliği:** `review_depth` alanı dürüstçe `search_snippet` (yalnızca arama özeti) veya `abstract` (özet sayfası) değerini taşır; tam metin incelemesi yapılmış kaynak yoktur.
- **Pilot ekosistem:** 27 kuruluşun tamamı sektör arketipidir; gerçek şirket adı, konum veya üretim/atık miktarı içermez. Konum alanı bilinçli olarak boştur.
- **Graf kenarı ≠ uygulanabilirlik:** Her dönüşüm `SOURCE_SUPPORTED / CONDITIONAL / RESEARCH_NEEDED / NOT_SUITABLE` durumunu taşır. Şehir akışları hiçbir zaman `verified` olarak işaretlenmez.

## Köken (provenance)

`VERIFIED > USER_PROVIDED > CALCULATED > AI_EXTRACTED > ASSUMED > SIMULATED > UNKNOWN`

Hesaplanan sonuç `status: CALCULATED` taşır, ancak `effective_status` girdilerinin en zayıfıdır
(simülasyon arz/talebinden hesaplanan akış → `SIMULATED`). `AI_EXTRACTED` kaynak kanıtı olmadan `VERIFIED`'a yükseltilemez.
Kullanıcı girdisi `VERIFIED`/`SIMULATED` gibi bir köken beyan edemez. Frontend `DataProvenance.kind` ile eşleme:
real · user · computed · ai · assumption · simulation · unknown.

## Uyumluluk kuralları (kural tabanlı; embedding/AI yok)

| Kontrol | Sonuç |
|---|---|
| Malzeme uyuşmuyor / dönüşüm girdisi farklı | Uygun değil |
| Dönüşüm `NOT_SUITABLE` | Uygun değil (yasal/güvenlik) |
| Dönüşüm `RESEARCH_NEEDED` · atık için kullanım amacı yok | Yetersiz bilgi |
| Birimler dönüştürülemiyor · miktar/birim eksik | Yetersiz bilgi |
| Kalite parametresi beyan edilmemiş / karşılanmıyor | Yetersiz bilgi / Uygun değil |
| Gerekli ön işlem yapılmamış | Koşullu uygun |
| Kirletici: `reject` / `requires_pretreatment` / bilinmiyor / beyan yok | Uygun değil / Koşullu / Yetersiz bilgi |
| Gerekli lisans yok | Uygun değil |
| Yasal/güvenlik koşulu var · kapasite yetersiz | Koşullu uygun |

Öncelik: **Uygun değil > Yetersiz bilgi > Koşullu uygun > Uygun.** `informative_score` yalnızca bilgilendiricidir; engelleri aşamaz.
