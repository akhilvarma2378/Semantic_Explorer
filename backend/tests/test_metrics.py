from app.services.metric_service import (
    cosine_similarity,
    dot_product,
    euclidean_distance,
    manhattan_distance,
)


def test_dot_product() -> None:
    assert dot_product([1, 2], [3, 4]) == 11


def test_cosine_similarity_same_direction() -> None:
    assert round(cosine_similarity([1, 1], [2, 2]), 6) == 1.0


def test_euclidean_distance() -> None:
    assert euclidean_distance([0, 0], [3, 4]) == 5


def test_manhattan_distance() -> None:
    assert manhattan_distance([1, 2], [4, 6]) == 7
