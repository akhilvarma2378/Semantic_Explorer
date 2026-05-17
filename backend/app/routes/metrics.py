from __future__ import annotations

from fastapi import APIRouter

from app.models.schemas import MetricInfo
from app.services.metric_service import all_metrics

router = APIRouter(prefix="/metrics", tags=["metrics"])


@router.get("", response_model=list[MetricInfo])
def get_metrics() -> list[MetricInfo]:
    return all_metrics()
