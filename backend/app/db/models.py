"""SQLAlchemy tabloları. JSON sütunları SQLite ve PostgreSQL'de ortak çalışır."""
from __future__ import annotations

from datetime import datetime, timezone

from sqlalchemy import JSON, DateTime, Float, ForeignKey, Integer, String, Text
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.db.base import Base


def _now() -> datetime:
    return datetime.now(timezone.utc)


class Source(Base):
    __tablename__ = "sources"
    id: Mapped[str] = mapped_column(String(16), primary_key=True)
    kind: Mapped[str] = mapped_column(String(32))
    title: Mapped[str] = mapped_column(Text)
    publisher: Mapped[str | None] = mapped_column(Text)
    url: Mapped[str] = mapped_column(Text)
    published: Mapped[str | None] = mapped_column(String(32))
    accessed: Mapped[str] = mapped_column(String(32))
    review_depth: Mapped[str] = mapped_column(String(32))
    supports: Mapped[str] = mapped_column(Text)
    scope: Mapped[str | None] = mapped_column(Text)


class Material(Base):
    __tablename__ = "materials"
    id: Mapped[str] = mapped_column(String(64), primary_key=True)
    name_tr: Mapped[str] = mapped_column(String(200), index=True)
    name_en: Mapped[str] = mapped_column(String(200))
    aliases: Mapped[list] = mapped_column(JSON, default=list)
    category: Mapped[str] = mapped_column(String(32), index=True)
    kind: Mapped[str] = mapped_column(String(32), index=True)
    description: Mapped[str | None] = mapped_column(Text)
    primary_unit: Mapped[str] = mapped_column(String(8))
    units: Mapped[list] = mapped_column(JSON, default=list)
    verification_status: Mapped[str] = mapped_column(String(24), index=True)
    source_ids: Mapped[list] = mapped_column(JSON, default=list)
    # Tüm ayrıntılı alanlar (özellikler, riskler, depolama…) — {text, source_ids} biçiminde
    record: Mapped[dict] = mapped_column(JSON, default=dict)


class Transformation(Base):
    __tablename__ = "transformations"
    id: Mapped[str] = mapped_column(String(16), primary_key=True)
    input_id: Mapped[str] = mapped_column(ForeignKey("materials.id"), index=True)
    output_id: Mapped[str] = mapped_column(ForeignKey("materials.id"), index=True)
    process: Mapped[str] = mapped_column(Text)
    facility: Mapped[str | None] = mapped_column(String(64))
    status: Mapped[str] = mapped_column(String(24), index=True)
    evidence_level: Mapped[str | None] = mapped_column(String(32))
    source_ids: Mapped[list] = mapped_column(JSON, default=list)
    record: Mapped[dict] = mapped_column(JSON, default=dict)


class Organization(Base):
    __tablename__ = "organizations"
    id: Mapped[str] = mapped_column(String(64), primary_key=True)
    name: Mapped[str] = mapped_column(String(200), index=True)
    short_name: Mapped[str] = mapped_column(String(64))
    org_type: Mapped[str] = mapped_column(String(48), index=True)
    province: Mapped[str] = mapped_column(String(64), default="Karabük")
    district: Mapped[str | None] = mapped_column(String(64))
    location_source: Mapped[str | None] = mapped_column(Text)
    represents_count: Mapped[int | None] = mapped_column(Integer)
    description: Mapped[str | None] = mapped_column(Text)
    layout: Mapped[list | None] = mapped_column(JSON)
    licenses: Mapped[list] = mapped_column(JSON, default=list)
    data_source: Mapped[str] = mapped_column(Text)
    provenance_status: Mapped[str] = mapped_column(String(24))
    supplies: Mapped[list["Supply"]] = relationship(back_populates="organization", cascade="all, delete-orphan")
    demands: Mapped[list["Demand"]] = relationship(back_populates="organization", cascade="all, delete-orphan")


class Supply(Base):
    __tablename__ = "supplies"
    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    organization_id: Mapped[str] = mapped_column(ForeignKey("organizations.id"), index=True)
    material_id: Mapped[str] = mapped_column(ForeignKey("materials.id"), index=True)
    quantity: Mapped[float] = mapped_column(Float)
    unit: Mapped[str] = mapped_column(String(8))
    period: Mapped[str] = mapped_column(String(16), default="monthly")
    continuity: Mapped[str | None] = mapped_column(String(32))
    quality: Mapped[dict] = mapped_column(JSON, default=dict)
    # None = beyan edilmedi (bilinmiyor); [] = kirletici yok beyanı
    contaminants: Mapped[list | None] = mapped_column(JSON, nullable=True)
    pretreatment_done: Mapped[list] = mapped_column(JSON, default=list)
    provenance_status: Mapped[str] = mapped_column(String(24))
    note: Mapped[str | None] = mapped_column(Text)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_now)
    organization: Mapped[Organization] = relationship(back_populates="supplies")


class Demand(Base):
    __tablename__ = "demands"
    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    organization_id: Mapped[str] = mapped_column(ForeignKey("organizations.id"), index=True)
    material_id: Mapped[str] = mapped_column(ForeignKey("materials.id"), index=True)
    quantity: Mapped[float] = mapped_column(Float)
    unit: Mapped[str] = mapped_column(String(8))
    period: Mapped[str] = mapped_column(String(16), default="monthly")
    role: Mapped[str] = mapped_column(String(16), default="use")  # use | collection
    intended_transformation: Mapped[str | None] = mapped_column(ForeignKey("transformations.id"))
    quality_requirements: Mapped[dict] = mapped_column(JSON, default=dict)
    accepts_with_pretreatment: Mapped[list] = mapped_column(JSON, default=list)
    rejects_contaminants: Mapped[list] = mapped_column(JSON, default=list)
    processing_capacity: Mapped[float | None] = mapped_column(Float)
    provenance_status: Mapped[str] = mapped_column(String(24))
    note: Mapped[str | None] = mapped_column(Text)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_now)
    organization: Mapped[Organization] = relationship(back_populates="demands")


class Meta(Base):
    """Seed sürümü ve senaryo değerleri gibi anahtar-değer kayıtları."""

    __tablename__ = "meta"
    key: Mapped[str] = mapped_column(String(64), primary_key=True)
    value: Mapped[dict] = mapped_column(JSON)
