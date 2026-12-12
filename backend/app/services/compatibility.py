"""Kural tabanlı uyumluluk motoru (embedding / AI YOK).

Her kontrol şu durumlardan birini üretir: pass | conditional | fail | unknown.
Birleştirme önceliği: fail → Uygun değil, unknown → Yetersiz bilgi, conditional → Koşullu uygun, aksi → Uygun.
Skor yalnızca bilgilendiricidir; yasal/güvenlik engeli yüksek skorla AŞILAMAZ.
"""
from __future__ import annotations

from dataclasses import dataclass, field
from typing import Any

from sqlalchemy.orm import Session

from app.db.models import Demand, Material, Organization, Supply, Transformation
from app.domain.enums import COMPATIBILITY_TR, CompatibilityResult as R, ProvenanceStatus as P, TRANSFORMATION_STATUS_TR
from app.services.provenance import provenance
from app.services.units import convert


@dataclass
class SupplyIn:
    material_id: str
    quantity: float | None
    unit: str | None
    quality: dict[str, Any] = field(default_factory=dict)
    contaminants: list[str] | None = None
    pretreatment_done: list[str] = field(default_factory=list)
    provenance_status: str = P.USER_PROVIDED.value
    organization_id: str | None = None


@dataclass
class DemandIn:
    material_id: str
    quantity: float | None
    unit: str | None
    role: str = "use"
    intended_transformation: str | None = None
    quality_requirements: dict[str, dict] = field(default_factory=dict)
    accepts_with_pretreatment: list[str] = field(default_factory=list)
    rejects_contaminants: list[str] = field(default_factory=list)
    processing_capacity: float | None = None
    licenses: list[str] = field(default_factory=list)
    provenance_status: str = P.USER_PROVIDED.value
    organization_id: str | None = None


def from_supply_row(s: Supply) -> SupplyIn:
    return SupplyIn(s.material_id, s.quantity, s.unit, dict(s.quality or {}),
                    None if s.contaminants is None else list(s.contaminants), list(s.pretreatment_done or []),
                    s.provenance_status, s.organization_id)


def from_demand_row(d: Demand, org: Organization | None) -> DemandIn:
    return DemandIn(d.material_id, d.quantity, d.unit, d.role, d.intended_transformation, dict(d.quality_requirements or {}),
                    list(d.accepts_with_pretreatment or []), list(d.rejects_contaminants or []), d.processing_capacity,
                    list(org.licenses or []) if org else [], d.provenance_status, d.organization_id)


def _check(code: str, status: str, message: str, category: str = "technical", **extra: Any) -> dict:
    return {"code": code, "status": status, "category": category, "message": message, **extra}


def _eval_rule(value: Any, rule: dict) -> bool:
    try:
        if "eq" in rule and value != rule["eq"]:
            return False
        if "in" in rule and value not in rule["in"]:
            return False
        if "min" in rule and not float(value) >= float(rule["min"]):
            return False
        if "max" in rule and not float(value) <= float(rule["max"]):
            return False
    except (TypeError, ValueError):
        return False
    return True


def _resolve_transformation(db: Session, s: SupplyIn, d: DemandIn, checks: list[dict]) -> Transformation | None:
    """Malzeme eşleşmesini ve geçerli dönüşüm yolunu belirler."""
    if d.intended_transformation:
        t = db.get(Transformation, d.intended_transformation)
        if t is None:
            checks.append(_check("material_match", "unknown", f"Belirtilen dönüşüm {d.intended_transformation} bilgi tabanında yok."))
            return None
        if t.input_id != s.material_id or t.input_id != d.material_id:
            checks.append(_check("material_match", "fail",
                                 f"Malzeme uyuşmuyor: {t.id} girdisi '{t.input_id}', arz '{s.material_id}', talep '{d.material_id}'."))
            return None
        checks.append(_check("material_match", "pass", f"Malzeme eşleşti; dönüşüm {t.id}: {t.process}."))
        return t
    if s.material_id == d.material_id:
        checks.append(_check("material_match", "pass", "Arz ve talep aynı malzeme."))
        return None
    # Farklı malzeme: talep edilen malzemeye doğrudan bir dönüşüm var mı?
    cands = [t for t in db.query(Transformation).filter_by(input_id=s.material_id, output_id=d.material_id)]
    if not cands:
        checks.append(_check("material_match", "fail",
                             f"Malzeme uyuşmuyor ve '{s.material_id}' → '{d.material_id}' için bilgi tabanında dönüşüm yok."))
        return None
    order = {"SOURCE_SUPPORTED": 0, "CONDITIONAL": 1, "RESEARCH_NEEDED": 2, "NOT_SUITABLE": 3}
    t = sorted(cands, key=lambda x: order[x.status])[0]
    checks.append(_check("material_match", "conditional",
                         f"Doğrudan eşleşme yok; {t.id} dönüşümüyle bağlanabilir (talep eden taraf işlemeyi üstlenmeli).",
                         transformation_id=t.id))
    return t


def check_compatibility(db: Session, s: SupplyIn, d: DemandIn) -> dict:
    checks: list[dict] = []
    sm, dm = db.get(Material, s.material_id), db.get(Material, d.material_id)
    if sm is None or dm is None:
        missing = [x for x, m in ((s.material_id, sm), (d.material_id, dm)) if m is None]
        checks.append(_check("material_known", "unknown", f"Bilgi tabanında olmayan malzeme: {', '.join(missing)}."))
        return _finish(checks, None, s, d)

    t = _resolve_transformation(db, s, d, checks)
    rec = (t.record if t else {}) or {}

    # 1) Dönüşüm durumu / kullanım amacı
    if t is not None:
        label = TRANSFORMATION_STATUS_TR[t.status]
        if t.status == "NOT_SUITABLE":
            checks.append(_check("transformation_status", "fail", f"{t.id} '{label}': {rec.get('notes') or t.process}",
                                 category="legal_safety", source_ids=t.source_ids))
        elif t.status == "RESEARCH_NEEDED":
            checks.append(_check("transformation_status", "unknown",
                                 f"{t.id} '{label}': bu yol için yeterli kaynak/kanıt yok.", source_ids=t.source_ids))
        elif t.status == "CONDITIONAL":
            checks.append(_check("transformation_status", "conditional", f"{t.id} '{label}'.", source_ids=t.source_ids))
        else:
            checks.append(_check("transformation_status", "pass", f"{t.id} '{label}'.", source_ids=t.source_ids))
    elif sm.kind in ("waste", "by_product") and d.role != "collection" and s.material_id == d.material_id:
        checks.append(_check("intended_use", "unknown",
                             "Atık/yan ürün talebinde kullanım amacı (dönüşüm) belirtilmedi; uygunluk değerlendirilemez."))

    # 2) Miktar / birim
    if s.quantity is None or d.quantity is None or not s.unit or not d.unit:
        checks.append(_check("quantity_unit", "unknown", "Miktar veya birim eksik."))
        qty = None
    else:
        qty = convert(s.quantity, s.unit, d.unit)
        if qty is None:
            checks.append(_check("quantity_unit", "unknown",
                                 f"Birimler dönüştürülemiyor ({s.unit} → {d.unit}); yoğunluk/adet ağırlığı bilgisi gerekir, tahmin edilmez."))
        elif qty < d.quantity:
            checks.append(_check("quantity_unit", "pass", f"Arz talebin bir kısmını karşılar ({qty:g}/{d.quantity:g} {d.unit}).",
                                 matched_quantity=qty))
        else:
            checks.append(_check("quantity_unit", "pass", f"Arz talebi karşılar ({d.quantity:g} {d.unit}).",
                                 matched_quantity=d.quantity))

    # 3) Kalite gereksinimleri
    for key, rule in (d.quality_requirements or {}).items():
        if key not in s.quality or s.quality[key] is None:
            checks.append(_check("quality", "unknown", f"Kalite parametresi '{key}' arz tarafında beyan edilmedi."))
        elif _eval_rule(s.quality[key], rule):
            checks.append(_check("quality", "pass", f"'{key}' gereksinimi karşılanıyor."))
        else:
            checks.append(_check("quality", "fail", f"'{key}' = {s.quality[key]!r} gereksinimi ({rule}) karşılamıyor."))

    # 4) Ön işlem
    required = rec.get("pretreatment") or []
    missing_pre = [p for p in required if p not in s.pretreatment_done]
    if missing_pre:
        checks.append(_check("pretreatment", "conditional", "Ön işlem gerekli: " + "; ".join(missing_pre) + "."))

    # 5) Kirlilik
    rules: dict[str, str] = dict(rec.get("contaminant_rules") or {})
    for c in d.accepts_with_pretreatment:
        rules.setdefault(c, "requires_pretreatment")
    for c in d.rejects_contaminants:
        rules[c] = "reject"
    if s.contaminants is None:
        if rules:
            checks.append(_check("contamination", "unknown",
                                 "Kirletici beyanı yok; bu yol için kritik kirleticiler: " + ", ".join(sorted(rules)) + ".",
                                 category="legal_safety"))
    else:
        for c in s.contaminants:
            r = rules.get(c)
            if r == "reject":
                checks.append(_check("contamination", "fail", f"'{c}' kirliliği bu kullanımda kabul edilmez.", category="legal_safety"))
            elif r == "requires_pretreatment":
                checks.append(_check("contamination", "conditional", f"'{c}' kirliliği ön işlemle giderilmeli."))
            else:
                checks.append(_check("contamination", "unknown", f"'{c}' kirliliğinin bu kullanıma etkisi bilgi tabanında yok.",
                                     category="legal_safety"))

    # 6) Lisans
    lic = rec.get("requires_license")
    if lic:
        if lic in d.licenses:
            checks.append(_check("license", "pass", f"Gerekli izin ({lic}) beyan edilmiş.", category="legal_safety"))
        else:
            checks.append(_check("license", "fail", f"Bu işlem için '{lic}' izni gerekli; talep eden tarafta beyan edilmemiş.",
                                 category="legal_safety"))

    # 7) Yasal / güvenlik koşulları (doğrulanması gereken)
    for c in (rec.get("legal_conditions") or []):
        checks.append(_check("legal", "conditional", c, category="legal_safety"))
    for c in (rec.get("safety_conditions") or []):
        checks.append(_check("safety", "conditional", c, category="legal_safety"))

    # 8) Kapasite
    if d.processing_capacity is not None and qty is not None and qty > d.processing_capacity:
        checks.append(_check("capacity", "conditional", f"İşleme kapasitesi ({d.processing_capacity:g} {d.unit}) arzdan düşük."))

    return _finish(checks, t, s, d)


def _finish(checks: list[dict], t: Transformation | None, s: SupplyIn, d: DemandIn) -> dict:
    statuses = {c["status"] for c in checks}
    if "fail" in statuses:
        result = R.NOT_SUITABLE
    elif "unknown" in statuses:
        result = R.INSUFFICIENT_INFO
    elif "conditional" in statuses:
        result = R.CONDITIONAL
    else:
        result = R.SUITABLE
    n = len(checks) or 1
    score = round(sum({"pass": 1, "conditional": 0.5}.get(c["status"], 0) for c in checks) / n, 3)
    blocking = [c for c in checks if c["status"] == "fail"]
    missing = [c["message"] for c in checks if c["status"] == "unknown"]
    inputs = [s.provenance_status, d.provenance_status]
    if t is not None:
        inputs.append(P.VERIFIED.value if t.source_ids else P.ASSUMED.value)
    matched = next((c.get("matched_quantity") for c in checks if c["code"] == "quantity_unit"), None)
    return {
        "result": result.value,
        "result_tr": COMPATIBILITY_TR[result.value],
        "transformation_id": t.id if t else None,
        "checks": checks,
        "blocking_reasons": [c["message"] for c in blocking],
        "missing_information": missing,
        "requirements": [c["message"] for c in checks if c["status"] == "conditional"],
        "matched_quantity": matched,
        "unit": d.unit,
        "informative_score": score,
        "score_note": "Skor yalnızca bilgilendiricidir; sonucu değiştirmez. Yasal/güvenlik engelleri skorla aşılamaz.",
        "provenance": provenance(P.CALCULATED, source="DÖNGÜ2053 kural tabanlı uyumluluk motoru v0.2", derived_from=inputs,
                                 source_ids=t.source_ids if t else []),
        "disclaimer": "Bu sonuç bir ön elemedir; fiziksel/laboratuvar doğrulaması ve mevzuat kontrolü yerine geçmez.",
    }
