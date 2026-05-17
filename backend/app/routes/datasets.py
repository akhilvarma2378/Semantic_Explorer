from __future__ import annotations

from fastapi import APIRouter

from app.models.schemas import DatasetDetail, DatasetItem, DatasetSummary
from app.services.dataset_service import get_dataset, get_item, list_datasets

router = APIRouter(prefix="/datasets", tags=["datasets"])


@router.get("", response_model=list[DatasetSummary])
def get_datasets() -> list[DatasetSummary]:
    return list_datasets()


@router.get("/{dataset_id}", response_model=DatasetDetail)
def get_dataset_detail(dataset_id: str) -> DatasetDetail:
    return get_dataset(dataset_id)


@router.get("/{dataset_id}/items/{item_id}", response_model=DatasetItem)
def get_dataset_item(dataset_id: str, item_id: str) -> DatasetItem:
    return get_item(dataset_id, item_id)
