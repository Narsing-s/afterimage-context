import type { MemoryRecord } from './memory-core';

export type ResurfacingReason =
  | 'importance'
  | 'useful-feedback'
  | 'confidence'
  | 'freshness'
  | 'cooldown-respected'
  | 'negative-feedback'
  | 'too-frequent-feedback';

export type ResurfacingCandidate = {
  memory: MemoryRecord;
  score: number;
  reasons: ResurfacingReason[];
};

const DAY = 24 * 60 * 60 * 1000;
const HOUR = 60 * 60 * 1000;

function timestamp(value?: string): number | null {
  if (!value) return null;
  const parsed = new Date(value).getTime();
  return Number.isFinite(parsed) ? parsed : null;
}

function clamp(value: number, min = 0, max = 1): number {
  return Number.isFinite(value) ? Math.max(min, Math.min(max, value)) : min;
}

function count(value: unknown): number {
  return typeof value === 'number' && Number.isFinite(value) ? Math.max(0, value) : 0;
}

/**
 * Returns eligible memories with an explainable, deterministic score.
 * This is a ranking policy, not a context matcher: callers should still
 * require a positive context match before showing a memory.
 */
export function rankResurfacingCandidates(
  memories: MemoryRecord[],
  now = Date.now()
): ResurfacingCandidate[] {
  const candidates: ResurfacingCandidate[] = [];

  for (const memory of memories) {
    if (memory.state === 'archived' || memory.state === 'outdated') continue;

    const snoozedUntil = timestamp(memory.snoozedUntil);
    if (snoozedUntil !== null && snoozedUntil > now) continue;

    const sensitivity = memory.sensitivity === 'quiet' || memory.sensitivity === 'eager'
      ? memory.sensitivity
      : 'balanced';
    const tooFrequent = count(memory.feedback?.['too-frequent']);
    const baseCooldown = sensitivity === 'quiet' ? 7 * DAY : sensitivity === 'eager' ? 12 * HOUR : 2 * DAY;
    const cooldown = Math.min(30 * DAY, baseCooldown * (1 + Math.min(4, tooFrequent)));
    const resurfacedAt = timestamp(memory.resurfacedAt);
    if (resurfacedAt !== null && now - resurfacedAt < cooldown) continue;

    const reasons: ResurfacingReason[] = [];
    const confidence = clamp(memory.confidence ?? 0.7);
    const importance = ({
      low: 0.04, normal: 0.10, important: 0.18, critical: 0.24
    } as const)[memory.importance === 'low' || memory.importance === 'important' || memory.importance === 'critical'
      ? memory.importance : 'normal'];
    const useful = Math.min(0.18, count(memory.feedback?.useful) * 0.04 + count(memory.feedback?.important) * 0.05);
    const negativeCount = count(memory.feedback?.['not-useful']) + count(memory.feedback?.['wrong-context']);
    const negativePenalty = Math.min(0.35, negativeCount * 0.08);
    const outdatedPenalty = Math.min(0.3, count(memory.feedback?.outdated) * 0.12);
    const frequencyPenalty = Math.min(0.25, count(memory.resurfacedCount) * 0.025);
    const tooFrequentPenalty = Math.min(0.3, tooFrequent * 0.1);
    const createdAt = timestamp(memory.createdAt);
    const ageDays = createdAt === null ? 0 : Math.max(0, (now - createdAt) / DAY);
    const freshness = 0.12 * Math.exp(-ageDays / 365);

    if (importance >= 0.18) reasons.push('importance');
    if (useful > 0) reasons.push('useful-feedback');
    if (confidence >= 0.75) reasons.push('confidence');
    if (freshness >= 0.04) reasons.push('freshness');
    if (negativePenalty > 0 || outdatedPenalty > 0) reasons.push('negative-feedback');
    if (tooFrequent > 0) reasons.push('too-frequent-feedback');
    if (resurfacedAt !== null) reasons.push('cooldown-respected');

    const sensitivityBoost = sensitivity === 'eager' ? 0.03 : sensitivity === 'quiet' ? -0.03 : 0;
    const score = clamp(
      confidence * 0.48 + importance + useful + freshness + sensitivityBoost
      - negativePenalty - outdatedPenalty - frequencyPenalty - tooFrequentPenalty
    );

    candidates.push({ memory, score, reasons });
  }

  return candidates.sort((a, b) =>
    b.score - a.score ||
    (timestamp(b.memory.createdAt) ?? 0) - (timestamp(a.memory.createdAt) ?? 0) ||
    a.memory.id.localeCompare(b.memory.id)
  );
}

/** Backwards-compatible API: returns only eligible memories in ranked order. */
export function rankForResurfacing(memories: MemoryRecord[], now = Date.now()): MemoryRecord[] {
  return rankResurfacingCandidates(memories, now).map(candidate => candidate.memory);
}
