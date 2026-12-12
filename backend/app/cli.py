"""Komut satırı:  python -m app.cli init | seed | setup | export-fixture <dosya>"""
from __future__ import annotations

import argparse
import json
import sys
from pathlib import Path

from alembic import command
from alembic.config import Config

from app.core.config import BACKEND_DIR, get_settings


def _alembic_cfg() -> Config:
    cfg = Config(str(BACKEND_DIR / "alembic.ini"))
    cfg.set_main_option("script_location", str(BACKEND_DIR / "alembic"))
    cfg.set_main_option("sqlalchemy.url", get_settings().database_url)
    return cfg


def init_db() -> None:
    command.upgrade(_alembic_cfg(), "head")
    print(f"Şema hazır: {get_settings().database_url}")


def seed_db() -> None:
    from app.db.session import SessionLocal
    from app.seed.seed import seed

    with SessionLocal() as db:
        counts = seed(db, reset=True)
    print("Seed tamam:", json.dumps(counts, ensure_ascii=False))


def export_fixture(path: str) -> None:
    """Frontend testleri için şehir grafını JSON'a yazar (TS döngü motoru bu fikstür üzerinde test edilir)."""
    from app.db.session import SessionLocal
    from app.services.city import city_graph

    with SessionLocal() as db:
        data = city_graph(db)
    Path(path).write_text(json.dumps(data, ensure_ascii=False, indent=1), encoding="utf-8")
    print(f"Fikstür yazıldı: {path} ({len(data['organizations'])} kuruluş, {len(data['flows'])} akış)")


def main(argv: list[str] | None = None) -> int:
    p = argparse.ArgumentParser(prog="python -m app.cli")
    sub = p.add_subparsers(dest="cmd", required=True)
    sub.add_parser("init", help="Veritabanı şemasını oluştur/güncelle (alembic upgrade head)")
    sub.add_parser("seed", help="Bilgi tabanı + pilot simülasyon verisini yükle (mevcut veriyi siler)")
    sub.add_parser("setup", help="init + seed")
    ex = sub.add_parser("export-fixture", help="Şehir grafını JSON olarak dışa aktar")
    ex.add_argument("path")
    a = p.parse_args(argv)
    if a.cmd in ("init", "setup"):
        init_db()
    if a.cmd in ("seed", "setup"):
        seed_db()
    if a.cmd == "export-fixture":
        export_fixture(a.path)
    return 0


if __name__ == "__main__":
    sys.exit(main())
