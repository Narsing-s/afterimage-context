import assert from 'node:assert/strict';
import { rankForResurfacing, rankResurfacingCandidates } from '../lib/anti-annoyance.ts';
import { appendMemoryVersion, compareMemoryVersions, latestVersion, memoryAt, reconcileMemoryHistory, revertMemory } from '../lib/memory-history.ts';

const now = Date.parse('2026-12-13T12:00:00.000Z');
const base = {
  id: 'memory-a', text: 'Keep the local encrypted backup', mode: 'signal',
  createdAt: '2026-12-01T12:00:00.000Z', state: 'active',
  confidence: 0.8, sensitivity: 'balanced', resurfacedCount: 0
};

const eligible = { ...base, id: 'eligible' };
const archived = { ...base, id: 'archived', state: 'archived' };
const outdated = { ...base, id: 'outdated', state: 'outdated' };
const snoozed = { ...base, id: 'snoozed', snoozedUntil: '2026-12-14T12:00:00.000Z' };
const quiet = { ...base, id: 'quiet', sensitivity: 'quiet', resurfacedAt: '2026-12-10T12:00:00.000Z' };
const recent = { ...base, id: 'recent', resurfacedAt: '2026-12-13T11:00:00.000Z' };

const ranked = rankForResurfacing([eligible, archived, outdated, snoozed, quiet, recent], now);
assert.deepEqual(ranked.map(item => item.id), ['eligible'], 'only eligible memories should be returned');

const detail = rankResurfacingCandidates([
  { ...base, id: 'important', importance: 'critical' },
  { ...base, id: 'low', importance: 'low', feedback: { 'not-useful': 2, 'too-frequent': 2 } }
], now);
assert.equal(detail[0].memory.id, 'important', 'important memories should outrank repeatedly unhelpful ones');
assert.ok(detail[0].reasons.includes('importance'), 'ranking should explain importance');
assert.ok(detail[1].reasons.includes('negative-feedback'), 'ranking should expose negative feedback');

const malformed = { ...base, id: 'malformed', confidence: Number.NaN, resurfacedCount: Number.NaN, feedback: { useful: Number.NaN, 'not-useful': -4 } };
assert.ok(Number.isFinite(rankResurfacingCandidates([malformed], now)[0].score), 'malformed imported counters must not poison ranking');

const oldMemory = { ...base, id: 'old', createdAt: '2020-01-01T00:00:00.000Z' };
const newMemory = { ...base, id: 'new', createdAt: '2026-12-01T00:00:00.000Z' };
const freshnessRanking = rankResurfacingCandidates([newMemory, oldMemory], now);
const newScore = freshnessRanking.find(x => x.memory.id === 'new')?.score ?? -1;
const oldScore = freshnessRanking.find(x => x.memory.id === 'old')?.score ?? -1;
assert.ok(newScore > oldScore, 'older memories must not receive an age bonus');

const first = { ...base };
const history = appendMemoryVersion([], first, 'captured');
const changed = { ...first, text: 'Use the encrypted local backup before upgrades', confidence: 0.95 };
const history2 = appendMemoryVersion(history, changed, 'clarified');
assert.equal(latestVersion(history2, first.id)?.version, 2);
assert.equal(revertMemory(history2, first.id, 1).text, first.text);
assert.equal(memoryAt(history2, first.id, '2999-01-01T00:00:00.000Z')?.version, 2);
assert.equal(memoryAt(history2, first.id, '2000-01-01T00:00:00.000Z'), undefined);
assert.equal(memoryAt([{ ...history2[0], at: 'not-a-date' }], first.id, '2999-01-01T00:00:00.000Z'), undefined);
const reconciledCreated = reconcileMemoryHistory([], [], [first], '2026-12-13T12:00:00.000Z');
assert.equal(reconciledCreated.length, 1, 'first save should create a version');
assert.equal(reconciledCreated[0].reason, 'created');
const reconciledUnchanged = reconcileMemoryHistory(reconciledCreated, [first], [first], '2026-12-13T12:01:00.000Z');
assert.equal(reconciledUnchanged.length, 1, 'unchanged saves should not create duplicate versions');
const reconciledUpdated = reconcileMemoryHistory(reconciledUnchanged, [first], [changed], '2026-12-13T12:02:00.000Z');
assert.equal(reconciledUpdated.length, 2, 'changed memories should create a new version');
assert.equal(reconciledUpdated[1].reason, 'updated');
const reconciledDeleted = reconcileMemoryHistory(reconciledUpdated, [changed], [], '2026-12-13T12:03:00.000Z');
assert.equal(reconciledDeleted.length, 0, 'forget/delete must purge every historical copy');
const recreated = reconcileMemoryHistory(reconciledDeleted, [], [changed], '2026-12-13T12:04:00.000Z');
assert.equal(recreated.length, 1);
assert.equal(recreated[0].version, 1, 'a later re-created ID starts a fresh timeline');

const changes = compareMemoryVersions(history2[0], history2[1]);
assert.deepEqual(changes.map(change => change.field), ['text', 'confidence']);
assert.throws(() => compareMemoryVersions(history2[0], { ...history2[1], memoryId: 'other' }));

console.log('Afterimage intelligence checks passed: eligibility, cooldowns, malformed input, freshness, ranking explanations, version history, deletion-safe history reconciliation and time-travel comparisons.');
