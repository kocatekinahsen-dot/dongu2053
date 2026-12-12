"""Malzeme DÖNÜŞÜM grafı (NetworkX). Kuruluş akış grafından AYRIDIR.

Graf kenarı ≠ gerçek dünyada uygulanabilir bağlantı. Her kenar kendi durumunu taşır.
"""
from __future__ import annotations

import networkx as nx
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.db.models import Material, Transformation

STATUS_RANK = {"SOURCE_SUPPORTED": 0, "CONDITIONAL": 1, "RESEARCH_NEEDED": 2, "NOT_SUITABLE": 3}


def build_graph(db: Session) -> nx.MultiDiGraph:
    g = nx.MultiDiGraph()
    for m in db.scalars(select(Material)):
        g.add_node(m.id, name_tr=m.name_tr, category=m.category, kind=m.kind, verification_status=m.verification_status)
    for t in db.scalars(select(Transformation)):
        g.add_edge(t.input_id, t.output_id, key=t.id, id=t.id, process=t.process, status=t.status,
                   evidence_level=t.evidence_level, source_ids=list(t.source_ids or []), facility=t.facility)
    return g


def graph_payload(db: Session, *, include_not_suitable: bool = True) -> dict:
    g = build_graph(db)
    edges = [{"source": u, "target": v, **d} for u, v, d in g.edges(data=True)
             if include_not_suitable or d["status"] != "NOT_SUITABLE"]
    used = {e["source"] for e in edges} | {e["target"] for e in edges}
    nodes = [{"id": n, **d} for n, d in g.nodes(data=True) if n in used]
    return {
        "graph": "material_transformation",
        "nodes": nodes,
        "edges": edges,
        "counts": {"nodes": len(nodes), "edges": len(edges)},
        "notice": "Bu graf malzeme dönüşüm ilişkilerini gösterir. Bir kenarın varlığı, bağlantının gerçek dünyada "
                  "uygulanabilir olduğu anlamına gelmez; her kenarın 'status' alanına bakın.",
    }


def find_paths(db: Session, source: str, target: str, *, max_depth: int = 4, include_not_suitable: bool = False) -> list[dict]:
    g = build_graph(db)
    if source not in g or target not in g:
        raise KeyError(source if source not in g else target)
    h = nx.MultiDiGraph()
    h.add_nodes_from(g.nodes)
    for u, v, k, d in g.edges(keys=True, data=True):
        if include_not_suitable or d["status"] != "NOT_SUITABLE":
            h.add_edge(u, v, key=k, **d)
    out: list[dict] = []
    for path in nx.all_simple_edge_paths(h, source, target, cutoff=max_depth):
        steps = [h.edges[u, v, k] for u, v, k in path]
        weakest = max((s["status"] for s in steps), key=lambda s: STATUS_RANK[s])
        out.append({
            "materials": [path[0][0], *[p[1] for p in path]],
            "transformations": [s["id"] for s in steps],
            "weakest_status": weakest,
            "steps": [{"id": s["id"], "process": s["process"], "status": s["status"], "source_ids": s["source_ids"]} for s in steps],
        })
    out.sort(key=lambda p: (STATUS_RANK[p["weakest_status"]], len(p["transformations"])))
    return out
