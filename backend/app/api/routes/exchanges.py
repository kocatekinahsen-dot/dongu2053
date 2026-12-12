"""Arz/talep, uyumluluk kontrolü ve şehir akış grafı."""
from __future__ import annotations

from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session

from app.api.errors import invalid, not_found
from app.db.models import Demand, Organization, Supply, Transformation  # noqa: F401
from app.db.session import get_db
from app.domain.enums import ProvenanceStatus as P
from app.domain.schemas import CompatibilityRequest, DemandCreate, SupplyCreate
from app.repositories.exchanges import get_demand, get_supply, list_demands, list_supplies
from app.repositories.materials import get_material
from app.services.city import build_flows, city_graph
from app.services.compatibility import DemandIn, SupplyIn, check_compatibility, from_demand_row, from_supply_row
from app.services.serializers import demand_out, supply_out
from app.services.units import convert

router = APIRouter()


def _validate_refs(db: Session, organization_id: str, material_id: str, unit: str) -> None:
    if db.get(Organization, organization_id) is None:
        raise invalid(f"Bilinmeyen kuruluş: {organization_id}")
    m = get_material(db, material_id)
    if m is None:
        raise invalid(f"Bilinmeyen malzeme: {material_id}")
    if unit not in m.units and convert(1, unit, m.primary_unit) is None:
        raise invalid(f"'{unit}' birimi '{m.id}' için geçersiz. İzin verilenler: {', '.join(m.units)}", code="invalid_unit")


@router.get("/supplies", tags=["arz-talep"])
def supplies(material_id: str | None = Query(None, max_length=64), organization_id: str | None = Query(None, max_length=64),
             db: Session = Depends(get_db)) -> dict:
    rows = list_supplies(db, material_id=material_id, organization_id=organization_id)
    return {"count": len(rows), "items": [supply_out(s) for s in rows]}


@router.post("/supplies", status_code=201, tags=["arz-talep"])
def create_supply(body: SupplyCreate, db: Session = Depends(get_db)) -> dict:
    _validate_refs(db, body.organization_id, body.material_id, body.unit.value)
    s = Supply(organization_id=body.organization_id, material_id=body.material_id, quantity=body.quantity,
               unit=body.unit.value, continuity=body.continuity, quality=body.quality, contaminants=body.contaminants,
               pretreatment_done=body.pretreatment_done, note=body.note, provenance_status=P.USER_PROVIDED.value)
    db.add(s)
    db.commit()
    return supply_out(s)


@router.get("/demands", tags=["arz-talep"])
def demands(material_id: str | None = Query(None, max_length=64), organization_id: str | None = Query(None, max_length=64),
            db: Session = Depends(get_db)) -> dict:
    rows = list_demands(db, material_id=material_id, organization_id=organization_id)
    return {"count": len(rows), "items": [demand_out(d) for d in rows]}


@router.post("/demands", status_code=201, tags=["arz-talep"])
def create_demand(body: DemandCreate, db: Session = Depends(get_db)) -> dict:
    _validate_refs(db, body.organization_id, body.material_id, body.unit.value)
    if body.intended_transformation:
        t = db.get(Transformation, body.intended_transformation)
        if t is None:
            raise invalid(f"Bilinmeyen dönüşüm: {body.intended_transformation}")
        if t.input_id != body.material_id:
            raise invalid(f"{t.id} dönüşümünün girdisi '{t.input_id}', talep edilen malzeme '{body.material_id}'.")
    d = Demand(organization_id=body.organization_id, material_id=body.material_id, quantity=body.quantity,
               unit=body.unit.value, role=body.role, intended_transformation=body.intended_transformation,
               quality_requirements=body.quality_requirements, accepts_with_pretreatment=body.accepts_with_pretreatment,
               rejects_contaminants=body.rejects_contaminants, processing_capacity=body.processing_capacity,
               note=body.note, provenance_status=P.USER_PROVIDED.value)
    db.add(d)
    db.commit()
    return demand_out(d)


@router.post("/compatibility/check", tags=["uyumluluk"])
def compatibility_check(body: CompatibilityRequest, db: Session = Depends(get_db)) -> dict:
    if body.supply_id is not None:
        s_row = get_supply(db, body.supply_id)
        if s_row is None:
            raise not_found("Arz", body.supply_id)
        s = from_supply_row(s_row)
    else:
        sp = body.supply
        assert sp is not None
        s = SupplyIn(sp.material_id, sp.quantity, sp.unit.value if sp.unit else None, sp.quality, sp.contaminants,
                     sp.pretreatment_done, sp.provenance_status.value)
    if body.demand_id is not None:
        d_row = get_demand(db, body.demand_id)
        if d_row is None:
            raise not_found("Talep", body.demand_id)
        d = from_demand_row(d_row, db.get(Organization, d_row.organization_id))
    else:
        dp = body.demand
        assert dp is not None
        if dp.intended_transformation and db.get(Transformation, dp.intended_transformation) is None:
            raise invalid(f"Bilinmeyen dönüşüm: {dp.intended_transformation}")
        d = DemandIn(dp.material_id, dp.quantity, dp.unit.value if dp.unit else None, dp.role, dp.intended_transformation,
                     dp.quality_requirements, dp.accepts_with_pretreatment, dp.rejects_contaminants,
                     dp.processing_capacity, dp.licenses, dp.provenance_status.value)
    return check_compatibility(db, s, d)


@router.get("/flows", tags=["şehir grafı"])
def flows(db: Session = Depends(get_db)) -> dict:
    items, excluded = build_flows(db)
    return {"count": len(items), "items": items, "excluded": excluded}


@router.get("/city-graph", tags=["şehir grafı"])
def get_city_graph(db: Session = Depends(get_db)) -> dict:
    """Frontend'in mevcut TypeScript döngü motoruna verilen kuruluş-akış grafı."""
    return city_graph(db)


