"""Uygulama ayarları — yalnızca ortam değişkenlerinden okunur; gizli anahtar kodda tutulmaz."""
from __future__ import annotations

import os
from dataclasses import dataclass, field
from pathlib import Path

BACKEND_DIR = Path(__file__).resolve().parents[2]
APP_DIR = BACKEND_DIR / "app"
KNOWLEDGE_DIR = APP_DIR / "knowledge" / "data"
SEED_DIR = APP_DIR / "seed" / "data"

DEFAULT_ORIGINS = (
    "http://localhost:5173,http://localhost:5317,http://localhost:4173,"
    "http://127.0.0.1:5173,http://127.0.0.1:5317,https://dongu2053.vercel.app"
)


def _load_dotenv() -> None:
    """Basit .env okuyucu (bağımlılık eklememek için). Var olan ortam değişkenlerini ezmez."""
    p = BACKEND_DIR / ".env"
    if not p.exists():
        return
    for line in p.read_text(encoding="utf-8").splitlines():
        line = line.strip()
        if not line or line.startswith("#") or "=" not in line:
            continue
        k, v = line.split("=", 1)
        os.environ.setdefault(k.strip(), v.strip())


@dataclass(frozen=True)
class Settings:
    database_url: str
    cors_origins: tuple[str, ...]
    env: str
    api_prefix: str = "/api/v1"
    version: str = "0.2.0"
    extra: dict = field(default_factory=dict)


def get_settings() -> Settings:
    _load_dotenv()
    origins = tuple(
        o.strip()
        for o in os.environ.get("DONGU_CORS_ORIGINS", DEFAULT_ORIGINS).split(",")
        if o.strip() and o.strip() != "*"  # joker origin bilinçli olarak reddedilir
    )
    return Settings(
        database_url=os.environ.get("DONGU_DATABASE_URL", f"sqlite:///{(BACKEND_DIR / 'dongu2053.db').as_posix()}"),
        cors_origins=origins,
        env=os.environ.get("DONGU_ENV", "development"),
    )
