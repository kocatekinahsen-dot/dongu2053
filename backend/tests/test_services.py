"""Birim, köken ve uyumluluk kuralları."""
import pytest

from app.domain.enums import ProvenanceStatus as P
from app.services.compatibility import DemandIn, SupplyIn, check_compatibility
from app.services.provenance import effective_status, promote, provenance, weakest
from app.services.units import convert


# ----------------------------------------------------------------- birimler
def test_unit_conversion_same_dimension():
    assert convert(1500, "kg", "ton") == pytest.approx(1.5)
    assert convert(2, "m3", "litre") == pytest.approx(2000)


def test_unit_conversion_cross_dimension_is_not_guessed():
    assert convert(100, "litre", "ton") is None
    assert convert(3, "adet", "kg") is None


# ----------------------------------------------------------------- köken
def test_calculated_from_simulated_stays_simulated():
    assert effective_status(P.CALCULATED, [P.SIMULATED, P.VERIFIED]) == P.SIMULATED
    p = provenance(P.CALCULATED, source="t", derived_from=[P.SIMULATED])
    assert p["status"] == "CALCULATED" and p["effective_status"] == "SIMULATED" and p["kind"] == "computed"


def test_weakest_order():
    assert weakest([P.VERIFIED, P.USER_PROVIDED]) == P.USER_PROVIDED
    assert weakest([P.VERIFIED, P.ASSUMED, P.AI_EXTRACTED]) == P.ASSUMED
    assert weakest([]) == P.UNKNOWN


def test_ai_extracted_never_auto_verified():
    with pytest.raises(ValueError):
        promote(P.AI_EXTRACTED, P.VERIFIED)
    assert promote(P.AI_EXTRACTED, P.VERIFIED, evidence_source_ids=["S01"]) == P.VERIFIED


# ----------------------------------------------------------------- uyumluluk
def _s(**kw):
    base = dict(material_id="coffee", quantity=9, unit="ton", quality={"collection_interval_hours": 24}, contaminants=[])
    base.update(kw)
    return SupplyIn(**base)


def _d(**kw):
    base = dict(material_id="coffee", quantity=9, unit="ton", intended_transformation="T01",
                quality_requirements={"collection_interval_hours": {"max": 24}})
    base.update(kw)
    return DemandIn(**base)


def test_coffee_to_mushroom_conditional(db):
    r = check_compatibility(db, _s(), _d())
    assert r["result"] in ("SUITABLE", "CONDITIONAL")
    assert r["transformation_id"] == "T01"
    assert r["provenance"]["status"] == "CALCULATED"


def test_quality_failure_is_not_suitable(db):
    r = check_compatibility(db, _s(quality={"collection_interval_hours": 72}), _d())
    assert r["result"] == "NOT_SUITABLE"
    assert r["result_tr"] == "Uygun değil"


def test_missing_quality_is_insufficient_info(db):
    r = check_compatibility(db, _s(quality={}), _d())
    assert r["result"] == "INSUFFICIENT_INFO"
    assert r["missing_information"]


def test_material_mismatch(db):
    r = check_compatibility(db, _s(material_id="sawdust"), _d())
    assert r["result"] == "NOT_SUITABLE"


def test_kg_to_ton_conversion_in_check(db):
    r = check_compatibility(db, _s(quantity=4500, unit="kg"), _d())
    q = next(c for c in r["checks"] if c["code"] == "quantity_unit")
    assert q["status"] == "pass" and q["matched_quantity"] == pytest.approx(4.5)


def test_unconvertible_units_insufficient(db):
    r = check_compatibility(db, SupplyIn("oil", 500, "litre", contaminants=[]),
                            DemandIn("oil", 1, "kg", intended_transformation="T11"))
    assert r["result"] == "INSUFFICIENT_INFO"


def test_legal_block_not_overridden_by_score(db):
    # Gıda atığı → hayvan yemi (T09): her şey eksiksiz olsa bile uygun değil
    r = check_compatibility(db, SupplyIn("foodwaste", 10, "ton", contaminants=[]),
                            DemandIn("foodwaste", 10, "ton", intended_transformation="T09"))
    assert r["result"] == "NOT_SUITABLE"
    assert r["informative_score"] > 0  # skor > 0 olsa da sonuç değişmez
    assert r["blocking_reasons"]


def test_contaminant_reject(db):
    r = check_compatibility(db, SupplyIn("sawdust", 5, "ton", contaminants=["paint"]),
                            DemandIn("sawdust", 5, "ton", intended_transformation="T25"))
    assert r["result"] == "NOT_SUITABLE"


def test_contaminant_requires_pretreatment(db):
    r = check_compatibility(db, SupplyIn("swarf", 5, "ton", contaminants=["oil"]),
                            DemandIn("swarf", 5, "ton", intended_transformation="T15"))
    assert r["result"] == "CONDITIONAL"


def test_undeclared_contaminants_insufficient(db):
    r = check_compatibility(db, SupplyIn("swarf", 5, "ton", contaminants=None),
                            DemandIn("swarf", 5, "ton", intended_transformation="T15"))
    assert r["result"] == "INSUFFICIENT_INFO"


def test_missing_license_blocks(db):
    s = SupplyIn("ewaste", 1, "ton", contaminants=[])
    assert check_compatibility(db, s, DemandIn("ewaste", 1, "ton", intended_transformation="T42"))["result"] == "NOT_SUITABLE"
    ok = check_compatibility(db, s, DemandIn("ewaste", 1, "ton", intended_transformation="T42", licenses=["weee_treatment"]))
    assert ok["result"] != "NOT_SUITABLE"


def test_capacity_shortfall_conditional(db):
    r = check_compatibility(db, SupplyIn("cardboard", 10, "ton", contaminants=[]),
                            DemandIn("cardboard", 10, "ton", role="collection", processing_capacity=4))
    assert r["result"] == "CONDITIONAL"
    assert any(c["code"] == "capacity" for c in r["checks"])


def test_research_needed_is_insufficient(db):
    r = check_compatibility(db, SupplyIn("foodwaste", 10, "ton", contaminants=[]),
                            DemandIn("foodwaste", 10, "ton", intended_transformation="T10"))
    assert r["result"] == "INSUFFICIENT_INFO"


def test_waste_without_intended_use_insufficient(db):
    r = check_compatibility(db, SupplyIn("steel_slag", 10, "ton", contaminants=[]), DemandIn("steel_slag", 10, "ton"))
    assert r["result"] == "INSUFFICIENT_INFO"


def test_compatibility_result_provenance_inherits_simulation(db):
    r = check_compatibility(db, _s(provenance_status="SIMULATED"), _d(provenance_status="SIMULATED"))
    assert r["provenance"]["effective_status"] == "SIMULATED"
