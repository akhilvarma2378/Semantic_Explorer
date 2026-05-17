from __future__ import annotations

import re
from typing import List, Optional


# Educational toy vectorizer for the MVP.
# This is NOT a real embedding model. It maps common keywords to 2D demo vectors
# so your UI can work before adding SentenceTransformers or a vector database.
KEYWORD_VECTORS = {
    "ai": [0.92, 0.72],
    "artificial": [0.92, 0.72],
    "machine": [0.82, 0.34],
    "learning": [0.82, 0.34],
    "ml": [0.82, 0.34],
    "deep": [0.24, 0.86],
    "neural": [0.24, 0.86],
    "gpu": [0.94, 0.76],
    "laptop": [0.88, 0.42],
    "workstation": [0.24, 0.86],
    "pc": [0.52, -0.82],
    "hardware": [0.78, 0.18],
    "student": [-0.24, -0.78],
    "budget": [-0.24, -0.78],
    "tensorflow": [-0.70, 0.16],
    "performance": [-0.58, 0.22],
    "vector": [-0.48, 0.80],
    "database": [-0.48, 0.80],
    "embedding": [-0.48, 0.80],
    "python": [-0.18, 1.08],
    "visualization": [-0.18, 1.08],
    "react": [-0.94, -0.44],
    "dashboard": [-0.94, -0.44],
    "frontend": [-0.94, -0.44],
    "cloud": [1.12, -0.92],
    "deployment": [1.12, -0.92],
    "deploy": [1.12, -0.92],
    "cooking": [-1.18, 0.02],
    "pasta": [-1.18, 0.02],
    "travel": [0.06, -1.08],
    "packing": [0.06, -1.08],
}


def validate_vector(vector: List[float], dimensions: int) -> List[float]:
    if len(vector) != dimensions:
        raise ValueError(f"Expected a {dimensions}D vector, got {len(vector)}D.")
    return [float(value) for value in vector]


def tokenize(text: str) -> List[str]:
    return re.findall(r"[a-z0-9]+", text.lower())


def fallback_vector_from_text(text: str, dimensions: int) -> List[float]:
    """Create a stable fallback vector for unknown demo text.

    This keeps the MVP usable even when the query has no known keywords.
    Replace this with a real embedding model in the next phase.
    """
    if dimensions != 2:
        return [0.0 for _ in range(dimensions)]

    stripped = text.strip()
    if not stripped:
        return [0.0, 0.0]

    even_sum = sum(ord(ch) for index, ch in enumerate(stripped) if index % 2 == 0)
    odd_sum = sum(ord(ch) for index, ch in enumerate(stripped) if index % 2 == 1)
    x = ((even_sum % 240) / 100.0) - 1.2
    y = ((odd_sum % 240) / 100.0) - 1.2
    return [round(x, 4), round(y, 4)]


def embed_query_text(query: str, dimensions: int = 2) -> List[float]:
    tokens = tokenize(query)
    vectors = [KEYWORD_VECTORS[token] for token in tokens if token in KEYWORD_VECTORS]

    if not vectors:
        return fallback_vector_from_text(query, dimensions)

    if dimensions != 2:
        raise ValueError("The MVP keyword vectorizer only supports 2D vectors.")

    x = sum(vector[0] for vector in vectors) / len(vectors)
    y = sum(vector[1] for vector in vectors) / len(vectors)
    return [round(x, 4), round(y, 4)]


def resolve_query_vector(
    *,
    query_vector: Optional[List[float]],
    query: Optional[str],
    dimensions: int,
) -> List[float]:
    if query_vector is not None:
        return validate_vector(query_vector, dimensions)

    if query and query.strip():
        return validate_vector(embed_query_text(query, dimensions), dimensions)

    raise ValueError("Provide either query_vector or query.")
