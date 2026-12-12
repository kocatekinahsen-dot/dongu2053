"""Birim dönüşümü. Yalnızca aynı boyuttaki birimler dönüştürülür; yoğunluk TAHMİN EDİLMEZ."""
from __future__ import annotations

# birim -> (boyut, temel birime çarpan)
_UNITS: dict[str, tuple[str, float]] = {
    "kg": ("mass", 0.001),
    "ton": ("mass", 1.0),
    "litre": ("volume", 0.001),
    "m3": ("volume", 1.0),
    "adet": ("count", 1.0),
    "MWh": ("energy", 1.0),
}


def dimension(unit: str) -> str | None:
    u = _UNITS.get(unit)
    return u[0] if u else None


def convert(quantity: float, from_unit: str, to_unit: str) -> float | None:
    """Dönüştürülemiyorsa None döner (ör. litre→ton yoğunluk bilgisi olmadan)."""
    a, b = _UNITS.get(from_unit), _UNITS.get(to_unit)
    if a is None or b is None or a[0] != b[0]:
        return None
    return quantity * a[1] / b[1]
