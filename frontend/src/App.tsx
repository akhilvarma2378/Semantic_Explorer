import { useCallback, useEffect, useMemo, useState } from 'react';
import type { ChangeEvent, KeyboardEvent } from 'react';
import { api } from './api';
import type {
  CompareResponse,
  DatasetSummary,
  ExplanationResponse,
  MetricInfo,
  MetricName,
  PlotPoint,
  SearchResponse,
  SearchResult,
} from './types';
import { formatScore, formatVector, metricDisplayName, metricShortName, parseVectorInput } from './utils';

const DEFAULT_DATASET_ID = 'tech_articles';
const DEFAULT_QUERY = 'best laptop for machine learning';
const DEFAULT_VECTOR_INPUT = '0.8, 0.6';
const ALL_METRICS: MetricName[] = ['cosine', 'dot', 'euclidean', 'manhattan'];
const SAMPLE_QUERIES = [
  'best laptop for machine learning',
  'gpu laptop for ai',
  'vector database basics',
  'react dashboard frontend',
  'cloud deployment checklist',
  'cooking pasta at home',
  'travel packing checklist',
];

type QueryMode = 'text' | 'vector';
type ApiStatus = 'checking' | 'online' | 'offline';

function App() {
  const [apiStatus, setApiStatus] = useState<ApiStatus>('checking');
  const [datasets, setDatasets] = useState<DatasetSummary[]>([]);
  const [metrics, setMetrics] = useState<MetricInfo[]>([]);
  const [datasetId, setDatasetId] = useState(DEFAULT_DATASET_ID);
  const [queryMode, setQueryMode] = useState<QueryMode>('text');
  const [query, setQuery] = useState(DEFAULT_QUERY);
  const [vectorInput, setVectorInput] = useState(DEFAULT_VECTOR_INPUT);
  const [metric, setMetric] = useState<MetricName>('cosine');
  const [topK, setTopK] = useState(5);
  const [includeAllPoints, setIncludeAllPoints] = useState(true);
  const [searchData, setSearchData] = useState<SearchResponse | null>(null);
  const [compareData, setCompareData] = useState<CompareResponse | null>(null);
  const [explanation, setExplanation] = useState<ExplanationResponse | null>(null);
  const [selectedResult, setSelectedResult] = useState<SearchResult | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const activeMetricInfo = useMemo(
    () => metrics.find((item) => item.name === metric) ?? searchData?.metric_info,
    [metric, metrics, searchData],
  );

  const metricList = useMemo(() => {
    return metrics.length > 0 ? metrics.map((item) => item.name) : ALL_METRICS;
  }, [metrics]);

  const buildSearchPayload = useCallback(
    (overrides?: Partial<{ metric: MetricName; topK: number; datasetId: string; includeAllPoints: boolean }>) => {
      const activeMetric = overrides?.metric ?? metric;
      const activeTopK = overrides?.topK ?? topK;
      const activeDatasetId = overrides?.datasetId ?? datasetId;
      const activeIncludeAllPoints = overrides?.includeAllPoints ?? includeAllPoints;

      if (queryMode === 'vector') {
        return {
          dataset_id: activeDatasetId,
          query_vector: parseVectorInput(vectorInput),
          metric: activeMetric,
          top_k: activeTopK,
          include_all_points: activeIncludeAllPoints,
        };
      }

      return {
        dataset_id: activeDatasetId,
        query,
        metric: activeMetric,
        top_k: activeTopK,
        include_all_points: activeIncludeAllPoints,
      };
    },
    [datasetId, includeAllPoints, metric, query, queryMode, topK, vectorInput],
  );

  const explainResult = useCallback(
    async (result: SearchResult, activeSearchData: SearchResponse | null = searchData, activeMetric: MetricName = metric) => {
      setSelectedResult(result);
      const response = await api.explain({
        dataset_id: datasetId,
        metric: activeMetric,
        query_vector: activeSearchData?.query_vector,
        item_id: result.id,
      });
      setExplanation(response);
    },
    [datasetId, metric, searchData],
  );

  const runSearch = useCallback(
    async (overrides?: Partial<{ metric: MetricName; topK: number; datasetId: string; includeAllPoints: boolean }>) => {
      setIsLoading(true);
      setError(null);

      try {
        const searchPayload = buildSearchPayload(overrides);
        const activeMetric = searchPayload.metric;
        const activeTopK = searchPayload.top_k;
        const activeDatasetId = searchPayload.dataset_id;

        const [searchResponse, compareResponse] = await Promise.all([
          api.search(searchPayload),
          api.compare({
            dataset_id: activeDatasetId,
            query: 'query' in searchPayload ? searchPayload.query : undefined,
            query_vector: 'query_vector' in searchPayload ? searchPayload.query_vector : undefined,
            top_k: activeTopK,
            metrics: metricList,
          }),
        ]);

        setSearchData(searchResponse);
        setCompareData(compareResponse);

        const firstResult = searchResponse.results[0] ?? null;
        setSelectedResult(firstResult);

        if (firstResult) {
          const explainResponse = await api.explain({
            dataset_id: activeDatasetId,
            metric: activeMetric,
            query_vector: searchResponse.query_vector,
            item_id: firstResult.id,
          });
          setExplanation(explainResponse);
        } else {
          setExplanation(null);
        }
      } catch (caughtError) {
        setError(caughtError instanceof Error ? caughtError.message : 'Something went wrong.');
      } finally {
        setIsLoading(false);
      }
    },
    [buildSearchPayload, metricList],
  );

  useEffect(() => {
    let cancelled = false;

    async function loadApp() {
      setApiStatus('checking');
      setError(null);

      try {
        await api.health();
        const [metricResponse, datasetResponse] = await Promise.all([api.getMetrics(), api.getDatasets()]);
        if (cancelled) return;
        setApiStatus('online');
        setMetrics(metricResponse);
        setDatasets(datasetResponse);
      } catch (caughtError) {
        if (!cancelled) {
          setApiStatus('offline');
          setError(caughtError instanceof Error ? caughtError.message : 'Backend is not reachable.');
        }
      }
    }

    void loadApp();

    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (apiStatus === 'online' && metrics.length > 0 && !searchData) {
      void runSearch();
    }
  }, [apiStatus, metrics.length, runSearch, searchData]);

  function handleMetricChange(nextMetric: MetricName) {
    setMetric(nextMetric);
    void runSearch({ metric: nextMetric });
  }

  function handleTopKChange(nextTopK: number) {
    setTopK(nextTopK);
    void runSearch({ topK: nextTopK });
  }

  function handleDatasetChange(nextDatasetId: string) {
    setDatasetId(nextDatasetId);
    void runSearch({ datasetId: nextDatasetId });
  }

  function handleIncludeAllToggle() {
    const nextValue = !includeAllPoints;
    setIncludeAllPoints(nextValue);
    void runSearch({ includeAllPoints: nextValue });
  }

  function resetDemo() {
    setQueryMode('text');
    setQuery(DEFAULT_QUERY);
    setVectorInput(DEFAULT_VECTOR_INPUT);
    setMetric('cosine');
    setTopK(5);
    setIncludeAllPoints(true);
    void runSearch({ metric: 'cosine', topK: 5, includeAllPoints: true });
  }

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="brand-row">
          <div className="brand-mark">VL</div>
          <div>
            <h1>VectorLens</h1>
            <p>Visualize vector search</p>
          </div>
        </div>

        <nav className="nav-list" aria-label="Dashboard sections">
          <a href="#dashboard" className="nav-item active">Dashboard</a>
          <a href="#results" className="nav-item">Results</a>
          <a href="#compare" className="nav-item">Compare</a>
          <a href="#formula" className="nav-item">Formula</a>
        </nav>

        <div className="sidebar-card">
          <span className="section-label">Dataset</span>
          <select className="field" value={datasetId} onChange={(event: ChangeEvent<HTMLSelectElement>) => handleDatasetChange(event.target.value)}>
            {datasets.map((dataset) => (
              <option key={dataset.id} value={dataset.id}>
                {dataset.name} ({dataset.item_count})
              </option>
            ))}
          </select>
          <p className="small-copy">MVP 1 uses manual 2D vectors so the geometry is easy to inspect.</p>
        </div>

        <div className="sidebar-card compact-card">
          <span className="section-label">API</span>
          <div className="api-status">
            <span className="status-dot" data-status={apiStatus} />
            {apiStatus === 'online' ? 'Connected' : apiStatus === 'checking' ? 'Checking' : 'Offline'}
          </div>
          <code>{api.baseUrl}</code>
        </div>
      </aside>

      <main className="main-content">
        <section className="hero-panel">
          <div>
            <p className="eyebrow">MVP 1</p>
            <h2>See how formulas change nearest neighbors.</h2>
            <p>
              Try the same query with cosine, dot product, Euclidean distance, and Manhattan distance. The plot and tables update together.
            </p>
          </div>
          <div className="hero-metric">
            <span>{metricShortName(metric)}</span>
            <strong>{activeMetricInfo?.higher_is_better ? 'Higher is better' : 'Lower is better'}</strong>
          </div>
        </section>

        <section className="query-panel">
          <div className="mode-tabs" role="tablist" aria-label="Query mode">
            <button className={queryMode === 'text' ? 'tab-button active' : 'tab-button'} type="button" onClick={() => setQueryMode('text')}>
              Text query
            </button>
            <button className={queryMode === 'vector' ? 'tab-button active' : 'tab-button'} type="button" onClick={() => setQueryMode('vector')}>
              Vector input
            </button>
          </div>

          <div className="query-grid">
            <div className="control-group wide-control">
              <label htmlFor="query-input">{queryMode === 'text' ? 'Query' : 'Query vector'}</label>
              {queryMode === 'text' ? (
                <input
                  id="query-input"
                  className="field"
                  value={query}
                  maxLength={200}
                  placeholder="best laptop for machine learning"
                  onChange={(event: ChangeEvent<HTMLInputElement>) => setQuery(event.target.value)}
                  onKeyDown={(event: KeyboardEvent<HTMLInputElement>) => {
                    if (event.key === 'Enter') void runSearch();
                  }}
                />
              ) : (
                <input
                  id="query-input"
                  className="field"
                  value={vectorInput}
                  placeholder="0.8, 0.6"
                  onChange={(event: ChangeEvent<HTMLInputElement>) => setVectorInput(event.target.value)}
                  onKeyDown={(event: KeyboardEvent<HTMLInputElement>) => {
                    if (event.key === 'Enter') void runSearch();
                  }}
                />
              )}
            </div>

            <div className="control-group">
              <label htmlFor="metric-select">Metric</label>
              <select id="metric-select" className="field" value={metric} onChange={(event: ChangeEvent<HTMLSelectElement>) => handleMetricChange(event.target.value as MetricName)}>
                {metrics.map((item) => (
                  <option key={item.name} value={item.name}>{item.display_name}</option>
                ))}
              </select>
            </div>

            <div className="control-group small-control">
              <label htmlFor="top-k-select">Top K</label>
              <select id="top-k-select" className="field" value={topK} onChange={(event: ChangeEvent<HTMLSelectElement>) => handleTopKChange(Number(event.target.value))}>
                {[3, 5, 7, 10, 12].map((value) => <option key={value} value={value}>{value}</option>)}
              </select>
            </div>

            <div className="button-row">
              <button className="primary-button" type="button" onClick={() => void runSearch()} disabled={isLoading}>
                {isLoading ? 'Searching...' : 'Search'}
              </button>
              <button className="ghost-button" type="button" onClick={resetDemo}>Reset</button>
            </div>
          </div>

          <div className="sample-row">
            {SAMPLE_QUERIES.map((sample) => (
              <button
                key={sample}
                className="sample-chip"
                type="button"
                onClick={() => {
                  setQueryMode('text');
                  setQuery(sample);
                  setTimeout(() => void runSearch(), 0);
                }}
              >
                {sample}
              </button>
            ))}
          </div>
        </section>

        {error ? <div className="error-banner">{error}</div> : null}

        <section className="dashboard-grid" id="dashboard">
          <div className="left-stack">
            <VectorPlot
              data={searchData}
              includeAllPoints={includeAllPoints}
              onToggleIncludeAll={handleIncludeAllToggle}
              onPointSelect={(point) => {
                const result = searchData?.results.find((item) => item.id === point.id);
                if (result) void explainResult(result);
              }}
            />
            <CompareTable compareData={compareData} metrics={metrics} activeMetric={metric} />
          </div>

          <div className="right-stack">
            <ResultsPanel
              data={searchData}
              selectedResultId={selectedResult?.id ?? null}
              onSelect={(result) => void explainResult(result)}
            />
            <FormulaPanel explanation={explanation} selectedResult={selectedResult} />
            <MetricGuide metrics={metrics} activeMetric={metric} onMetricChange={handleMetricChange} />
          </div>
        </section>
      </main>
    </div>
  );
}

interface VectorPlotProps {
  data: SearchResponse | null;
  includeAllPoints: boolean;
  onToggleIncludeAll: () => void;
  onPointSelect: (point: PlotPoint) => void;
}

function VectorPlot({ data, includeAllPoints, onToggleIncludeAll, onPointSelect }: VectorPlotProps) {
  const width = 920;
  const height = 560;
  const padding = 58;
  const points = data?.points ?? [];
  const allX = points.map((point) => point.x).concat(0);
  const allY = points.map((point) => point.y).concat(0);
  const minX = Math.min(-1.25, ...allX) - 0.1;
  const maxX = Math.max(1.25, ...allX) + 0.1;
  const minY = Math.min(-1.25, ...allY) - 0.1;
  const maxY = Math.max(1.25, ...allY) + 0.1;
  const xScale = (x: number) => padding + ((x - minX) / (maxX - minX || 1)) * (width - padding * 2);
  const yScale = (y: number) => height - padding - ((y - minY) / (maxY - minY || 1)) * (height - padding * 2);
  const queryPoint = points.find((point) => point.kind === 'query');
  const resultPoints = points.filter((point) => point.kind !== 'query');
  const origin = { x: xScale(0), y: yScale(0) };
  const query = { x: xScale(queryPoint?.x ?? 0), y: yScale(queryPoint?.y ?? 0) };
  const grid = [-1, -0.5, 0, 0.5, 1];

  return (
    <section className="panel plot-panel">
      <div className="panel-header">
        <div>
          <h3>Vector Space</h3>
          <p>2D map of query, top results, and dataset items.</p>
        </div>
        <button className={includeAllPoints ? 'toggle-button active' : 'toggle-button'} type="button" onClick={onToggleIncludeAll}>
          {includeAllPoints ? 'All points' : 'Top only'}
        </button>
      </div>
      <div className="plot-shell">
        <svg viewBox={`0 0 ${width} ${height}`} role="img" aria-label="Vector search visualization">
          <rect className="plot-bg" x="0" y="0" width={width} height={height} rx="18" />
          {grid.map((value) => (
            <g key={`grid-x-${value}`}>
              <line className="grid-line" x1={xScale(value)} y1={padding} x2={xScale(value)} y2={height - padding} />
              <text className="axis-text" x={xScale(value)} y={height - 24} textAnchor="middle">{value.toFixed(1)}</text>
            </g>
          ))}
          {grid.map((value) => (
            <g key={`grid-y-${value}`}>
              <line className="grid-line" x1={padding} y1={yScale(value)} x2={width - padding} y2={yScale(value)} />
              <text className="axis-text" x="26" y={yScale(value) + 4}>{value.toFixed(1)}</text>
            </g>
          ))}
          <line className="axis-line" x1={padding} y1={origin.y} x2={width - padding} y2={origin.y} />
          <line className="axis-line" x1={origin.x} y1={padding} x2={origin.x} y2={height - padding} />

          {resultPoints.filter((point) => point.kind === 'result').map((point) => (
            <line
              key={`distance-${point.id}`}
              className="distance-line"
              x1={query.x}
              y1={query.y}
              x2={xScale(point.x)}
              y2={yScale(point.y)}
            />
          ))}

          {resultPoints.map((point) => {
            const cx = xScale(point.x);
            const cy = yScale(point.y);
            return (
              <g key={point.id} className="point-group" onClick={() => onPointSelect(point)}>
                <circle className={point.kind === 'result' ? 'point result-point' : 'point item-point'} cx={cx} cy={cy} r={point.kind === 'result' ? 8 : 6} />
                {point.kind === 'result' ? <circle className="point-ring" cx={cx} cy={cy} r="15" /> : null}
                <text className={point.kind === 'result' ? 'point-label result-label' : 'point-label'} x={cx + 13} y={cy - 10}>
                  {point.rank ? `${point.rank}. ` : ''}{point.label}
                </text>
                <title>{point.label}{point.score !== null && point.score !== undefined ? ` score: ${formatScore(point.score)}` : ''}</title>
              </g>
            );
          })}

          {queryPoint ? (
            <g>
              <polygon className="query-star" points={`${query.x},${query.y - 18} ${query.x + 5},${query.y - 6} ${query.x + 18},${query.y - 6} ${query.x + 8},${query.y + 3} ${query.x + 12},${query.y + 17} ${query.x},${query.y + 9} ${query.x - 12},${query.y + 17} ${query.x - 8},${query.y + 3} ${query.x - 18},${query.y - 6} ${query.x - 5},${query.y - 6}`} />
              <text className="query-label" x={query.x + 14} y={query.y + 30}>Query {formatVector(data?.query_vector)}</text>
            </g>
          ) : null}
        </svg>
      </div>
    </section>
  );
}

interface ResultsPanelProps {
  data: SearchResponse | null;
  selectedResultId: string | null;
  onSelect: (result: SearchResult) => void;
}

function ResultsPanel({ data, selectedResultId, onSelect }: ResultsPanelProps) {
  return (
    <section className="panel" id="results">
      <div className="panel-header compact">
        <div>
          <h3>Top {data?.top_k ?? 5} Results</h3>
          <p>{data ? metricDisplayName(data.metric) : 'Run a search'}</p>
        </div>
      </div>
      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Rank</th>
              <th>Item</th>
              <th>Score</th>
            </tr>
          </thead>
          <tbody>
            {(data?.results ?? []).map((result) => (
              <tr key={result.id} className={selectedResultId === result.id ? 'selected-row' : ''} onClick={() => onSelect(result)}>
                <td>{result.rank}</td>
                <td>
                  <div className="item-cell">
                    <strong>{result.title}</strong>
                    <span>{String(result.metadata.category ?? 'general')} / {String(result.metadata.difficulty ?? 'demo')}</span>
                  </div>
                </td>
                <td className="score-cell">{formatScore(result.score)}</td>
              </tr>
            ))}
            {!data ? <tr><td className="empty-cell" colSpan={3}>Search results will appear here.</td></tr> : null}
          </tbody>
        </table>
      </div>
    </section>
  );
}

interface FormulaPanelProps {
  explanation: ExplanationResponse | null;
  selectedResult: SearchResult | null;
}

function FormulaPanel({ explanation, selectedResult }: FormulaPanelProps) {
  return (
    <section className="panel formula-panel" id="formula">
      <div className="panel-header compact">
        <div>
          <h3>Formula Explanation</h3>
          <p>{selectedResult?.title ?? 'Select a result'}</p>
        </div>
      </div>
      {explanation ? (
        <div className="formula-body">
          <div className="formula-card">
            <span>{explanation.display_name}</span>
            <code>{explanation.formula}</code>
          </div>
          <div className="vector-pair">
            <span>q = {formatVector(explanation.query_vector)}</span>
            <span>x = {formatVector(explanation.item_vector)}</span>
            <strong>score = {formatScore(explanation.score)}</strong>
          </div>
          <ol className="step-list">
            {explanation.steps.map((step, index) => (
              <li key={`${step}-${index}`}><code>{step}</code></li>
            ))}
          </ol>
          <p className="note-box">{explanation.note}</p>
        </div>
      ) : (
        <p className="empty-copy">Select a result to view the score calculation.</p>
      )}
    </section>
  );
}

interface CompareTableProps {
  compareData: CompareResponse | null;
  metrics: MetricInfo[];
  activeMetric: MetricName;
}

function CompareTable({ compareData, metrics, activeMetric }: CompareTableProps) {
  const metricOrder = compareData?.metrics ?? ALL_METRICS;
  const labelFor = (name: MetricName) => metrics.find((item) => item.name === name)?.display_name ?? metricDisplayName(name);

  return (
    <section className="panel compare-panel" id="compare">
      <div className="panel-header compact">
        <div>
          <h3>Compare Metrics</h3>
          <p>Same query, different formulas, different ranks.</p>
        </div>
      </div>
      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Item</th>
              {metricOrder.map((name) => (
                <th key={name} className={name === activeMetric ? 'active-metric' : ''}>{labelFor(name)}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {(compareData?.comparison ?? []).map((item) => (
              <tr key={item.id}>
                <td><strong>{item.title}</strong></td>
                {metricOrder.map((name) => (
                  <td key={`${item.id}-${name}`} className={name === activeMetric ? 'active-metric' : ''}>
                    <div className="rank-cell">
                      <span>#{item.rankings[name]?.rank}</span>
                      <small>{formatScore(item.rankings[name]?.score)}</small>
                    </div>
                  </td>
                ))}
              </tr>
            ))}
            {!compareData ? <tr><td className="empty-cell" colSpan={metricOrder.length + 1}>Comparison will appear here.</td></tr> : null}
          </tbody>
        </table>
      </div>
    </section>
  );
}

interface MetricGuideProps {
  metrics: MetricInfo[];
  activeMetric: MetricName;
  onMetricChange: (metric: MetricName) => void;
}

function MetricGuide({ metrics, activeMetric, onMetricChange }: MetricGuideProps) {
  return (
    <section className="panel metric-guide">
      <div className="panel-header compact">
        <div>
          <h3>Metric Guide</h3>
          <p>What each formula emphasizes.</p>
        </div>
      </div>
      <div className="metric-list">
        {metrics.map((metric) => (
          <button key={metric.name} className={activeMetric === metric.name ? 'metric-card active' : 'metric-card'} type="button" onClick={() => onMetricChange(metric.name)}>
            <div>
              <strong>{metric.display_name}</strong>
              <span>{metric.metric_type}</span>
            </div>
            <p>{metric.description}</p>
          </button>
        ))}
      </div>
    </section>
  );
}

export default App;
