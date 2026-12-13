# Afterimage Roadmap

Afterimage is an open exploration of context-memory computing. The roadmap is intentionally experimental and privacy-first.

## Shipped — contextual memory foundation

- [x] Context simulation and explicit return conditions
- [x] Explainable relevance and resurfacing
- [x] Memory health and conflict review
- [x] Decision Memory and timeline
- [x] Local context graph
- [x] Portable versioned memory format
- [x] Encrypted local backups and recovery snapshots
- [x] Browser extension foundation
- [x] Expiring context permissions
- [x] Deterministic local semantic baseline
- [x] Memory Core provenance/evidence model
- [x] Feedback-aware confidence and priority
- [x] Consolidation candidate detection with explicit approval
- [x] Hybrid retrieval provider abstraction
- [x] Local Memory Core API foundation
- [x] Memory governance: cooldowns, migration, sensitive-content detection/scrubbing and integrity hashing
- [x] Feedback-aware resurfacing score with explicit eligibility filters
- [x] Resurfacing explanations for importance, confidence, freshness and negative feedback
- [x] Memory Time Machine domain primitives: point-in-time lookup and field-level version comparison
- [x] Regression tests for resurfacing eligibility, cooldowns and historical comparisons

## Next — Memory OS

- [x] IndexedDB storage abstraction with automatic localStorage migration
- [x] Web Crypto AES-GCM encrypted snapshot primitives
- [x] Encrypted primary local database with user-facing vault/passphrase flow
- [x] Recovery key, explicit lock, and encrypted IndexedDB migration boundary
- [x] Auto-lock policy and passphrase rotation UX
- [x] Local embeddings and vector index
- [x] Offline deterministic vector retrieval integrated with hybrid search
- [x] Hybrid lexical + semantic benchmark
- [x] Synthetic contextual evaluation dataset and CI schema validation
- [x] Stronger temporal versioning and supersession graph
- [x] Memory deduplication and consolidation UI
- [x] Safer feedback-aware resurfacing and cooldown policy
- [ ] Evidence-backed confidence explanations
- [ ] Persisted, encrypted memory version history and Time Machine UI
- [ ] Learned anti-annoyance ranking calibrated from opt-in feedback
- [ ] Accessibility audit

## Platform

- [ ] Public SDK for approved local integrations
- [x] MCP memory server
- [ ] Android client
- [ ] Desktop client
- [ ] Optional end-to-end encrypted synchronization
- [ ] GitHub and calendar integrations
- [ ] Document and project connectors

## AI and agent layer

- [x] Optional local embedding provider
- [x] Optional AI provider abstraction
- [x] AI-assisted memory extraction with user approval
- [x] Agent memory read/write permission contract foundation
- [x] Agent memory read/write enforcement at every integration boundary
- [x] Memory firewall for AI agents
- [x] Multi-agent memory namespaces
- [ ] Provenance-aware AI explanations
- [ ] Agent evaluation benchmark
- [ ] Personal Knowledge Twin with explicit user-controlled scope and inspectable evidence

## Trust and safety

- [x] Local sensitive-content detection before external integration
- [x] Portable schema migration foundation
- [x] Optional event/payload integrity fingerprints
- [x] Cryptographic authenticity/signatures for memory events
- [x] Data minimization and retention controls
- [x] Threat model and privacy audit
- [x] Offline-first integration test matrix
- [ ] Recovery history rather than a single snapshot
- [ ] Export/import migration tests across all future format versions
- [ ] End-to-end encrypted sync threat-model and recovery review

## Research

- When is a memory genuinely relevant?
- How can relevance be inferred without surveillance?
- How should conflicting memories be represented?
- How should temporal change affect retrieval?
- Can useful context matching happen entirely on-device?
- How can AI use memory without becoming the owner of memory?

## Deliberately not planned

- Engagement streaks
- Advertising based on personal memory
- Selling memory data
- Infinite feeds
- Mandatory cloud accounts
- Silent browser/calendar surveillance
- Automatic deletion or rewriting of user memories
