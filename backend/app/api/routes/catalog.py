"""Malzeme, kuruluş, dönüşüm, bilgi grafı, kaynak ve istatistik uç noktaları (salt okunur)."""
from __future__ import annotations

from typing import Literal

from fastapi import APIRouter, Depends, Query
from sqlalchemy import select, text
from sqlalchemy.orm import Session

from app.api.errors import invalid, not_found
from app.core.config import get_settings
from app.db.models import Material
from app.db.session import get_db
from app.domain.enums import MATERIAL_CATEGORIES, MATERIAL_KINDS, ProvenanceStatus, TransformationStatus
from app.repositories import knowledge as kn
from app.repositories.materials import get_material, list_materials
from app.repositories.organizations import get_organization, list_organizations
from app.services import knowledge_graph as kg
from app.services.serializers import material_out, organization_out, source_out, transformation_out
from app.services.statistics import statistics

router = APIRouter()

CategoryQ = Literal[MATERIAL_CATEGORIES]  # type: ignore[valid-type]
KindQ = Literal[MATERIAL_KINDS]  # type: ignore[valid-type]


@router.get("/health", tags=["sistem"])
def health(db: Session = Depends(get_db)) -> dict:
    try:
        db.execute(text("SELECT 1"))
        n = len(list(db.scalars(select(Material.id))))
        db_ok = True
    except Exception:  # noqa: BLE001 — sağlık kontrolü hatayı raporlar, yükseltmez
        n, db_ok = 0, False
    s = get_settings()
    return {
        "status": "ok" if db_ok and n > 0 else "degraded",
        "version": s.version,
        "database": "ok" if db_ok else "unavailable",
        "seeded": n > 0,
        "env": s.env,
        "modules": {
            "knowledge_base": "active", "compatibility_rules": "active", "city_flows": "active",
            "waste_passport_ai": "not-connected (Faz 03)", "embedding_matching": "not-connected",
        },
    }


@router.get("/materials", tags=["malzemeler"])
def materials(
    q: str | None = Query(None, max_length=80, description="Ad, takma ad veya kimlikte arama"),
    category: CategoryQ | None = None,
    kind: KindQ | None = None,
    verification_status: ProvenanceStatus | None = None,
    full: bool = False,
    db: Session = Depends(get_db),
) -> dict:
    rows = list_materials(db, q=q, category=category, kind=kind,
                          verification_status=verification_status.value if verification_status else None)
    return {"count": len(rows), "items": [material_out(m, full=full) for m in rows]}


@router.get("/materials/{material_id}", tags=["malzemeler"])
def material(material_id: str, db: Session = Depends(get_db)) -> dict:
    m = get_material(db, material_id)
    if m is None:
        raise not_found("Malzeme", material_id)
    out = material_out(m)
    out["transformations_from"] = [transformation_out(t) for t in kn.list_transformations(db, input_id=m.id)]
    out["transformations_to"] = [transformation_out(t) for t in kn.list_transformations(db, output_id=m.id)]
    return out


@router.get("/organizations", tags=["kuruluşlar"])
def organizations(
    q: str | None = Query(None, max_length=80),
    org_type: str | None = Query(None, max_length=48),
    material_id: str | None = Query(None, max_length=64),
    db: Session = Depends(get_db),
) -> dict:
    rows = list_organizations(db, q=q, org_type=org_type, material_id=material_id)
    return {"count": len(rows), "items": [organization_out(o) for o in rows],
            "notice": "Tüm kuruluşlar temsili simülasyon arketipleridir."}


@router.get("/organizations/{org_id}", tags=["kuruluşlar"])
def organization(org_id: str, db: Session = Depends(get_db)) -> dict:
    o = get_organization(db, org_id)
    if o is None:
        raise not_found("Kuruluş", org_id)
    return organization_out(o, detail=True)


@router.get("/transformations", tags=["bilgi tabanı"])
def transformations(
    input: str | None = Query(None, max_length=64, alias="input"),
    output: str | None = Query(None, max_length=64),
    status: TransformationStatus | None = None,
    db: Session = Depends(get_db),
) -> dict:
    rows = kn.list_transformations(db, input_id=input, output_id=output, status=status.value if status else None)
    return {"count": len(rows), "items": [transformation_out(t) for t in rows]}


@router.get("/transformations/{tid}", tags=["bilgi tabanı"])
def transformation(tid: str, db: Session = Depends(get_db)) -> dict:
    t = kn.get_transformation(db, tid)
    if t is None:
        raise not_found("Dönüşüm", tid)
    return transformation_out(t)


@router.get("/knowledge-graph", tags=["bilgi tabanı"])
def knowledge_graph(include_not_suitable: bool = True, db: Session = Depends(get_db)) -> dict:
    return kg.graph_payload(db, include_not_suitable=include_not_suitable)


@router.get("/knowledge-graph/paths", tags=["bilgi tabanı"])
def knowledge_paths(
    source: str = Query(..., max_length=64), target: str = Query(..., max_length=64),
    max_depth: int = Query(4, ge=1, le=6), include_not_suitable: bool = False, db: Session = Depends(get_db),
) -> dict:
    try:
        paths = kg.find_paths(db, source, target, max_depth=max_depth, include_not_suitable=include_not_suitable)
    except KeyError as e:
        raise invalid(f"Bilinmeyen malzeme: {e.args[0]}") from e
    return {"source": source, "target": target, "count": len(paths), "paths": paths}


@router.get("/data-sources", tags=["bilgi tabanı"])
def data_sources(db: Session = Depends(get_db)) -> dict:
    rows = kn.list_sources(db)
    return {
        "count": len(rows),
        "items": [source_out(s) for s in rows],
        "review_notice": "review_depth alanı kaynağın ne kadar incelendiğini belirtir: 'search_snippet' = yalnızca arama "
                         "özeti, 'abstract' = özet sayfası. Tam metin incelemesi yapılmış kaynak yoktur.",
        "research_todo": kn.get_meta(db, "knowledge").get("research_todo", []),
        "simulation_sources": [{"id": "PILOT", "title": "DÖNGÜ2053 Karabük pilot senaryosu v0.2",
                                "kind": "simulation", "note": "Kuruluşlar ve miktarlar temsilidir; gerçek veri değildir."}],
    }


@router.get("/statistics", tags=["sistem"])
def stats(db: Session = Depends(get_db)) -> dict:
    return statistics(db)
