from __future__ import annotations

import math
from typing import Dict, Iterable, List

from app.models.schemas import MetricInfo, MetricName


METRIC_INFOS: Dict[MetricName, MetricInfo] = {
    "cosine": MetricInfo(
        name="cosine",
        display_name="Cosine Similarity",
        metric_type="similarity",
        higher_is_better=True,
        formula="cosine(q, x) = (q . x) / (||q|| * ||x||)",
        description="Measures vector direction. Useful when magnitude should not dominate the score.",
    ),
    "dot": MetricInfo(
        name="dot",
        display_name="Dot Product",
        metric_type="similarity",
        higher_is_better=True,
        formula="dot(q, x) = sum(q_i * x_i)",
        description="Measures alignment and magnitude together. Larger values mean stronger match.",
    ),
    "euclidean": MetricInfo(
        name="euclidean",
        display_name="Euclidean Distance",
        metric_type="distance",
        higher_is_better=False,
        formula="L2(q, x) = sqrt(sum((q_i - x_i)^2))",
        description="Straight-line distance between two points. Smaller values mean closer points.",
    ),
    "manhattan": MetricInfo(
        name="manhattan",
        display_name="Manhattan Distance",
        metric_type="distance",
        higher_is_better=False,
        formula="L1(q, x) = sum(|q_i - x_i|)",
        description="Grid-like distance across dimensions. Smaller values mean closer points.",
    ),
}


def ensure_same_dimension(q: Iterable[float], x: Iterable[float]) -> None:
    q_list = list(q)
    x_list = list(x)
    if len(q_list) != len(x_list):
        raise ValueError(f"Vector dimensions must match. Got {len(q_list)} and {len(x_list)}.")
    if not q_list:
        raise ValueError("Vectors must not be empty.")


def dot_product(q: List[float], x: List[float]) -> float:
    ensure_same_dimension(q, x)
    return float(sum(q_i * x_i for q_i, x_i in zip(q, x)))


def vector_norm(v: List[float]) -> float:
    if not v:
        raise ValueError("Vector must not be empty.")
    return float(math.sqrt(sum(value * value for value in v)))


def cosine_similarity(q: List[float], x: List[float]) -> float:
    ensure_same_dimension(q, x)
    q_norm = vector_norm(q)
    x_norm = vector_norm(x)
    if q_norm == 0 or x_norm == 0:
        return 0.0
    return dot_product(q, x) / (q_norm * x_norm)


def euclidean_distance(q: List[float], x: List[float]) -> float:
    ensure_same_dimension(q, x)
    return float(math.sqrt(sum((q_i - x_i) ** 2 for q_i, x_i in zip(q, x))))


def manhattan_distance(q: List[float], x: List[float]) -> float:
    ensure_same_dimension(q, x)
    return float(sum(abs(q_i - x_i) for q_i, x_i in zip(q, x)))


def calculate_metric(q: List[float], x: List[float], metric: MetricName) -> float:
    if metric == "cosine":
        return cosine_similarity(q, x)
    if metric == "dot":
        return dot_product(q, x)
    if metric == "euclidean":
        return euclidean_distance(q, x)
    if metric == "manhattan":
        return manhattan_distance(q, x)
    raise ValueError(f"Unsupported metric: {metric}")


def is_higher_better(metric: MetricName) -> bool:
    return METRIC_INFOS[metric].higher_is_better


def metric_info(metric: MetricName) -> MetricInfo:
    return METRIC_INFOS[metric]


def all_metrics() -> List[MetricInfo]:
    return list(METRIC_INFOS.values())
