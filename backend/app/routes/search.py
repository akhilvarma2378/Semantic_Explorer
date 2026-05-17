from __future__ import annotations

from fastapi import APIRouter

from app.models.schemas import (
    CompareRequest,
    CompareResponse,
    ExplainRequest,
    ExplanationResponse,
    SearchRequest,
    SearchResponse,
)
from app.services.explanation_service import explain_score
from app.services.search_service import compare_metrics, search_dataset

router = APIRouter(tags=["search"])


@router.post("/search", response_model=SearchResponse)
def search(request: SearchRequest) -> SearchResponse:
    return search_dataset(
        dataset_id=request.dataset_id,
        query=request.query,
        query_vector=request.query_vector,
        metric=request.metric,
        top_k=request.top_k,
        include_all_points=request.include_all_points,
    )


@router.post("/compare", response_model=CompareResponse)
def compare(request: CompareRequest) -> CompareResponse:
    return compare_metrics(
        dataset_id=request.dataset_id,
        query=request.query,
        query_vector=request.query_vector,
        top_k=request.top_k,
        metrics=request.metrics,
    )


@router.post("/explain", response_model=ExplanationResponse)
def explain(request: ExplainRequest) -> ExplanationResponse:
    return explain_score(
        dataset_id=request.dataset_id,
        metric=request.metric,
        query=request.query,
        query_vector=request.query_vector,
        item_id=request.item_id,
        item_vector=request.item_vector,
    )
