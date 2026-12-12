"""Bilgi tabanı + Karabük pilot (SİMÜLASYON) verisini veritabanına yükler."""
from __future__ import annotations

from sqlalchemy.orm import Session

from app.db.base import Base
from app.db.models import Demand, Material, Meta, Organization, Source, Supply, Transformation
from app.domain.enums import ProvenanceStatus
from app.knowledge.loader import KnowledgeBase, KnowledgeValidationError, load_knowledge, load_pilot
from app.repositories.materials import add_material
from app.services.units import convert

PILOT_SOURCE = "DÖNGÜ2053 Karabük pilot senaryosu v0.2 (temsili)"


def validate_pilot(pilot: dict, kb: KnowledgeBase) -> None:
    mats = {m.id: m for m in kb.materials}
    trs = {t.id: t for t in kb.transformations}
    errors: list[str] = []
    ids = [o["id"] for o in pilot["organizations"]]
    if len(ids) != len(set(ids)):
        errors.append("yinelenen kuruluş kimliği")
    for o in pilot["organizations"]:
        for kind in ("supplies", "demands"):
            for e in o.get(kind, []):
                m = mats.get(e["material"])
                if m is None:
                    errors.append(f"{o['id']}.{kind}: bilinmeyen malzeme {e['material']}")
                    continue
                if e["quantity"] <= 0:
                    errors.append(f"{o['id']}.{kind}.{m.id}: miktar pozitif olmalı")
                if e["unit"] not in [u.value for u in m.units] and convert(1, e["unit"], m.primary_unit.value) is None:
                    errors.append(f"{o['id']}.{kind}.{m.id}: birim {e['unit']} bu malzeme için geçersiz")
                tid = e.get("intended_transformation")
                if tid:
                    t = trs.get(tid)
                    if t is None:
                        errors.append(f"{o['id']}: bilinmeyen dönüşüm {tid}")
                    elif t.input != m.id:
                        errors.append(f"{o['id']}: {tid} girdisi {t.input}, talep {m.id}")
    if errors:
        raise KnowledgeValidationError("; ".join(errors))


def seed(db: Session, *, reset: bool = True) -> dict:
    kb = load_knowledge()
    pilot = load_pilot()
    validate_pilot(pilot, kb)
    if reset:
        for table in reversed(Base.metadata.sorted_tables):
            db.execute(table.delete())
        db.flush()

    for s in kb.sources:
        d = s.model_dump(mode="json")
        db.add(Source(**d))
    for m in kb.materials:
        add_material(db, m.model_dump(mode="json"))
    db.flush()
    for t in kb.transformations:
        rec = t.model_dump(mode="json")
        db.add(Transformation(id=t.id, input_id=t.input, output_id=t.output, process=t.process, facility=t.facility,
                              status=t.status.value, evidence_level=t.evidence_level, source_ids=t.source_ids, record=rec))
    db.flush()

    sim = ProvenanceStatus.SIMULATED.value
    for o in pilot["organizations"]:
        org = Organization(
            id=o["id"], name=o["name"], short_name=o["short_name"], org_type=o["org_type"],
            province=o.get("province") or "Karabük", district=o.get("district"),
            location_source=None,  # gerçek koordinat kullanılmadı
            represents_count=o.get("represents_count"), description=o.get("description"),
            layout=o.get("layout"), licenses=o.get("licenses", []), data_source=PILOT_SOURCE, provenance_status=sim,
        )
        db.add(org)
        for s in o.get("supplies", []):
            org.supplies.append(Supply(
                material_id=s["material"], quantity=s["quantity"], unit=s["unit"], continuity=s.get("continuity", "continuous"),
                quality=s.get("quality", {}), contaminants=s.get("contaminants"),
                pretreatment_done=s.get("pretreatment_done", []), provenance_status=sim))
        for d in o.get("demands", []):
            org.demands.append(Demand(
                material_id=d["material"], quantity=d["quantity"], unit=d["unit"], role=d.get("role", "use"),
                intended_transformation=d.get("intended_transformation"),
                quality_requirements=d.get("quality_requirements", {}),
                accepts_with_pretreatment=d.get("accepts_with_pretreatment", []),
                rejects_contaminants=d.get("rejects_contaminants", []),
                processing_capacity=d.get("processing_capacity"), provenance_status=sim))
    db.add(Meta(key="pilot", value={"meta": pilot["_meta"], "scenario_unit_values": pilot["scenario_unit_values"]}))
    db.add(Meta(key="knowledge", value={"materials_meta": kb.meta, "research_todo": kb.research_todo}))
    db.commit()
    return {"sources": len(kb.sources), "materials": len(kb.materials), "transformations": len(kb.transformations),
            "organizations": len(pilot["organizations"])}
