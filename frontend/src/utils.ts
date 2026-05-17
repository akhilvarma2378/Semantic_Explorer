import type { MetricName } from './types';

export function formatScore(value: number | null | undefined): string {
  if (value === null || value === undefined || Number.isNaN(value)) return '-';
  const abs = Math.abs(value);
  if (abs >= 100) return value.toFixed(1);
  if (abs >= 10) return value.toFixed(2);
  return value.toFixed(3);
}

export function formatVector(vector: number[] | null | undefined): string {
  if (!vector?.length) return '[]';
  return `[${vector.map((value) => value.toFixed(2)).join(', ')}]`;
}

export function parseVectorInput(raw: string): number[] | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;
  const values = trimmed
    .replace('[', '')
    .replace(']', '')
    .split(',')
    .map((part) => Number(part.trim()))
    .filter((value) => !Number.isNaN(value));

  if (values.length !== 2) {
    throw new Error('Enter a 2D vector such as 0.8, 0.6.');
  }
  return values;
}

export function metricShortName(metric: MetricName): string {
  const names: Record<MetricName, string> = {
    cosine: 'COS',
    dot: 'DOT',
    euclidean: 'L2',
    manhattan: 'L1',
  };
  return names[metric];
}

export function metricDisplayName(metric: MetricName): string {
  const names: Record<MetricName, string> = {
    cosine: 'Cosine Similarity',
    dot: 'Dot Product',
    euclidean: 'Euclidean Distance',
    manhattan: 'Manhattan Distance',
  };
  return names[metric];
}
