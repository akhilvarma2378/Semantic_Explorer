export type MetricName = 'cosine' | 'dot' | 'euclidean' | 'manhattan';
export type MetricType = 'similarity' | 'distance';

export interface MetricInfo {
  name: MetricName;
  display_name: string;
  metric_type: MetricType;
  higher_is_better: boolean;
  formula: string;
  description: string;
}

export interface DatasetSummary {
  id: string;
  name: string;
  description: string;
  dimensions: number;
  item_count: number;
}

export interface SearchRequest {
  dataset_id: string;
  query?: string | null;
  query_vector?: number[] | null;
  metric: MetricName;
  top_k: number;
  include_all_points: boolean;
}

export interface SearchResult {
  id: string;
  title: string;
  content: string;
  score: number;
  rank: number;
  metric: MetricName;
  vector: number[];
  projected_vector: number[];
  metadata: Record<string, unknown>;
}

export interface PlotPoint {
  id: string;
  label: string;
  kind: 'query' | 'result' | 'item';
  x: number;
  y: number;
  rank?: number | null;
  score?: number | null;
}

export interface SearchResponse {
  dataset_id: string;
  query: string | null;
  metric: MetricName;
  metric_info: MetricInfo;
  top_k: number;
  query_vector: number[];
  projected_query_vector: number[];
  results: SearchResult[];
  points: PlotPoint[];
}

export interface CompareRequest {
  dataset_id: string;
  query?: string | null;
  query_vector?: number[] | null;
  top_k: number;
  metrics: MetricName[];
}

export interface MetricRanking {
  rank: number;
  score: number;
}

export interface CompareItem {
  id: string;
  title: string;
  rankings: Record<MetricName, MetricRanking>;
}

export interface CompareResponse {
  dataset_id: string;
  query: string | null;
  query_vector: number[];
  top_k: number;
  metrics: MetricName[];
  comparison: CompareItem[];
}

export interface ExplainRequest {
  dataset_id: string;
  metric: MetricName;
  query?: string | null;
  query_vector?: number[] | null;
  item_id?: string | null;
  item_vector?: number[] | null;
}

export interface ExplanationResponse {
  metric: MetricName;
  display_name: string;
  formula: string;
  higher_is_better: boolean;
  query_vector: number[];
  item_vector: number[];
  score: number;
  steps: string[];
  note: string;
}
