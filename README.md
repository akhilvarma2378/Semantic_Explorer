# VectorLens MVP 1

VectorLens is a visual playground for understanding vector search metrics. This MVP includes a FastAPI backend and a React + TypeScript frontend.

## Included

- Manual 2D demo dataset
- Toy text-to-vector mapping in the backend
- Cosine similarity, dot product, Euclidean distance, and Manhattan distance
- Top-k vector search
- Metric comparison table
- Formula explanation panel
- SVG vector-space visualization

## Run locally

### Backend

```bash
cd backend
python -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
uvicorn app.main:app --reload
```

Open API docs at `http://localhost:8000/docs`.

### Frontend

```bash
cd frontend
npm install
npm run dev
```

Open the app at `http://localhost:5173`.

## Docker Compose

```bash
docker compose up --build
```

## API endpoints

```text
GET  /health
GET  /api/metrics
GET  /api/datasets
GET  /api/datasets/tech_articles
POST /api/search
POST /api/compare
POST /api/explain
```

## MVP 1 flow

1. Type a query such as `best laptop for machine learning`.
2. Select a metric.
3. Choose Top K.
4. Click Search.
5. Inspect the vector plot, ranked results, formula explanation, and metric comparison.
