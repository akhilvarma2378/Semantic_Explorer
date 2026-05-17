from __future__ import annotations

from typing import Any, Dict, List, Literal, Optional

from pydantic import BaseModel, Field


MetricName = Literal["cosine", "dot", "euclidean", "manhattan"]


class MetricInfo(BaseModel):
    name: MetricName
    display_name: str
    metric_type: Literal["similarity", "distance"]
    higher_is_better: bool
    formula: str
    description: str


class DatasetItem(BaseModel):
    id: str
    title: str
    content: str
    vector: List[float]
    projected_vector: List[float]
    metadata: Dict[str, Any] = Field(default_factory=dict)


class DatasetSummary(BaseModel):
    id: str
    name: str
    description: str
    dimensions: int
    item_count: int


class DatasetDetail(DatasetSummary):
    items: List[DatasetItem]


class SearchRequest(BaseModel):
    dataset_id: str = Field(default="tech_articles")
    query: Optional[str] = Field(default=None, description="Optional text query for the demo keyword vectorizer.")
    query_vector: Optional[List[float]] = Field(default=None, description="Optional explicit query vector, for example [0.8, 0.6].")
    metric: MetricName = Field(default="cosine")
    top_k: int = Field(default=5, ge=1, le=50)
    include_all_points: bool = Field(default=True)


class SearchResult(BaseModel):
    id: str
    title: str
    content: str
    score: float
    rank: int
    metric: MetricName
    vector: List[float]
    projected_vector: List[float]
    metadata: Dict[str, Any] = Field(default_factory=dict)


class PlotPoint(BaseModel):
    id: str
    label: str
    kind: Literal["query", "result", "item"]
    x: float
    y: float
    rank: Optional[int] = None
    score: Optional[float] = None


class SearchResponse(BaseModel):
    dataset_id: str
    query: Optional[str]
    metric: MetricName
    metric_info: MetricInfo
    top_k: int
    query_vector: List[float]
    projected_query_vector: List[float]
    results: List[SearchResult]
    points: List[PlotPoint]


class CompareRequest(BaseModel):
    dataset_id: str = Field(default="tech_articles")
    query: Optional[str] = None
    query_vector: Optional[List[float]] = None
    top_k: int = Field(default=6, ge=1, le=50)
    metrics: List[MetricName] = Field(default_factory=lambda: ["cosine", "dot", "euclidean", "manhattan"])


class MetricRanking(BaseModel):
    rank: int
    score: float


class CompareItem(BaseModel):
    id: str
    title: str
    rankings: Dict[str, MetricRanking]


class CompareResponse(BaseModel):
    dataset_id: str
    query: Optional[str]
    query_vector: List[float]
    top_k: int
    metrics: List[MetricName]
    comparison: List[CompareItem]


class ExplainRequest(BaseModel):
    dataset_id: str = Field(default="tech_articles")
    metric: MetricName = Field(default="cosine")
    query: Optional[str] = None
    query_vector: Optional[List[float]] = None
    item_id: Optional[str] = None
    item_vector: Optional[List[float]] = None


class ExplanationResponse(BaseModel):
    metric: MetricName
    display_name: str
    formula: str
    higher_is_better: bool
    query_vector: List[float]
    item_vector: List[float]
    score: float
    steps: List[str]
    note: str
