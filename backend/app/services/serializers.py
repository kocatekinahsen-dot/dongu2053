"""ORM → API çıktısı. Her kayıt köken (provenance) bilgisini taşır."""
from __future__ import annotations

from app.db.models import Demand, Material, Organization, Source, Supply, Transformation
from app.domain.enums import TRANSFORMATION_STATUS_TR, ProvenanceStatus as P
from app.services.provenance import provenance


def material_out(m: Material, *, full: bool = True) -> dict:
    base = {
        "id": m.id, "name_tr": m.name_tr, "name_en": m.name_en, "aliases": m.aliases, "category": m.category,
        "kind": m.kind, "description": m.description, "units": m.units, "primary_unit": m.primary_unit,
        "source_ids": m.source_ids, "verification_status": m.verification_status,
        "provenance": provenance(m.verification_status, source="DÖNGÜ2053 malzeme bilgi tabanı v0.2", source_ids=m.source_ids,
                                 note=None if m.verification_status == "VERIFIED" else "Kaynakla desteklenen teknik alan yok."),
    }
    if full:
        rec = m.record or {}
        for k in ("source_sectors", "physical_properties", "chemical_properties", "potential_uses", "pretreatment",
                  "quality_requirements", "storage", "transport", "risks", "technical_validation", "hazard_class", "waste_code"):
            base[k] = rec.get(k)
        base["unknown_fields"] = [k for k in ("physical_properties", "chemical_properties", "storage", "transport",
                                              "hazard_class", "waste_code") if rec.get(k) in (None, [])]
    return base


def transformation_out(t: Transformation) -> dict:
    rec = t.record or {}
    return {
        "id": t.id, "input": t.input_id, "output": t.output_id, "process": t.process, "facility": t.facility,
        "pretreatment": rec.get("pretreatment", []), "quality_conditions": rec.get("quality_conditions", []),
        "safety_conditions": rec.get("safety_conditions", []), "legal_conditions": rec.get("legal_conditions", []),
        "yield": rec.get("yield_value"), "yield_note": None if rec.get("yield_value") else "Kaynakta verim değeri bulunmadı; tahmin edilmedi.",
        "status": t.status, "status_tr": TRANSFORMATION_STATUS_TR[t.status], "evidence_level": t.evidence_level,
        "source_ids": t.source_ids, "notes": rec.get("notes"), "contaminant_rules": rec.get("contaminant_rules", {}),
        "requires_license": rec.get("requires_license"),
        "feasibility_note": "Bilgi tabanındaki ilişki, yerel ölçekte teknik/ekonomik uygulanabilirlik kanıtı değildir.",
    }


def supply_out(s: Supply) -> dict:
    return {
        "id": s.id, "organization_id": s.organization_id, "material_id": s.material_id, "quantity": s.quantity,
        "unit": s.unit, "period": s.period, "continuity": s.continuity, "quality": s.quality,
        "contaminants": s.contaminants, "pretreatment_done": s.pretreatment_done, "note": s.note,
        "provenance": provenance(s.provenance_status, source="DÖNGÜ2053 Karabük pilot senaryosu v0.2"
                                 if s.provenance_status == P.SIMULATED.value else "Kullanıcı girişi"),
    }


def demand_out(d: Demand) -> dict:
    return {
        "id": d.id, "organization_id": d.organization_id, "material_id": d.material_id, "quantity": d.quantity,
        "unit": d.unit, "period": d.period, "role": d.role, "intended_transformation": d.intended_transformation,
        "quality_requirements": d.quality_requirements, "accepts_with_pretreatment": d.accepts_with_pretreatment,
        "rejects_contaminants": d.rejects_contaminants, "processing_capacity": d.processing_capacity, "note": d.note,
        "provenance": provenance(d.provenance_status, source="DÖNGÜ2053 Karabük pilot senaryosu v0.2"
                                 if d.provenance_status == P.SIMULATED.value else "Kullanıcı girişi"),
    }


def organization_out(o: Organization, *, detail: bool = False) -> dict:
    out = {
        "id": o.id, "name": o.name, "short_name": o.short_name, "org_type": o.org_type, "province": o.province,
        "district": o.district, "location": None, "location_source": o.location_source,
        "represents_count": o.represents_count, "description": o.description, "licenses": o.licenses,
        "data_source": o.data_source, "simulation": o.provenance_status == P.SIMULATED.value,
        "supplies_materials": sorted({s.material_id for s in o.supplies}),
        "demands_materials": sorted({d.material_id for d in o.demands}),
        "provenance": provenance(o.provenance_status, source=o.data_source,
                                 note="Temsili sektör arketipi; gerçek bir kuruluşun verisi değildir."),
    }
    if detail:
        out["supplies"] = [supply_out(s) for s in o.supplies]
        out["demands"] = [demand_out(d) for d in o.demands]
    return out


def source_out(s: Source) -> dict:
    return {
        "id": s.id, "kind": s.kind, "title": s.title, "publisher": s.publisher, "url": s.url, "published": s.published,
        "accessed": s.accessed, "review_depth": s.review_depth, "supports": s.supports, "scope": s.scope,
    }
