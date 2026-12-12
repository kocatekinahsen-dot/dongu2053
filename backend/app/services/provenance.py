"""Veri kökeni (provenance) izleme.

Kural: Hesaplanan bir sonucun etkin güveni, girdilerinin EN ZAYIFINDAN yüksek olamaz.
Simülasyon girdisiyle hesaplanan sonuç 'CALCULATED' olarak etiketlenir ama
effective_status 'SIMULATED' kalır. AI_EXTRACTED hiçbir zaman otomatik VERIFIED olmaz.
"""
from __future__ import annotations

from collections.abc import Iterable

from app.domain.enums import ProvenanceStatus as P

# yüksek → düşük güven
TRUST_ORDER: list[P] = [P.VERIFIED, P.USER_PROVIDED, P.CALCULATED, P.AI_EXTRACTED, P.ASSUMED, P.SIMULATED, P.UNKNOWN]
_RANK = {s: i for i, s in enumerate(TRUST_ORDER)}

# Frontend DataProvenance.kind sözlüğü ile uyum
FRONTEND_KIND = {
    P.VERIFIED: "real",
    P.USER_PROVIDED: "user",
    P.AI_EXTRACTED: "ai",
    P.CALCULATED: "computed",
    P.SIMULATED: "simulation",
    P.ASSUMED: "assumption",
    P.UNKNOWN: "unknown",
}

LABEL_TR = {
    P.VERIFIED: "Doğrulanmış (kaynaklı)",
    P.USER_PROVIDED: "Kullanıcı beyanı",
    P.AI_EXTRACTED: "AI çıkarımı (doğrulanmamış)",
    P.CALCULATED: "Hesaplanmış",
    P.SIMULATED: "Simülasyon",
    P.ASSUMED: "Varsayım",
    P.UNKNOWN: "Bilinmiyor",
}


def weakest(statuses: Iterable[P | str]) -> P:
    items = [P(s) for s in statuses]
    if not items:
        return P.UNKNOWN
    return max(items, key=lambda s: _RANK[s])


def effective_status(status: P | str, derived_from: Iterable[P | str] = ()) -> P:
    """Hesaplanan sonuç için etkin köken: girdilerin en zayıfı (CALCULATED kendisi tavan değildir)."""
    s = P(status)
    inputs = [P(x) for x in derived_from]
    if s == P.CALCULATED:
        return weakest(inputs) if inputs else P.CALCULATED
    return weakest([s, *inputs])


def promote(current: P | str, target: P | str, *, evidence_source_ids: list[str] | None = None) -> P:
    """Köken yükseltme. AI çıkarımı ya da herhangi bir kayıt yalnızca kaynak kanıtıyla VERIFIED olabilir."""
    cur, tgt = P(current), P(target)
    if tgt == P.VERIFIED and not evidence_source_ids:
        raise ValueError(f"{cur.value} → VERIFIED yükseltmesi kaynak kanıtı olmadan yapılamaz")
    return tgt


def provenance(status: P | str, *, source: str, derived_from: Iterable[P | str] = (), source_ids: list[str] | None = None,
               note: str | None = None, updated_at: str | None = None) -> dict:
    s = P(status)
    inputs = sorted({P(x) for x in derived_from}, key=lambda x: _RANK[x])
    eff = effective_status(s, inputs)
    out = {
        "status": s.value,
        "effective_status": eff.value,
        "derived_from": [x.value for x in inputs],
        "kind": FRONTEND_KIND[s],
        "label": LABEL_TR[s],
        "source": source,
        "source_ids": source_ids or [],
    }
    if note:
        out["note"] = note
    if updated_at:
        out["updatedAt"] = updated_at
    return out
