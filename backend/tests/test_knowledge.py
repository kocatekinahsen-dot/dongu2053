"""Bilgi tabanı bütünlüğü ve güvenilirlik kuralları."""
import copy

import pytest
from pydantic import ValidationError

from app.domain.schemas import MaterialRecord, TransformationRecord
from app.knowledge.loader import KnowledgeValidationError, load_knowledge, load_pilot, validate_references
from app.seed.seed import validate_pilot


@pytest.fixture(scope="module")
def kb():
    return load_knowledge()


def test_minimum_counts(kb):
    sources_materials = [m for m in kb.materials if m.kind in ("waste", "by_product")]
    assert len(sources_materials) >= 30
    assert len(kb.transformations) >= 40
    assert len(kb.sources) >= 20


def test_every_source_has_real_url_and_access_date(kb):
    for s in kb.sources:
        assert str(s.url).startswith("https://")
        assert s.accessed
        assert s.review_depth in ("search_snippet", "abstract", "full_text")


def test_no_guessed_hazard_or_waste_code(kb):
    # Bu fazda resmî eşleme yapılmadı: tahmin yazılmamalı.
    assert all(m.hazard_class is None and m.waste_code is None for m in kb.materials)


def test_verified_material_requires_source():
    rec = {"id": "x_test", "name_tr": "X", "name_en": "X", "category": "organic", "kind": "waste",
           "units": ["ton"], "primary_unit": "ton", "verification_status": "VERIFIED", "source_ids": []}
    with pytest.raises(ValidationError):
        MaterialRecord.model_validate(rec)


def test_unsourced_claim_rejected():
    rec = {"id": "x_test", "name_tr": "X", "name_en": "X", "category": "organic", "kind": "waste", "units": ["ton"],
           "primary_unit": "ton", "verification_status": "UNKNOWN", "risks": [{"text": "kaynaksız iddia", "source_ids": []}]}
    with pytest.raises(ValidationError):
        MaterialRecord.model_validate(rec)


def test_yield_requires_source():
    with pytest.raises(ValidationError):
        TransformationRecord.model_validate({"id": "T99", "input": "coffee", "process": "p", "output": "compost",
                                             "status": "CONDITIONAL", "yield_value": {"value": 0.5}})


def test_source_supported_requires_source():
    with pytest.raises(ValidationError):
        TransformationRecord.model_validate({"id": "T99", "input": "coffee", "process": "p", "output": "compost",
                                             "status": "SOURCE_SUPPORTED"})


def test_dangling_reference_detected(kb):
    broken = copy.deepcopy(kb)
    broken.transformations[0].source_ids.append("S999")
    with pytest.raises(KnowledgeValidationError):
        validate_references(broken)


def test_not_suitable_examples_present(kb):
    ns = {t.id for t in kb.transformations if t.status.value == "NOT_SUITABLE"}
    assert {"T09", "T26"} <= ns


def test_pilot_is_fully_simulated_and_valid(kb):
    pilot = load_pilot()
    assert 20 <= len(pilot["organizations"]) <= 30
    assert "TEMSİLİ" in pilot["_meta"]["statement"]
    validate_pilot(pilot, kb)


def test_pilot_rejects_bad_unit(kb):
    pilot = load_pilot()
    pilot["organizations"][0]["supplies"][0]["unit"] = "adet"  # atık yağ için geçersiz
    with pytest.raises(KnowledgeValidationError):
        validate_pilot(pilot, kb)
