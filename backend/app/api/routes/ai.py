"""Henüz geliştirilmemiş AI uç noktaları. SAHTE ANALİZ ÜRETMEZ; dosya da kabul etmez."""
from fastapi import APIRouter
from fastapi.responses import JSONResponse

router = APIRouter()

_NOT_CONNECTED = {
    "status": "not-connected",
    "phase": "Faz 03",
    "message": "Waste Passport AI motoru henüz bağlı değil. Bu aşamada dosya kabul edilmez ve uydurma analiz üretilmez.",
}


@router.post("/passports/analyze", tags=["AI (geliştirme aşamasında)"], status_code=501)
def analyze_passport() -> JSONResponse:
    # İstek gövdesi bilinçli olarak okunmaz (dosya yükleme yüzeyi açılmaz).
    return JSONResponse(status_code=501, content=_NOT_CONNECTED)


@router.post("/matching/semantic", tags=["AI (geliştirme aşamasında)"], status_code=501)
def semantic_matching() -> JSONResponse:
    return JSONResponse(status_code=501, content={**_NOT_CONNECTED, "message": "Embedding tabanlı eşleştirme henüz yok; "
                        "kural tabanlı kontrol için POST /api/v1/compatibility/check kullanın."})
