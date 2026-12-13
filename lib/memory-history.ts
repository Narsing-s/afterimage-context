import type { MemoryEvent, MemoryRecord } from './memory-core';

export type MemoryVersion = {
  id: string;
  memoryId: string;
  version: number;
  at: string;
  snapshot: MemoryRecord;
  reason: string;
};

export type MemoryChange = {
  field: string;
  before: unknown;
  after: unknown;
};

const TRACKED_FIELDS: Array<keyof MemoryRecord> = [
  'text', 'trigger', 'why', 'state', 'confidence', 'sensitivity',
  'importance', 'tags', 'namespace'
];

function safeTime(value: string): number | null {
  const parsed = new Date(value).getTime();
  return Number.isFinite(parsed) ? parsed : null;
}

export function appendMemoryVersion(
  history: MemoryVersion[],
  memory: MemoryRecord,
  reason: string
): MemoryVersion[] {
  const n = history.filter(version => version.memoryId === memory.id).reduce((max, version) => Math.max(max, version.version), 0);
  return [...history, {
    id: 'version-' + memory.id + '-' + (n + 1),
    memoryId: memory.id,
    version: n + 1,
    at: new Date().toISOString(),
    snapshot: structuredClone(memory),
    reason
  }];
}

export function latestVersion(history: MemoryVersion[], id: string): MemoryVersion | undefined {
  return history.filter(version => version.memoryId === id)
    .sort((a, b) => b.version - a.version)[0];
}

export function revertMemory(history: MemoryVersion[], id: string, version: number): MemoryRecord {
  const entry = history.find(item => item.memoryId === id && item.version === version);
  if (!entry) throw new Error('Memory version was not found.');
  return structuredClone(entry.snapshot);
}

/** Returns the last valid recorded snapshot at or before a point in time. */
export function memoryAt(
  history: MemoryVersion[],
  memoryId: string,
  at: string | number
): MemoryVersion | undefined {
  const target = typeof at === 'number' ? at : safeTime(at);
  if (target === null || !Number.isFinite(target)) return undefined;
  return history
    .filter(entry => {
      const recordedAt = safeTime(entry.at);
      return entry.memoryId === memoryId && recordedAt !== null && recordedAt <= target;
    })
    .sort((a, b) => (safeTime(b.at) ?? 0) - (safeTime(a.at) ?? 0) || b.version - a.version)[0];
}

/** Describes field-level differences without mutating either historical snapshot. */
export function compareMemoryVersions(before: MemoryVersion, after: MemoryVersion): MemoryChange[] {
  if (before.memoryId !== after.memoryId) throw new Error('Cannot compare versions belonging to different memories.');
  return TRACKED_FIELDS.flatMap(field => {
    const left = before.snapshot[field];
    const right = after.snapshot[field];
    if (JSON.stringify(left) === JSON.stringify(right)) return [];
    return [{ field, before: structuredClone(left), after: structuredClone(right) }];
  });
}

export function supersedeEvents(events: MemoryEvent[], oldIds: string[], newId: string): MemoryEvent[] {
  const at = new Date().toISOString();
  return [...events, ...oldIds.map(id => ({
    id: 'supersede-' + id + '-' + newId,
    memoryId: id,
    kind: 'superseded' as const,
    at,
    summary: 'Superseded by ' + newId,
    metadata: { supersededBy: newId }
  }))];
}

/**
 * Reconciles the encrypted version timeline with a new current-memory set.
 * Removed IDs are purged completely (including every historical snapshot), so
 * an explicit forget/retention deletion cannot be undone from Time Machine.
 */
export function reconcileMemoryHistory(
  history: MemoryVersion[],
  previousMemories: MemoryRecord[],
  nextMemories: MemoryRecord[],
  at = new Date().toISOString()
): MemoryVersion[] {
  const retainedIds = new Set(nextMemories.map(memory => memory.id));
  const retainedHistory = history.filter(version => retainedIds.has(version.memoryId));
  const previousById = new Map(previousMemories.map(memory => [memory.id, memory]));
  const nextHistory = [...retainedHistory];

  for (const memory of nextMemories) {
    const previous = previousById.get(memory.id);
    if (previous && JSON.stringify(previous) === JSON.stringify(memory)) continue;
    const version = nextHistory
      .filter(entry => entry.memoryId === memory.id)
      .reduce((max, entry) => Math.max(max, Number.isFinite(entry.version) ? entry.version : 0), 0) + 1;
    nextHistory.push({
      id: 'version-' + memory.id + '-' + version,
      memoryId: memory.id,
      version,
      at,
      snapshot: structuredClone(memory),
      reason: previous ? 'updated' : 'created'
    });
  }
  return nextHistory;
}
