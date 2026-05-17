from __future__ import annotations

from typing import List, Optional

from app.models.schemas import ExplanationResponse, MetricName
from app.services.dataset_service import get_dataset, get_item
from app.services.embedding_service import resolve_query_vector, validate_vector
from app.services.metric_service import (
    calculate_metric,
    dot_product,
    euclidean_distance,
    is_higher_better,
    manhattan_distance,
    metric_info,
    vector_norm,
)


def fmt(value: float) -> str:
    return f"{value:.4f}".rstrip("0").rstrip(".")


def vector_text(vector: List[float]) -> str:
    return "[" + ", ".join(fmt(value) for value in vector) + "]"


def product_terms(q: List[float], x: List[float]) -> str:
    return " + ".join(f"({fmt(q_i)} * {fmt(x_i)})" for q_i, x_i in zip(q, x))


def squared_diff_terms(q: List[float], x: List[float]) -> str:
    return " + ".join(f"({fmt(q_i)} - {fmt(x_i)})^2" for q_i, x_i in zip(q, x))


def absolute_diff_terms(q: List[float], x: List[float]) -> str:
    return " + ".join(f"|{fmt(q_i)} - {fmt(x_i)}|" for q_i, x_i in zip(q, x))


def build_steps(q: List[float], x: List[float], metric: MetricName) -> List[str]:
    if metric == "cosine":
        dot = dot_product(q, x)
        q_norm = vector_norm(q)
        x_norm = vector_norm(x)
        denominator = q_norm * x_norm
        score = 0.0 if denominator == 0 else dot / denominator
        return [
            f"q = {vector_text(q)} and x = {vector_text(x)}",
            f"q . x = {product_terms(q, x)} = {fmt(dot)}",
            f"||q|| = sqrt(sum(q_i^2)) = {fmt(q_norm)}",
            f"||x|| = sqrt(sum(x_i^2)) = {fmt(x_norm)}",
            f"cosine(q, x) = {fmt(dot)} / ({fmt(q_norm)} * {fmt(x_norm)}) = {fmt(score)}",
        ]

    if metric == "dot":
        dot = dot_product(q, x)
        return [
            f"q = {vector_text(q)} and x = {vector_text(x)}",
            f"dot(q, x) = {product_terms(q, x)}",
            f"dot(q, x) = {fmt(dot)}",
        ]

    if metric == "euclidean":
        distance = euclidean_distance(q, x)
        return [
            f"q = {vector_text(q)} and x = {vector_text(x)}",
            f"L2(q, x) = sqrt({squared_diff_terms(q, x)})",
            f"L2(q, x) = {fmt(distance)}",
        ]

    if metric == "manhattan":
        distance = manhattan_distance(q, x)
        return [
            f"q = {vector_text(q)} and x = {vector_text(x)}",
            f"L1(q, x) = {absolute_diff_terms(q, x)}",
            f"L1(q, x) = {fmt(distance)}",
        ]

    raise ValueError(f"Unsupported metric: {metric}")


def explain_score(
    *,
    dataset_id: str,
    metric: MetricName,
    query: Optional[str],
    query_vector: Optional[List[float]],
    item_id: Optional[str],
    item_vector: Optional[List[float]],
) -> ExplanationResponse:
    dataset = get_dataset(dataset_id)
    q = resolve_query_vector(query_vector=query_vector, query=query, dimensions=dataset.dimensions)

    if item_id:
        item = get_item(dataset_id, item_id)
        x = item.vector
    elif item_vector is not None:
        x = validate_vector(item_vector, dataset.dimensions)
    else:
        raise ValueError("Provide either item_id or item_vector.")

    score = calculate_metric(q, x, metric)
    info = metric_info(metric)
    note = "Higher score means more similar." if is_higher_better(metric) else "Lower distance means more similar."

    return ExplanationResponse(
        metric=metric,
        display_name=info.display_name,
        formula=info.formula,
        higher_is_better=info.higher_is_better,
        query_vector=q,
        item_vector=x,
        score=round(float(score), 6),
        steps=build_steps(q, x, metric),
        note=note,
    )
