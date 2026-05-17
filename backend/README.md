# VectorLens Backend MVP

FastAPI backend for **VectorLens**, a visual playground for vector search metrics.

This MVP uses a small 2D sample dataset so the frontend can immediately visualize vectors without a real embedding model or vector database.

## What this backend supports

- Manual 2D vector dataset
- Query by explicit vector, for example `[0.8, 0.6]`
- Query by demo text, for example `"best laptop for machine learning"`
- Cosine similarity
- Dot product
- Euclidean distance
- Manhattan distance
- Top-k search results
- Metric comparison table
- Step-by-step formula explanation
- Plot-ready points for the UI

## Tech stack

- Python 3.10+
- FastAPI
- Pydantic
- NumPy-ready architecture, although current metric math is simple pure Python
- Pytest

## Folder structure

```text
vectorlens-backend/
  app/
    main.py
    data/
      sample_datasets.json
    models/
      schemas.py
    routes/
      datasets.py
      metrics.py
      search.py
    services/
      dataset_service.py
      embedding_service.py
      explanation_service.py
      metric_service.py
      search_service.py
  tests/
    test_api.py
    test_metrics.py
  requirements.txt
  .env.example
  Dockerfile
  README.md
```

## Local setup

```bash
python -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
uvicorn app.main:app --reload
```

Open the API docs:

```text
http://localhost:8000/docs
```

Health check:

```bash
curl http://localhost:8000/health
```

## API endpoints

### List metrics

```http
GET /api/metrics
```

### List datasets

```http
GET /api/datasets
```

### Get dataset detail

```http
GET /api/datasets/tech_articles
```

### Search

```http
POST /api/search
```

Example using text query:

```bash
curl -X POST http://localhost:8000/api/search \
  -H "Content-Type: application/json" \
  -d '{
    "dataset_id": "tech_articles",
    "query": "best laptop for machine learning",
    "metric": "cosine",
    "top_k": 5
  }'
```

Example using explicit vector:

```bash
curl -X POST http://localhost:8000/api/search \
  -H "Content-Type: application/json" \
  -d '{
    "dataset_id": "tech_articles",
    "query_vector": [0.8, 0.6],
    "metric": "cosine",
    "top_k": 5
  }'
```

### Compare metrics

```http
POST /api/compare
```

```bash
curl -X POST http://localhost:8000/api/compare \
  -H "Content-Type: application/json" \
  -d '{
    "dataset_id": "tech_articles",
    "query": "best laptop for machine learning",
    "top_k": 6,
    "metrics": ["cosine", "dot", "euclidean", "manhattan"]
  }'
```

### Explain formula score

```http
POST /api/explain
```

```bash
curl -X POST http://localhost:8000/api/explain \
  -H "Content-Type: application/json" \
  -d '{
    "dataset_id": "tech_articles",
    "query_vector": [0.8, 0.6],
    "item_id": "doc_001",
    "metric": "cosine"
  }'
```

## Search request shape

```json
{
  "dataset_id": "tech_articles",
  "query": "best laptop for machine learning",
  "query_vector": null,
  "metric": "cosine",
  "top_k": 5,
  "include_all_points": true
}
```

You can send either `query` or `query_vector`.

For the MVP, `query` uses a tiny educational keyword vectorizer in `embedding_service.py`. Replace that later with SentenceTransformers.

## Search response shape

```json
{
  "dataset_id": "tech_articles",
  "query": "best laptop for machine learning",
  "metric": "cosine",
  "metric_info": {
    "name": "cosine",
    "display_name": "Cosine Similarity",
    "metric_type": "similarity",
    "higher_is_better": true,
    "formula": "cosine(q, x) = (q . x) / (||q|| * ||x||)",
    "description": "Measures vector direction. Useful when magnitude should not dominate the score."
  },
  "top_k": 5,
  "query_vector": [0.84, 0.3667],
  "projected_query_vector": [0.84, 0.3667],
  "results": [],
  "points": []
}
```

The `points` array is designed for the frontend scatter plot:

```json
{
  "id": "doc_001",
  "label": "GPU laptop for AI workloads",
  "kind": "result",
  "x": 0.92,
  "y": 0.78,
  "rank": 1,
  "score": 0.96
}
```

## Run tests

```bash
pytest
```

## Docker

```bash
docker build -t vectorlens-api .
docker run -p 8000:8000 vectorlens-api
```

## Next backend upgrades

1. Replace `embedding_service.py` with SentenceTransformers.
2. Add PCA/UMAP projection for high-dimensional embeddings.
3. Store datasets in SQLite/PostgreSQL.
4. Add FAISS or Qdrant as an optional vector index.
5. Add upload endpoint for CSV/JSON datasets.
