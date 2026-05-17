from __future__ import annotations

from typing import Dict, List, Tuple

from app.models.schemas import (
    CompareItem,
    CompareResponse,
    DatasetItem,
    MetricName,
    MetricRanking,
    PlotPoint,
    SearchResponse,
    SearchResult,
)
from app.services.dataset_service import get_dataset
from app.services.embedding_service import resolve_query_vector
from app.services.metric_service import calculate_metric, is_higher_better, metric_info


def rounded(value: float, digits: int = 6) -> float:
    return round(float(value), digits)


def score_items(query_vector: List[float], items: List[DatasetItem], metric: MetricName) -> List[SearchResult]:
    scored: List[SearchResult] = []

    for item in items:
        score = calculate_metric(query_vector, item.vector, metric)
        scored.append(
            SearchResult(
                id=item.id,
                title=item.title,
                content=item.content,
                score=rounded(score),
                rank=0,
                metric=metric,
                vector=item.vector,
                projected_vector=item.projected_vector,
                metadata=item.metadata,
            )
        )

    reverse = is_higher_better(metric)
    scored.sort(key=lambda result: result.score, reverse=reverse)

    for index, result in enumerate(scored, start=1):
        result.rank = index

    return scored


def build_plot_points(
    *,
    query_vector: List[float],
    all_items: List[DatasetItem],
    top_results: List[SearchResult],
    include_all_points: bool,
) -> List[PlotPoint]:
    points: List[PlotPoint] = [
        PlotPoint(
            id="query",
            label="Query",
            kind="query",
            x=float(query_vector[0]),
            y=float(query_vector[1]),
        )
    ]

    result_by_id = {result.id: result for result in top_results}
    source_items = all_items if include_all_points else [item for item in all_items if item.id in result_by_id]

    for item in source_items:
        result = result_by_id.get(item.id)
        points.append(
            PlotPoint(
                id=item.id,
                label=item.title,
                kind="result" if result else "item",
                x=float(item.projected_vector[0]),
                y=float(item.projected_vector[1]),
                rank=result.rank if result else None,
                score=result.score if result else None,
            )
        )

    return points


def search_dataset(
    *,
    dataset_id: str,
    query: str | None,
    query_vector: List[float] | None,
    metric: MetricName,
    top_k: int,
    include_all_points: bool = True,
) -> SearchResponse:
    dataset = get_dataset(dataset_id)
    resolved_query_vector = resolve_query_vector(
        query_vector=query_vector,
        query=query,
        dimensions=dataset.dimensions,
    )
    ranked_results = score_items(resolved_query_vector, dataset.items, metric)
    top_results = ranked_results[:top_k]

    return SearchResponse(
        dataset_id=dataset.id,
        query=query,
        metric=metric,
        metric_info=metric_info(metric),
        top_k=top_k,
        query_vector=resolved_query_vector,
        projected_query_vector=resolved_query_vector,
        results=top_results,
        points=build_plot_points(
            query_vector=resolved_query_vector,
            all_items=dataset.items,
            top_results=top_results,
            include_all_points=include_all_points,
        ),
    )


def build_rank_lookup(results: List[SearchResult]) -> Dict[str, Tuple[int, float]]:
    return {result.id: (result.rank, result.score) for result in results}


def compare_metrics(
    *,
    dataset_id: str,
    query: str | None,
    query_vector: List[float] | None,
    top_k: int,
    metrics: List[MetricName],
) -> CompareResponse:
    dataset = get_dataset(dataset_id)
    resolved_query_vector = resolve_query_vector(
        query_vector=query_vector,
        query=query,
        dimensions=dataset.dimensions,
    )

    rankings_by_metric: Dict[MetricName, List[SearchResult]] = {}
    lookup_by_metric: Dict[MetricName, Dict[str, Tuple[int, float]]] = {}

    union_item_ids = set()
    for metric in metrics:
        ranked = score_items(resolved_query_vector, dataset.items, metric)
        rankings_by_metric[metric] = ranked
        lookup = build_rank_lookup(ranked)
        lookup_by_metric[metric] = lookup
        union_item_ids.update(result.id for result in ranked[:top_k])

    item_by_id = {item.id: item for item in dataset.items}

    def average_rank(item_id: str) -> float:
        return sum(lookup_by_metric[metric][item_id][0] for metric in metrics) / len(metrics)

    comparison: List[CompareItem] = []
    for item_id in sorted(union_item_ids, key=average_rank):
        item = item_by_id[item_id]
        rankings = {
            metric: MetricRanking(
                rank=lookup_by_metric[metric][item_id][0],
                score=lookup_by_metric[metric][item_id][1],
            )
            for metric in metrics
        }
        comparison.append(CompareItem(id=item.id, title=item.title, rankings=rankings))

    return CompareResponse(
        dataset_id=dataset.id,
        query=query,
        query_vector=resolved_query_vector,
        top_k=top_k,
        metrics=metrics,
        comparison=comparison,
    )
