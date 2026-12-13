# Storage Architecture

Afterimage uses a browser-local storage abstraction in `lib/encrypted-memory-store.ts`.

## Current behavior

- IndexedDB is the primary browser persistence path.
- Existing localStorage data remains a compatibility fallback and migration source.
- Memory snapshots pass through the versioned envelope migration layer.
- The optional Memory Vault encrypts the complete snapshot envelope with AES-256-GCM.
- PBKDF2 derives a 256-bit AES-GCM key from the user's passphrase; the passphrase is never persisted.
- The local recovery key is an alternate encrypted unlock path, not a plaintext copy of the memory data.

## Memory Time Machine

- The version timeline is stored in the same snapshot envelope as current memories.
- When Memory Vault is enabled, current memories, history, events and signatures are encrypted together; there is no separate plaintext history store.
- New and changed memory records create versions automatically. Unchanged saves do not create duplicate versions.
- The Time Machine supports field-level comparison and restores by saving the selected historical record as the new current state.
- Existing IndexedDB database and object-store versions are unchanged; the timeline uses the existing optional `history` envelope field.

## Forget and retention semantics

- Removing a memory ID from the current snapshot purges all versions, events and signatures associated with that ID.
- The explicit “Forget forever” action also removes that ID from the one-shot local recovery snapshot.
- Retention deletions follow the same snapshot reconciliation path and therefore purge the corresponding history.
- A deleted memory is intentionally not recoverable from Time Machine. Restoring an older version is available only while the memory itself still exists.
- Archiving is not deletion; archived memories remain in the current set and their history remains available.

## Security boundary

When the vault is enabled, the complete memory envelope is protected at rest by AES-256-GCM and cannot be loaded without the in-session key. A high-entropy recovery key provides a second encrypted unlock path. Never describe a plaintext local-mode snapshot as end-to-end encrypted.

## Follow-up

- Add cross-browser migration and encrypted sync interoperability tests.
- Keep sync opt-in and end-to-end encrypted; no server-side plaintext history or paid infrastructure is required for local Time Machine.
