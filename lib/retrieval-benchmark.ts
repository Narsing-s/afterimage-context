import type { MemoryRecord } from './memory-core';
import { matchContext } from './context-engine';
import { buildLocalIndex, searchVectorIndex } from './local-embeddings';

export type BenchmarkCase = { query: string; relevantIds: string[] };
export type BenchmarkResult = {
  method: string;
  precision: number;
  recall: number;
  f1: number;
  avgLatencyMs: number;
};

function metrics(found: string[], relevant: string[]) {
  const expected = new Set(relevant);
  const actual = new Set(found);
  const truePositives = [...actual].filter(id => expected.has(id)).length;
  const precision = actual.size ? truePositives / actual.size : 0;
  const recall = expected.size ? truePositives / expected.size : 0;
  const f1 = precision + recall ? 2 * precision * recall / (precision + recall) : 0;
  return { precision, recall, f1 };
}

export async function benchmarkRetrieval(
  memories: MemoryRecord[],
  cases: BenchmarkCase[]
): Promise<BenchmarkResult[]> {
  if (!cases.length) return [];

  const index = buildLocalIndex(memories);
  const methods: Array<[string, (query: string) => Promise<string[]>]> = [
    ['lexical', async query => matchContext(memories, query).map(match => match.memory.id)],
    ['vector', async query => searchVectorIndex(memories, index, query).map(match => match.id)],
    ['hybrid', async query => {
      const lexical = matchContext(memories, query);
      const vector = searchVectorIndex(memories, index, query);
      return [...new Set([
        ...lexical.map(match => match.memory.id),
        ...vector.map(match => match.id)
      ])];
    }]
  ];

  const results: BenchmarkResult[] = [];
  for (const [method, run] of methods) {
    const totals = { precision: 0, recall: 0, f1: 0 };
    const startedAt = performance.now();

    for (const testCase of cases) {
      const result = metrics(await run(testCase.query), testCase.relevantIds);
      totals.precision += result.precision;
      totals.recall += result.recall;
      totals.f1 += result.f1;
    }

    results.push({
      method,
      precision: totals.precision / cases.length,
      recall: totals.recall / cases.length,
      f1: totals.f1 / cases.length,
      avgLatencyMs: (performance.now() - startedAt) / cases.length
    });
  }

  return results;
}
