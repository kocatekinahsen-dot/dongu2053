"""HTTP uç noktaları — Swagger, listeleme, doğrulama, hata yanıtları."""


def test_health(client):
    r = client.get("/api/v1/health")
    assert r.status_code == 200
    body = r.json()
    assert body["status"] == "ok" and body["seeded"] is True
    assert body["modules"]["waste_passport_ai"].startswith("not-connected")


def test_openapi_and_docs(client):
    assert client.get("/docs").status_code == 200
    paths = client.get("/openapi.json").json()["paths"]
    for p in ("/api/v1/materials", "/api/v1/organizations/{org_id}", "/api/v1/compatibility/check", "/api/v1/statistics"):
        assert p in paths


def test_materials_list_search_and_filter(client):
    r = client.get("/api/v1/materials").json()
    assert r["count"] >= 30
    assert client.get("/api/v1/materials", params={"q": "telve"}).json()["items"][0]["id"] == "coffee"
    cat = client.get("/api/v1/materials", params={"category": "textile"}).json()
    assert cat["count"] > 0 and all(m["category"] == "textile" for m in cat["items"])


def test_material_detail_and_404(client):
    m = client.get("/api/v1/materials/coffee").json()
    assert m["provenance"]["status"] == "VERIFIED" and m["source_ids"]
    assert "waste_code" in m["unknown_fields"]
    assert any(t["id"] == "T01" for t in m["transformations_from"])
    r = client.get("/api/v1/materials/yok_boyle")
    assert r.status_code == 404 and r.json()["detail"]["code"] == "not_found"


def test_invalid_category_rejected(client):
    assert client.get("/api/v1/materials", params={"category": "uydurma"}).status_code == 422


def test_organizations_are_simulated(client):
    r = client.get("/api/v1/organizations").json()
    assert 20 <= r["count"] <= 30
    assert all(o["simulation"] and o["provenance"]["status"] == "SIMULATED" for o in r["items"])
    assert all(o["location"] is None for o in r["items"])
    d = client.get("/api/v1/organizations/cafes").json()
    assert d["supplies"] and d["supplies"][0]["provenance"]["status"] == "SIMULATED"
    assert client.get("/api/v1/organizations/yok").status_code == 404


def test_transformations_and_status_filter(client):
    all_ = client.get("/api/v1/transformations").json()
    assert all_["count"] >= 40
    ns = client.get("/api/v1/transformations", params={"status": "NOT_SUITABLE"}).json()
    assert ns["count"] >= 1 and all(t["status"] == "NOT_SUITABLE" for t in ns["items"])
    assert client.get("/api/v1/transformations/T01").json()["input"] == "coffee"


def test_knowledge_graph_and_paths(client):
    g = client.get("/api/v1/knowledge-graph").json()
    assert g["graph"] == "material_transformation" and g["counts"]["edges"] >= 40
    p = client.get("/api/v1/knowledge-graph/paths", params={"source": "coffee", "target": "compost"}).json()
    assert p["count"] >= 1 and p["paths"][0]["materials"][0] == "coffee"
    assert client.get("/api/v1/knowledge-graph/paths", params={"source": "x_yok", "target": "compost"}).status_code == 422


def test_create_supply_forces_user_provenance(client):
    body = {"organization_id": "cafes", "material_id": "coffee", "quantity": 250, "unit": "kg"}
    r = client.post("/api/v1/supplies", json=body)
    assert r.status_code == 201
    assert r.json()["provenance"]["status"] == "USER_PROVIDED"
    listed = client.get("/api/v1/supplies", params={"organization_id": "cafes", "material_id": "coffee"}).json()
    assert any(s["provenance"]["status"] == "USER_PROVIDED" for s in listed["items"])


def test_supply_cannot_claim_verified(client):
    body = {"organization_id": "cafes", "material_id": "coffee", "quantity": 1, "unit": "ton", "provenance_status": "VERIFIED"}
    assert client.post("/api/v1/supplies", json=body).status_code == 422


def test_supply_validation_errors(client):
    base = {"organization_id": "cafes", "material_id": "coffee", "quantity": 1, "unit": "ton"}
    assert client.post("/api/v1/supplies", json={**base, "quantity": -5}).status_code == 422
    assert client.post("/api/v1/supplies", json={**base, "unit": "galon"}).status_code == 422
    assert client.post("/api/v1/supplies", json={**base, "material_id": "yok_malzeme"}).status_code == 422
    assert client.post("/api/v1/supplies", json={**base, "organization_id": "yok_kurulus"}).status_code == 422
    r = client.post("/api/v1/supplies", json={**base, "unit": "litre"})
    assert r.status_code == 422 and r.json()["detail"]["code"] == "invalid_unit"
    assert client.post("/api/v1/supplies", json={**base, "extra": 1}).status_code == 422


def test_create_demand_and_transformation_check(client):
    ok = {"organization_id": "compost", "material_id": "coffee", "quantity": 2, "unit": "ton", "intended_transformation": "T01"}
    assert client.post("/api/v1/demands", json=ok).status_code == 201
    bad = {**ok, "intended_transformation": "T11"}  # T11 girdisi atık yağ
    assert client.post("/api/v1/demands", json=bad).status_code == 422
    rule = {**ok, "quality_requirements": {"x": {"between": 1}}}
    assert client.post("/api/v1/demands", json=rule).status_code == 422


def test_compatibility_endpoint_inline_and_ids(client):
    r = client.post("/api/v1/compatibility/check", json={
        "supply": {"material_id": "foodwaste", "quantity": 5, "unit": "ton", "contaminants": []},
        "demand": {"material_id": "foodwaste", "quantity": 5, "unit": "ton", "intended_transformation": "T09"}})
    assert r.status_code == 200 and r.json()["result"] == "NOT_SUITABLE"
    sup = client.get("/api/v1/supplies", params={"organization_id": "cafes", "material_id": "coffee"}).json()["items"][0]
    dem = client.get("/api/v1/demands", params={"organization_id": "mushroom"}).json()["items"][0]
    r2 = client.post("/api/v1/compatibility/check", json={"supply_id": sup["id"], "demand_id": dem["id"]}).json()
    assert r2["result"] in ("SUITABLE", "CONDITIONAL")
    assert r2["provenance"]["effective_status"] == "SIMULATED"


def test_compatibility_request_errors(client):
    assert client.post("/api/v1/compatibility/check", json={}).status_code == 422
    assert client.post("/api/v1/compatibility/check", json={"supply_id": 99999, "demand_id": 1}).status_code == 404
    r = client.post("/api/v1/compatibility/check", json={
        "supply": {"material_id": "bilinmeyen", "quantity": 1, "unit": "ton"},
        "demand": {"material_id": "coffee", "quantity": 1, "unit": "ton"}}).json()
    assert r["result"] == "INSUFFICIENT_INFO"


def test_data_sources_and_statistics(client):
    s = client.get("/api/v1/data-sources").json()
    assert s["count"] >= 20 and all(x["url"].startswith("https://") for x in s["items"])
    assert "Tam metin" in s["review_notice"] and s["research_todo"]
    st = client.get("/api/v1/statistics").json()
    assert st["organizations"]["simulated"] == st["organizations"]["total"]
    assert st["transformations"]["total"] >= 40


def test_city_graph_shape_for_frontend(client):
    g = client.get("/api/v1/city-graph").json()
    org_ids = {o["id"] for o in g["organizations"]}
    mat_ids = {m["id"] for m in g["materials"]}
    assert g["flows"]
    for f in g["flows"]:
        assert f["from"] in org_ids and f["to"] in org_ids and f["materialId"] in mat_ids
        assert f["verification"] in ("literature", "hypothesis")  # hiçbir akış 'verified' değil
        assert f["provenance"]["effective_status"] == "SIMULATED"
    for o in g["organizations"]:
        assert {"x", "y"} <= set(o["layout"]) and o["provenance"]["kind"] == "simulation"
    for m in g["materials"]:
        assert m["category"] in ("organic", "metal", "industrial", "textile", "electronic")
    # Uygun değil eşleşmeler grafa girmez
    assert all(not (f["from"] == "carpentry" and f["to"] == "pellet" and f["materialId"] == "treated_wood_waste") for f in g["flows"])
    assert any(e["material_id"] == "treated_wood_waste" for e in g["excluded"])


def test_ai_endpoint_not_connected_and_no_upload(client):
    r = client.post("/api/v1/passports/analyze", files={"file": ("x.txt", b"abc")})
    assert r.status_code == 501 and r.json()["status"] == "not-connected"


def test_cors_allows_only_configured_origins(client):
    ok = client.options("/api/v1/health", headers={"Origin": "http://localhost:5317", "Access-Control-Request-Method": "GET"})
    assert ok.headers.get("access-control-allow-origin") == "http://localhost:5317"
    bad = client.options("/api/v1/health", headers={"Origin": "https://evil.example", "Access-Control-Request-Method": "GET"})
    assert "access-control-allow-origin" not in bad.headers
    nope = client.options("/api/v1/supplies", headers={"Origin": "http://localhost:5317", "Access-Control-Request-Method": "DELETE"})
    assert nope.status_code == 400


def test_turkish_case_insensitive_search(client):
    a = client.get("/api/v1/materials", params={"q": "ÇELİK"}).json()["count"]
    b = client.get("/api/v1/materials", params={"q": "çelik"}).json()["count"]
    assert a == b and a > 0
