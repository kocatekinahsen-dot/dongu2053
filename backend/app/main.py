"""DÖNGÜ2053 API — FastAPI uygulaması.  Çalıştırma: uvicorn app.main:app --reload --port 8000"""
from __future__ import annotations

from fastapi import FastAPI, Request
from fastapi.exceptions import RequestValidationError
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

from app.api.routes import ai, catalog, exchanges
from app.core.config import get_settings


def create_app() -> FastAPI:
    s = get_settings()
    app = FastAPI(
        title="DÖNGÜ2053 API",
        version=s.version,
        description="Karabük döngüsel ekonomi platformu — Faz 02 veri temeli. Kuruluş verileri SİMÜLASYONDUR; "
                    "bilgi tabanı kaynaklı kayıtlar içerir ve her yanıt köken (provenance) bilgisi taşır.",
    )
    app.add_middleware(
        CORSMiddleware,
        allow_origins=list(s.cors_origins),
        allow_credentials=False,
        allow_methods=["GET", "POST"],
        allow_headers=["Content-Type"],
        max_age=600,
    )

    @app.exception_handler(RequestValidationError)
    async def _validation(_: Request, exc: RequestValidationError) -> JSONResponse:
        errors = [{"loc": list(e.get("loc", [])), "message": e.get("msg"), "type": e.get("type")} for e in exc.errors()]
        return JSONResponse(status_code=422, content={"detail": {"code": "validation_error",
                                                                "message": "Girdi doğrulanamadı.", "errors": errors}})

    for r in (catalog.router, exchanges.router, ai.router):
        app.include_router(r, prefix=s.api_prefix)

    @app.get("/", include_in_schema=False)
    def root() -> dict:
        return {"name": "DÖNGÜ2053 API", "docs": "/docs", "health": f"{s.api_prefix}/health"}

    return app


app = create_app()
