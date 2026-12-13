# Afterimage Complete Upgrade Plan

## Objective

Evolve Afterimage into a private, local-first memory operating layer for people and AI agents without replacing the current application or changing existing memory formats.

## Non-negotiable constraints

- Keep existing routes, browser extension, MCP tools, APIs and user workflows working.
- Preserve the current `afterimage.memory.v1` portable format and existing local-storage keys.
- Do not migrate, rewrite or delete user memories as part of feature rollout.
- Keep AI extraction advisory; durable writes and destructive changes remain user-approved.
- Keep cloud services, hosted databases, paid APIs and paid build infrastructure out of scope unless the maintainer explicitly approves them.
- Never send memory contents to telemetry or third-party services by default.

## Baseline inspection

The initial repository inspection covered the tracked source tree, application entry points, memory domain modules, storage/vault boundary, API routes, extension, CI workflows, scripts, README, architecture and roadmap.

## Increment 1 — safer memory intelligence

- Add a single explainable ranking function with explicit eligibility rules.
- Exclude archived/outdated records, active snoozes and memories inside a sensitivity-aware cooldown.
- Reduce rank after negative feedback and repeated resurfacing.
- Remove the previous positive age bonus; freshness decays over time.
- Preserve the existing `rankForResurfacing(memories, now)` API.
- Add point-in-time memory version lookup and field-level comparison primitives.
- Add executable regression checks and run them in CI.

## Increment 2 — durable Time Machine

- Design a versioned history contract that is encrypted whenever Memory Vault is enabled.
- Preserve history across every existing save path (home, vault, settings, imports, restore and API clients).
- Add retention limits and user-visible history export/restore.
- Build a Time Machine UI only after persistence and migration behavior are tested.

## Increment 3 — explainability and trust

- Show evidence-backed confidence factors and provenance without exposing sensitive evidence by default.
- Add a local privacy scanner preview before sharing memory with an agent.
- Expand agent evaluations for namespace isolation, permissions, stale facts and conflicting suggestions.
- Require approval for every proposed durable mutation.

## Increment 4 — platform and SDK

- Publish a typed, dependency-light SDK over the existing Memory Core contracts.
- Add an Android client with offline capture and explicit sync controls.
- Add a desktop client only after the SDK and encrypted storage contract stabilize.
- Keep connectors opt-in and minimum-scope.

## Increment 5 — optional encrypted sync

- Define a ciphertext-only sync protocol and conflict-resolution contract.
- Review key recovery, device revocation, replay protection and metadata leakage.
- Do not deploy a sync server or introduce a paid dependency without explicit approval.

## Validation gates

Each increment must pass:
- TypeScript / Next.js production build.
- Deterministic memory-domain regression tests.
- Memory format compatibility checks.
- Memory Vault encryption and recovery checks.
- Memory Firewall and MCP integration checks.
- Browser smoke tests.
- Manual review of existing routes and the extension.

## Current delivery boundary

Increment 1 is implemented on the feature branch. The point-in-time and comparison functions are domain primitives only; encrypted persistence and a user-facing Time Machine are intentionally not claimed as complete. Remaining increments stay visible in `ROADMAP.md`.
