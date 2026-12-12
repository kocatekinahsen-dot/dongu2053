"""Bilgi tabanı dosyalarını okur ve DOĞRULAR. Hatalı veri sessizce yüklenmez."""
from __future__ import annotations

import json
from dataclasses import dataclass
from pathlib import Path

from app.core.config import KNOWLEDGE_DIR, SEED_DIR
from app.domain.schemas import MaterialRecord, SourceRecord, TransformationRecord


class KnowledgeValidationError(ValueError):
    pass


@dataclass
class KnowledgeBase:
    sources: list[SourceRecord]
    research_todo: list
    materials: list[MaterialRecord]
    transformations: list[TransformationRecord]
    meta: dict


def _read(p: Path) -> dict:
    return json.loads(p.read_text(encoding="utf-8"))


def load_knowledge(directory: Path = KNOWLEDGE_DIR) -> KnowledgeBase:
    src_raw = _read(directory / "sources.json")
    mat_raw = _read(directory / "materials.json")
    tr_raw = _read(directory / "transformations.json")
    sources = [SourceRecord.model_validate(s) for s in src_raw["sources"]]
    materials = [MaterialRecord.model_validate(m) for m in mat_raw["materials"]]
    transformations = [TransformationRecord.model_validate(t) for t in tr_raw["transformations"]]
    kb = KnowledgeBase(sources, src_raw.get("research_todo", []), materials, transformations, mat_raw.get("_meta", {}))
    validate_references(kb)
    return kb


def validate_references(kb: KnowledgeBase) -> None:
    """Çapraz referans denetimi: kimlik tekilliği, kaynak ve malzeme bağlantıları."""
    errors: list[str] = []
    src_ids = {s.id for s in kb.sources}
    mat_ids = [m.id for m in kb.materials]
    if len(src_ids) != len(kb.sources):
        errors.append("yinelenen kaynak kimliği")
    if len(set(mat_ids)) != len(mat_ids):
        errors.append("yinelenen malzeme kimliği")
    tr_ids = [t.id for t in kb.transformations]
    if len(set(tr_ids)) != len(tr_ids):
        errors.append("yinelenen dönüşüm kimliği")
    mats = set(mat_ids)

    def check_sources(owner: str, ids: list[str]) -> None:
        for sid in ids:
            if sid not in src_ids:
                errors.append(f"{owner}: bilinmeyen kaynak {sid}")

    for m in kb.materials:
        check_sources(m.id, m.source_ids)
        for field in ("physical_properties", "chemical_properties", "potential_uses", "pretreatment",
                      "quality_requirements", "storage", "transport", "risks"):
            for claim in getattr(m, field) or []:
                check_sources(f"{m.id}.{field}", claim.source_ids)
    for t in kb.transformations:
        check_sources(t.id, t.source_ids)
        for end in (t.input, t.output):
            if end not in mats:
                errors.append(f"{t.id}: bilinmeyen malzeme {end}")
    if errors:
        raise KnowledgeValidationError("; ".join(errors))


def load_pilot(path: Path = SEED_DIR / "pilot_karabuk.json") -> dict:
    return _read(path)
