from __future__ import annotations

from sqlalchemy import select
from sqlalchemy.orm import Session, selectinload

from app.db.models import Organization


def list_organizations(db: Session, *, q: str | None = None, org_type: str | None = None,
                       material_id: str | None = None) -> list[Organization]:
    stmt = select(Organization).options(selectinload(Organization.supplies), selectinload(Organization.demands))
    if org_type:
        stmt = stmt.where(Organization.org_type == org_type)
    rows = list(db.scalars(stmt.order_by(Organization.id)))
    if q:
        n = q.casefold()
        rows = [o for o in rows if n in o.id or n in o.name.casefold() or n in o.short_name.casefold()]
    if material_id:
        rows = [o for o in rows if any(s.material_id == material_id for s in o.supplies)
                or any(d.material_id == material_id for d in o.demands)]
    return rows


def get_organization(db: Session, org_id: str) -> Organization | None:
    return db.get(Organization, org_id, options=[selectinload(Organization.supplies), selectinload(Organization.demands)])
