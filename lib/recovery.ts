'use client';

export const MEMORY_KEY = 'afterimage:memories:v2';
export const RECOVERY_KEY = 'afterimage:recovery:v1';

type Snapshot = { memories: unknown[]; label: string; createdAt: string };

export function saveRecovery(memories: unknown[], label: string) {
  try {
    const snapshot: Snapshot = { memories, label, createdAt: new Date().toISOString() };
    localStorage.setItem(RECOVERY_KEY, JSON.stringify(snapshot));
  } catch {}
}

export function readRecovery(): Snapshot | null {
  try {
    const raw = localStorage.getItem(RECOVERY_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch { return null; }
}

export function clearRecovery() {
  try { localStorage.removeItem(RECOVERY_KEY); } catch {}
}

export function restoreRecovery(): unknown[] | null {
  const snapshot = readRecovery();
  if (!snapshot || !Array.isArray(snapshot.memories)) return null;
  try {
    localStorage.setItem(MEMORY_KEY, JSON.stringify(snapshot.memories));
    clearRecovery();
    return snapshot.memories;
  } catch { return null; }
}

/** Remove forgotten memory IDs from the one-shot local recovery snapshot. */
export function purgeRecovery(memoriesToForget: string[]) {
  try {
    const raw = localStorage.getItem(RECOVERY_KEY);
    if (!raw) return;
    const snapshot = JSON.parse(raw) as Snapshot;
    if (!Array.isArray(snapshot.memories)) { clearRecovery(); return; }
    const forgotten = new Set(memoriesToForget);
    const retained = snapshot.memories.filter(memory => {
      const id = memory && typeof memory === 'object' ? (memory as { id?: unknown }).id : undefined;
      return typeof id !== 'string' || !forgotten.has(id);
    });
    if (retained.length === 0) clearRecovery();
    else localStorage.setItem(RECOVERY_KEY, JSON.stringify({ ...snapshot, memories: retained }));
  } catch { clearRecovery(); }
}
