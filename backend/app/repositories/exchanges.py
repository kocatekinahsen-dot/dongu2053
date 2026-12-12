"""Arz (supply) ve talep (demand) kayıtları."""
from __future__ import annotations

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.db.models import Demand, Supply


def list_supplies(db: Session, *, material_id: str | None = None, organization_id: str | None = None) -> list[Supply]:
    stmt = select(Supply)
    if material_id:
        stmt = stmt.where(Supply.material_id == material_id)
    if organization_id:
        stmt = stmt.where(Supply.organization_id == organization_id)
    return list(db.scalars(stmt.order_by(Supply.id)))


def list_demands(db: Session, *, material_id: str | None = None, organization_id: str | None = None) -> list[Demand]:
    stmt = select(Demand)
    if material_id:
        stmt = stmt.where(Demand.material_id == material_id)
    if organization_id:
        stmt = stmt.where(Demand.organization_id == organization_id)
    return list(db.scalars(stmt.order_by(Demand.id)))


def get_supply(db: Session, supply_id: int) -> Supply | None:
    return db.get(Supply, supply_id)


def get_demand(db: Session, demand_id: int) -> Demand | None:
    return db.get(Demand, demand_id)
