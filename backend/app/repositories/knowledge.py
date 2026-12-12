from __future__ import annotations

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.db.models import Meta, Source, Transformation


def list_transformations(db: Session, *, input_id: str | None = None, output_id: str | None = None,
                         status: str | None = None) -> list[Transformation]:
    stmt = select(Transformation)
    if input_id:
        stmt = stmt.where(Transformation.input_id == input_id)
    if output_id:
        stmt = stmt.where(Transformation.output_id == output_id)
    if status:
        stmt = stmt.where(Transformation.status == status)
    return list(db.scalars(stmt.order_by(Transformation.id)))


def get_transformation(db: Session, tid: str) -> Transformation | None:
    return db.get(Transformation, tid)


def list_sources(db: Session) -> list[Source]:
    return list(db.scalars(select(Source).order_by(Source.id)))


def get_meta(db: Session, key: str, default: dict | None = None) -> dict:
    row = db.get(Meta, key)
    return row.value if row else (default or {})
