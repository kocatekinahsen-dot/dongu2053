"""Kuruluş AKIŞ grafı: arz-talep eşleşmelerinden aday akışlar üretir ve frontend şemasına çevirir.

Düğümler = kuruluşlar, kenarlar = uyumluluk kontrolünden geçen (Uygun değil olmayan) aday akışlar.
Döngü bulma (Tarjan/Johnson) frontend'deki mevcut TypeScript motorunda çalışmaya devam eder.
"""
from __future__ import annotations

from sqlalchemy import select
from sqlalchemy.orm import Session, selectinload

from app.db.models import Demand, Material, Organization, Supply
from app.domain.enums import ProvenanceStatus as P
from app.repositories.knowledge import get_meta
from app.services.compatibility import check_compatibility, from_demand_row, from_supply_row
from app.services.provenance import provenance
from app.services.units import convert

SECTOR_BY_TYPE = {
    "household": "citizen", "cafe": "cafe", "restaurant": "cafe", "hotel": "hotel", "bakery": "producer",
    "carpentry": "producer", "textile_workshop": "producer", "steel_plant": "factory", "metalworks": "factory",
    "cement_plant": "factory", "mushroom_producer": "producer", "composting_facility": "recycling", "farm": "farm",
    "school": "school", "electronics_repair": "entrepreneur", "licensed_collector": "recycling",
    "social_aid": "municipality", "university": "university", "biodiesel_producer": "producer",
    "municipality": "municipality", "pellet_producer": "producer", "panel_producer": "factory",
    "glass_plant": "factory", "paper_mill": "factory", "entrepreneur": "entrepreneur", "construction": "factory",
    "cdw_recycler": "recycling",
}

_INDUSTRIAL_IDS = {"gbf_slag", "steel_slag", "mill_scale", "ggbs", "sinter", "biodiesel", "furniture", "reused_furniture"}
_CATEGORY_MAP = {
    "organic": "organic", "food_residue": "organic", "used_oil": "organic", "metal_steel": "metal",
    "wood": "industrial", "plastic": "industrial", "glass": "industrial", "paper": "industrial",
    "construction": "industrial", "textile": "textile", "electronics": "electronic", "reusable": "industrial",
}


def frontend_category(m: Material) -> str:
    if m.id in _INDUSTRIAL_IDS:
        return "industrial"
    return _CATEGORY_MAP.get(m.category, "industrial")


def sim_provenance(note: str | None = None) -> dict:
    p = provenance(P.SIMULATED, source="DÖNGÜ2053 Karabük pilot senaryosu v0.2", note=note or
                   "Temsili sektör kümeleri; gerçek kuruluş verisi değildir.", updated_at="2026-12-12")
    return p


def _verification(result: dict, t_status: str | None, m: Material, role: str) -> str:
    if result["result"] == "INSUFFICIENT_INFO":
        return "hypothesis"
    if t_status in ("SOURCE_SUPPORTED", "CONDITIONAL"):
        return "literature"
    # dönüşümsüz ürün ticareti / toplama: malzeme kaydı kaynaklıysa literatür, değilse hipotez
    return "literature" if m.verification_status == "VERIFIED" else "hypothesis"


def build_flows(db: Session) -> tuple[list[dict], list[dict]]:
    """(akışlar, dışlanan eşleşmeler) döndürür. Hiçbir akış 'verified' değildir."""
    orgs = {o.id: o for o in db.scalars(select(Organization))}
    mats = {m.id: m for m in db.scalars(select(Material))}
    supplies = list(db.scalars(select(Supply).order_by(Supply.id)))
    demands = list(db.scalars(select(Demand).order_by(Demand.id)))
    remaining = {s.id: s.quantity for s in supplies}  # arzın kendi biriminde
    flows: list[dict] = []
    excluded: list[dict] = []
    for d in demands:
        need = d.quantity if d.processing_capacity is None else min(d.quantity, d.processing_capacity)
        for s in supplies:
            if s.material_id != d.material_id or s.organization_id == d.organization_id or need <= 1e-9:
                continue
            if remaining[s.id] <= 1e-9:
                continue
            s_in = from_supply_row(s)
            s_in.quantity = remaining[s.id]
            res = check_compatibility(db, s_in, from_demand_row(d, orgs[d.organization_id]))
            pair = {"supply_id": s.id, "demand_id": d.id, "from": s.organization_id, "to": d.organization_id,
                    "material_id": s.material_id, "result": res["result"], "result_tr": res["result_tr"],
                    "transformation_id": res["transformation_id"]}
            if res["result"] == "NOT_SUITABLE":
                excluded.append({**pair, "reasons": res["blocking_reasons"]})
                continue
            avail = convert(remaining[s.id], s.unit, d.unit)
            if avail is None:
                excluded.append({**pair, "reasons": ["Birimler dönüştürülemediği için miktar hesaplanamadı."]})
                continue
            qty_d = min(avail, need)
            need -= qty_d
            remaining[s.id] -= convert(qty_d, d.unit, s.unit) or 0
            m = mats[s.material_id]
            qty_primary = convert(qty_d, d.unit, m.primary_unit)
            t_status = _t_status(db, res["transformation_id"]) if res["transformation_id"] else None
            # Yalnızca somut koşullar (durum etiketleri değil): ön işlem, kalite, yasal/güvenlik, eksik bilgi
            reqs = [c["message"] for c in res["checks"]
                    if c["status"] in ("conditional", "unknown") and c["code"] not in ("transformation_status", "material_match")]
            if t_status == "RESEARCH_NEEDED":
                reqs.insert(0, "Bu dönüşüm yolu için kaynak/kanıt araştırması gerekli")
            if not reqs:
                reqs = ["Teslim öncesi kalite ve miktar teyidi"]
            reqs = [r.rstrip(". ") for r in reqs]
            flows.append({
                "id": f"F{s.id}-{d.id}",
                "from": s.organization_id,
                "to": d.organization_id,
                "materialId": s.material_id,
                "monthlyQuantity": round(qty_primary if qty_primary is not None else qty_d, 4),
                "unit": m.primary_unit,
                "verification": _verification(res, t_status, m, d.role),
                "requirements": reqs[:4],
                "compatibility": {"result": res["result"], "result_tr": res["result_tr"],
                                  "transformation_id": res["transformation_id"], "transformation_status": t_status},
                "provenance": provenance(P.CALCULATED, source="DÖNGÜ2053 arz-talep eşleştirme v0.2",
                                         derived_from=[s.provenance_status, d.provenance_status],
                                         note="Simülasyon arz/talep kayıtlarından kural tabanlı eşleştirme ile hesaplandı. "
                                              "Graf kenarı fiziksel olarak doğrulanmış akış değildir."),
            })
    return flows, excluded


def _t_status(db: Session, tid: str) -> str | None:
    from app.db.models import Transformation

    t = db.get(Transformation, tid)
    return t.status if t else None


def frontend_material(m: Material, unit_values: dict) -> dict:
    v = unit_values.get(m.id)
    return {
        "id": m.id,
        "name": m.name_tr,
        "category": frontend_category(m),
        "unit": m.primary_unit,
        "unitValueTRY": v if isinstance(v, (int, float)) else 0,
        "verificationStatus": m.verification_status,
    }


def frontend_organization(o: Organization, mats: dict[str, Material]) -> dict:
    lx, ly = (o.layout or [0.5, 0.5])[:2]
    name = lambda mid: mats[mid].name_tr if mid in mats else mid  # noqa: E731
    return {
        "id": o.id,
        "name": o.name,
        "shortName": o.short_name,
        "sector": SECTOR_BY_TYPE.get(o.org_type, "producer"),
        "orgType": o.org_type,
        "representsCount": o.represents_count,
        "description": o.description or "",
        "provides": sorted({name(s.material_id) for s in o.supplies}),
        "needs": sorted({name(d.material_id) for d in o.demands}),
        "layout": {"x": lx, "y": ly},
        "province": o.province,
        "district": o.district,
        "provenance": sim_provenance(),
    }


def city_graph(db: Session) -> dict:
    mats = {m.id: m for m in db.scalars(select(Material))}
    orgs = list(db.scalars(select(Organization).options(selectinload(Organization.supplies), selectinload(Organization.demands))
                          .order_by(Organization.id)))
    flows, excluded = build_flows(db)
    pilot = get_meta(db, "pilot")
    unit_values = {k: v for k, v in pilot.get("scenario_unit_values", {}).items() if not k.startswith("_")}
    used = {f["materialId"] for f in flows} | {s.material_id for o in orgs for s in o.supplies} | {d.material_id for o in orgs for d in o.demands}
    return {
        "organizations": [frontend_organization(o, mats) for o in orgs],
        "flows": flows,
        "materials": [frontend_material(mats[m], unit_values) for m in sorted(used)],
        "excluded": excluded,
        "provenance": {
            "organizations": sim_provenance(),
            "flows": provenance(P.CALCULATED, source="DÖNGÜ2053 arz-talep eşleştirme v0.2", derived_from=[P.SIMULATED]),
            "unit_values": provenance(P.ASSUMED, source="DÖNGÜ2053 senaryo birim değerleri",
                                      note="Piyasa verisi değildir; yalnızca göreli sıralama için."),
        },
        "notice": "Karabük pilot ağı TEMSİLİDİR. Kuruluşlar sektör arketipleridir; miktarlar simülasyondur.",
    }
