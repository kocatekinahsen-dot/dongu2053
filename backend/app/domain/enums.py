"""Alan sabitleri: köken (provenance), dönüşüm durumu, uyumluluk sonucu, birimler."""
from __future__ import annotations

from enum import Enum


class ProvenanceStatus(str, Enum):
    VERIFIED = "VERIFIED"
    USER_PROVIDED = "USER_PROVIDED"
    AI_EXTRACTED = "AI_EXTRACTED"
    CALCULATED = "CALCULATED"
    SIMULATED = "SIMULATED"
    ASSUMED = "ASSUMED"
    UNKNOWN = "UNKNOWN"


class TransformationStatus(str, Enum):
    SOURCE_SUPPORTED = "SOURCE_SUPPORTED"
    CONDITIONAL = "CONDITIONAL"
    RESEARCH_NEEDED = "RESEARCH_NEEDED"
    NOT_SUITABLE = "NOT_SUITABLE"


TRANSFORMATION_STATUS_TR = {
    "SOURCE_SUPPORTED": "Kaynakla desteklenen",
    "CONDITIONAL": "Koşullu uygun",
    "RESEARCH_NEEDED": "Araştırma gerekli",
    "NOT_SUITABLE": "Uygun değil",
}


class CompatibilityResult(str, Enum):
    SUITABLE = "SUITABLE"
    CONDITIONAL = "CONDITIONAL"
    NOT_SUITABLE = "NOT_SUITABLE"
    INSUFFICIENT_INFO = "INSUFFICIENT_INFO"


COMPATIBILITY_TR = {
    "SUITABLE": "Uygun",
    "CONDITIONAL": "Koşullu uygun",
    "NOT_SUITABLE": "Uygun değil",
    "INSUFFICIENT_INFO": "Yetersiz bilgi",
}


class Unit(str, Enum):
    kg = "kg"
    ton = "ton"
    litre = "litre"
    m3 = "m3"
    adet = "adet"
    MWh = "MWh"


MATERIAL_CATEGORIES = (
    "organic", "food_residue", "metal_steel", "wood", "textile", "plastic",
    "glass", "paper", "electronics", "used_oil", "construction", "reusable",
)
MATERIAL_KINDS = ("waste", "by_product", "intermediate", "product")
