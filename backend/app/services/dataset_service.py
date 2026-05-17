from __future__ import annotations

import json
from functools import lru_cache
from pathlib import Path
from typing import Any, Dict, List

from app.models.schemas import DatasetDetail, DatasetItem, DatasetSummary


DATA_FILE = Path(__file__).resolve().parent.parent / "data" / "sample_datasets.json"


@lru_cache(maxsize=1)
def load_raw_datasets() -> Dict[str, Any]:
    with DATA_FILE.open("r", encoding="utf-8") as file:
        return json.load(file)


def _item_from_raw(raw_item: Dict[str, Any]) -> DatasetItem:
    vector = [float(value) for value in raw_item["vector"]]
    return DatasetItem(
        id=raw_item["id"],
        title=raw_item["title"],
        content=raw_item["content"],
        vector=vector,
        projected_vector=vector,  # MVP vectors are already 2D.
        metadata=raw_item.get("metadata", {}),
    )


def list_datasets() -> List[DatasetSummary]:
    raw = load_raw_datasets()
    summaries: List[DatasetSummary] = []

    for dataset in raw["datasets"]:
        summaries.append(
            DatasetSummary(
                id=dataset["id"],
                name=dataset["name"],
                description=dataset["description"],
                dimensions=int(dataset["dimensions"]),
                item_count=len(dataset["items"]),
            )
        )

    return summaries


def get_dataset(dataset_id: str) -> DatasetDetail:
    raw = load_raw_datasets()

    for dataset in raw["datasets"]:
        if dataset["id"] == dataset_id:
            items = [_item_from_raw(item) for item in dataset["items"]]
            dimensions = int(dataset["dimensions"])
            for item in items:
                if len(item.vector) != dimensions:
                    raise ValueError(f"Item {item.id} has invalid vector dimensions.")
            return DatasetDetail(
                id=dataset["id"],
                name=dataset["name"],
                description=dataset["description"],
                dimensions=dimensions,
                item_count=len(items),
                items=items,
            )

    raise KeyError(f"Dataset not found: {dataset_id}")


def get_item(dataset_id: str, item_id: str) -> DatasetItem:
    dataset = get_dataset(dataset_id)
    for item in dataset.items:
        if item.id == item_id:
            return item
    raise KeyError(f"Item not found: {item_id}")
