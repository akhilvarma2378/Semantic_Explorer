from fastapi.testclient import TestClient

from app.main import app

client = TestClient(app)


def test_health() -> None:
    response = client.get("/health")
    assert response.status_code == 200
    assert response.json()["status"] == "ok"


def test_search_with_explicit_vector() -> None:
    response = client.post(
        "/api/search",
        json={
            "dataset_id": "tech_articles",
            "query_vector": [0.8, 0.6],
            "metric": "cosine",
            "top_k": 3,
        },
    )
    assert response.status_code == 200
    body = response.json()
    assert body["metric"] == "cosine"
    assert len(body["results"]) == 3
    assert body["points"][0]["kind"] == "query"


def test_compare_metrics() -> None:
    response = client.post(
        "/api/compare",
        json={
            "dataset_id": "tech_articles",
            "query": "best laptop for machine learning",
            "top_k": 4,
        },
    )
    assert response.status_code == 200
    body = response.json()
    assert set(body["metrics"]) == {"cosine", "dot", "euclidean", "manhattan"}
    assert len(body["comparison"]) >= 4


def test_explain_score() -> None:
    response = client.post(
        "/api/explain",
        json={
            "dataset_id": "tech_articles",
            "query_vector": [0.8, 0.6],
            "item_id": "doc_001",
            "metric": "cosine",
        },
    )
    assert response.status_code == 200
    body = response.json()
    assert body["metric"] == "cosine"
    assert body["formula"].startswith("cosine")
    assert len(body["steps"]) > 0
