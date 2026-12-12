from __future__ import annotations

from collections import Counter

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.db.models import Demand, Material, Organization, Source, Supply, Transformation


def statistics(db: Session) -> dict:
    mats = list(db.scalars(select(Material)))
    trs = list(db.scalars(select(Transformation)))
    srcs = list(db.scalars(select(Source)))
    orgs = list(db.scalars(select(Organization)))
    source_materials = [m for m in mats if m.kind in ("waste", "by_product")]
    return {
        "materials": {
            "total": len(mats),
            "source_materials": len(source_materials),
            "source_materials_with_sources": sum(1 for m in source_materials if m.source_ids),
            "by_verification_status": dict(Counter(m.verification_status for m in mats)),
            "by_category": dict(Counter(m.category for m in mats)),
            "by_kind": dict(Counter(m.kind for m in mats)),
            "with_waste_code": sum(1 for m in mats if (m.record or {}).get("waste_code")),
        },
        "transformations": {
            "total": len(trs),
            "by_status": dict(Counter(t.status for t in trs)),
            "with_sources": sum(1 for t in trs if t.source_ids),
            "with_yield": sum(1 for t in trs if (t.record or {}).get("yield_value")),
        },
        "sources": {"total": len(srcs), "by_kind": dict(Counter(s.kind for s in srcs)),
                    "by_review_depth": dict(Counter(s.review_depth for s in srcs))},
        "organizations": {"total": len(orgs), "simulated": sum(1 for o in orgs if o.provenance_status == "SIMULATED"),
                          "by_type": dict(Counter(o.org_type for o in orgs))},
        "supplies": {"total": len(list(db.scalars(select(Supply.id)))),
                     "by_provenance": dict(Counter(db.scalars(select(Supply.provenance_status))))},
        "demands": {"total": len(list(db.scalars(select(Demand.id)))),
                    "by_provenance": dict(Counter(db.scalars(select(Demand.provenance_status))))},
    }
