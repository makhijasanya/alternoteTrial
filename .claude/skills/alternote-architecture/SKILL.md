---
name: alternote-architecture
description: AlterNote's settled decisions, proposed architecture, business rules and design system. Use before any AlterNote planning, design, docs or code: backend, mobile app, web dashboard, data model, API, auth, billing, prototype.
---

# AlterNote architecture

AlterNote is a CRM for Indian boutiques: clients and measurements, orders split into parts with tailors, bills with GST, payments, approvals and team chat. This skill holds what the user has decided. It outranks the older sections of `CLAUDE.md` and the v2 FRD/PRD/ADR docs where they conflict.

## Before any work
- Planning rule: grilling → brainstorming → a plan the user approves. No code change of any size without that approval.
- Every item below is marked **Settled** (the user decided) or **Proposed** (a recommendation still under the user's review). Plan against Proposed items only after confirming them.
- Record a new decision in `decisions.md` in the same change that acts on it.

## Files
- `decisions.md`: every decision by ID, plus the open questions.
- `architecture.md`: repos, stack, tenancy and login, permissions, data model, API, concurrency, jobs, integrations, languages, environments, what changed from ADR v1.0.
- `business-rules.md`: numbering, stages, cancel and refund, bill maths, reminders, measurements, plans and trial.
- `design.md`: brand, Wine & Ivory tokens, type, key components, Hindi style.
- Docs written just before the milestone that needs them (B8), in the planning repo's `docs/`: `security.md` (before Milestone 2).

## Reference
- Clickable prototype: `concepts/the-rail-src/` (build with `python3 concepts/the-rail-src/build.py` → `concepts/the-rail.html`). Its `core.js` `calc()` is the reference for bill maths.
