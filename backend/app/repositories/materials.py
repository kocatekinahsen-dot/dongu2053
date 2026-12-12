from __future__ import annotations

from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.db.models import Material


def _norm(s: str) -> str:
    """Türkçe İ/ı/I farkını yok sayan büyük/küçük harf duyarsız karşılaştırma."""
    return s.replace("İ", "i").replace("I", "i").replace("ı", "i").casefold()


def list_materials(db: Session, *, q: str | None = None, category: str | None = None, kind: str | None = None,
                   verification_status: str | None = None) -> list[Material]:
    stmt = select(Material)
    if category:
        stmt = stmt.where(Material.category == category)
    if kind:
        stmt = stmt.where(Material.kind == kind)
    if verification_status:
        stmt = stmt.where(Material.verification_status == verification_status)
    rows = list(db.scalars(stmt.order_by(Material.id)))
    if q:
        needle = _norm(q.strip())
        rows = [m for m in rows if needle in _norm(m.id) or needle in _norm(m.name_tr)
                or needle in _norm(m.name_en) or any(needle in _norm(a) for a in (m.aliases or []))]
    return rows


def get_material(db: Session, material_id: str) -> Material | None:
    return db.get(Material, material_id)


def material_exists(db: Session, material_id: str) -> bool:
    return db.scalar(select(func.count()).select_from(Material).where(Material.id == material_id)) == 1


def add_material(db: Session, record: dict) -> Material:
    m = Material(
        id=record["id"], name_tr=record["name_tr"], name_en=record["name_en"], aliases=record.get("aliases", []),
        category=record["category"], kind=record["kind"], description=record.get("description"),
        primary_unit=record["primary_unit"], units=list(record["units"]),
        verification_status=record["verification_status"], source_ids=record.get("source_ids", []), record=record,
    )
    db.add(m)
    return m


