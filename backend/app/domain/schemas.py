"""Pydantic şemaları — hem bilgi tabanı doğrulaması hem API girdi/çıktıları."""
from __future__ import annotations

from typing import Any, Literal

from pydantic import BaseModel, ConfigDict, Field, HttpUrl, field_validator, model_validator

from app.domain.enums import MATERIAL_CATEGORIES, MATERIAL_KINDS, ProvenanceStatus, TransformationStatus, Unit

ID_PATTERN = r"^[a-z0-9_]{2,64}$"


# ---------------------------------------------------------------- Bilgi tabanı (dosya doğrulaması)
class Claim(BaseModel):
    """Kaynaklı teknik iddia. Kaynaksız iddia kabul edilmez."""

    model_config = ConfigDict(extra="forbid")
    text: str = Field(min_length=3)
    source_ids: list[str] = Field(min_length=1)


class SourceRecord(BaseModel):
    model_config = ConfigDict(extra="forbid")
    id: str = Field(pattern=r"^S\d{2,3}$")
    kind: str
    title: str
    publisher: str | None
    url: HttpUrl
    published: str | None
    accessed: str
    review_depth: Literal["search_snippet", "abstract", "full_text"]
    supports: str
    scope: str | None


class MaterialRecord(BaseModel):
    model_config = ConfigDict(extra="forbid")
    id: str = Field(pattern=ID_PATTERN)
    name_tr: str
    name_en: str
    aliases: list[str] = []
    category: str
    kind: str
    description: str | None = None
    source_sectors: list[str] = []
    physical_properties: list[Claim] | None = None
    chemical_properties: list[Claim] | None = None
    units: list[Unit] = Field(min_length=1)
    primary_unit: Unit
    potential_uses: list[Claim] | None = None
    pretreatment: list[Claim] | None = None
    quality_requirements: list[Claim] | None = None
    storage: list[Claim] | None = None
    transport: list[Claim] | None = None
    risks: list[Claim] | None = None
    technical_validation: list[str] | None = None
    hazard_class: str | None = None
    waste_code: str | None = None
    source_ids: list[str] = []
    verification_status: ProvenanceStatus

    @field_validator("category")
    @classmethod
    def _cat(cls, v: str) -> str:
        if v not in MATERIAL_CATEGORIES:
            raise ValueError(f"bilinmeyen kategori: {v}")
        return v

    @field_validator("kind")
    @classmethod
    def _kind(cls, v: str) -> str:
        if v not in MATERIAL_KINDS:
            raise ValueError(f"bilinmeyen tür: {v}")
        return v

    @model_validator(mode="after")
    def _consistency(self) -> "MaterialRecord":
        if self.primary_unit not in self.units:
            raise ValueError("primary_unit, units listesinde olmalı")
        if self.verification_status == ProvenanceStatus.VERIFIED and not self.source_ids:
            raise ValueError("VERIFIED kayıt en az bir kaynak içermeli")
        return self


class TransformationRecord(BaseModel):
    model_config = ConfigDict(extra="forbid")
    id: str = Field(pattern=r"^T\d{2,3}$")
    input: str
    process: str
    output: str
    facility: str | None = None
    pretreatment: list[str] = []
    quality_conditions: list[str] = []
    safety_conditions: list[str] = []
    legal_conditions: list[str] = []
    yield_value: dict | None = None  # yalnızca kaynakta açıkça geçerse: {value, unit, source_ids}
    status: TransformationStatus
    evidence_level: str | None = None
    source_ids: list[str] = []
    notes: str | None = None
    contaminant_rules: dict[str, Literal["requires_pretreatment", "reject"]] = {}
    requires_license: str | None = None

    @model_validator(mode="after")
    def _evidence(self) -> "TransformationRecord":
        if self.status == TransformationStatus.SOURCE_SUPPORTED and not self.source_ids:
            raise ValueError("SOURCE_SUPPORTED ilişki kaynak içermeli")
        if self.yield_value is not None and not self.yield_value.get("source_ids"):
            raise ValueError("verim değeri ancak kaynakla yazılabilir")
        return self


# ---------------------------------------------------------------- API girdileri
def _user_only(v: ProvenanceStatus | None) -> ProvenanceStatus | None:
    if v is not None and v != ProvenanceStatus.USER_PROVIDED:
        raise ValueError("Kullanıcı girdisi yalnızca USER_PROVIDED olabilir; VERIFIED/SIMULATED vb. dışarıdan atanamaz")
    return v


class SupplyCreate(BaseModel):
    """Kullanıcı arzı. Köken her zaman USER_PROVIDED olarak kaydedilir."""

    model_config = ConfigDict(extra="forbid")
    organization_id: str = Field(pattern=ID_PATTERN)
    material_id: str = Field(pattern=ID_PATTERN)
    quantity: float = Field(gt=0, le=1_000_000)
    unit: Unit
    continuity: Literal["continuous", "weekly", "monthly", "seasonal", "one_off"] | None = None
    quality: dict[str, Any] = {}
    contaminants: list[str] | None = None
    pretreatment_done: list[str] = []
    note: str | None = Field(default=None, max_length=500)
    provenance_status: ProvenanceStatus | None = None

    @field_validator("provenance_status")
    @classmethod
    def _no_self_verify(cls, v: ProvenanceStatus | None) -> ProvenanceStatus | None:
        return _user_only(v)


class DemandCreate(BaseModel):
    model_config = ConfigDict(extra="forbid")
    organization_id: str = Field(pattern=ID_PATTERN)
    material_id: str = Field(pattern=ID_PATTERN)
    quantity: float = Field(gt=0, le=1_000_000)
    unit: Unit
    role: Literal["use", "collection"] = "use"
    intended_transformation: str | None = Field(default=None, pattern=r"^T\d{2,3}$")
    quality_requirements: dict[str, dict[str, Any]] = {}
    accepts_with_pretreatment: list[str] = []
    rejects_contaminants: list[str] = []
    processing_capacity: float | None = Field(default=None, gt=0)
    note: str | None = Field(default=None, max_length=500)
    provenance_status: ProvenanceStatus | None = None

    @field_validator("provenance_status")
    @classmethod
    def _no_self_verify(cls, v: ProvenanceStatus | None) -> ProvenanceStatus | None:
        return _user_only(v)

    @field_validator("quality_requirements")
    @classmethod
    def _rules(cls, v: dict[str, dict[str, Any]]) -> dict[str, dict[str, Any]]:
        for key, rule in v.items():
            bad = set(rule) - {"min", "max", "in", "eq"}
            if bad or not rule:
                raise ValueError(f"{key}: kural yalnızca min/max/in/eq içerebilir")
        return v


class SupplySpec(BaseModel):
    """Uyumluluk kontrolü için satır içi arz tanımı (kaydedilmez)."""

    model_config = ConfigDict(extra="forbid")
    material_id: str
    quantity: float | None = Field(default=None, gt=0)
    unit: Unit | None = None
    quality: dict[str, Any] = {}
    contaminants: list[str] | None = None
    pretreatment_done: list[str] = []
    provenance_status: ProvenanceStatus = ProvenanceStatus.USER_PROVIDED


class DemandSpec(BaseModel):
    model_config = ConfigDict(extra="forbid")
    material_id: str
    quantity: float | None = Field(default=None, gt=0)
    unit: Unit | None = None
    role: Literal["use", "collection"] = "use"
    intended_transformation: str | None = None
    quality_requirements: dict[str, dict[str, Any]] = {}
    accepts_with_pretreatment: list[str] = []
    rejects_contaminants: list[str] = []
    processing_capacity: float | None = Field(default=None, gt=0)
    licenses: list[str] = []
    provenance_status: ProvenanceStatus = ProvenanceStatus.USER_PROVIDED


class CompatibilityRequest(BaseModel):
    """Ya kayıtlı arz/talep kimliği ya da satır içi tanım verilir."""

    model_config = ConfigDict(extra="forbid")
    supply_id: int | None = None
    demand_id: int | None = None
    supply: SupplySpec | None = None
    demand: DemandSpec | None = None

    @model_validator(mode="after")
    def _one_of(self) -> "CompatibilityRequest":
        if (self.supply_id is None) == (self.supply is None):
            raise ValueError("supply_id veya supply alanlarından tam olarak biri verilmeli")
        if (self.demand_id is None) == (self.demand is None):
            raise ValueError("demand_id veya demand alanlarından tam olarak biri verilmeli")
        return self
