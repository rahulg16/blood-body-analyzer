# Blood Body Analyzer — Plan Index

## Status

Implementation has **not started**.

This folder contains the split implementation plans and shared context required by implementation/review subagents.

## Execution approach

User requested: **subagent-driven development**.

Required workflow when implementation begins:

1. Controller creates/confirms isolated git workspace/branch.
2. Controller creates an SDD ledger.
3. Controller dispatches one implementer per task.
4. Controller dispatches one reviewer per task after implementation.
5. Controller continues task-by-task without check-ins unless a stop condition occurs.
6. Controller performs final broad review after all tasks.

Important: global user rule says **no git commit without explicit approval in the current conversation**. The controller must resolve this before implementation begins.

## Read order for every subagent

1. `../AGENTS.md`
2. `00-project-context.md`
3. `00-shared-contracts.md`
4. The assigned numbered plan file

## Plans

Execute in this order:

| # | Plan | Purpose | Depends on |
|---|---|---|---|
| 01 | `blood-body-analyzer-01-profile-landing.md` | Scaffold app, Mantine setup, landing/profile, global state, worker client scaffold | none |
| 02 | `blood-body-analyzer-02-pdf-upload-worker.md` | PDF upload, worker parsing, marker extraction, sample report | 01 |
| 03 | `blood-body-analyzer-03-review-extracted-values.md` | Review/correct parsed values before analysis | 02 |
| 04 | `blood-body-analyzer-04-analysis-results-dashboard.md` | Analysis engine, worker offload, results dashboard | 01, 03 |
| 05 | `blood-body-analyzer-05-3d-body-map.md` | Interactive 3D body map and marker/body sync | 04 |
| 06 | `blood-body-analyzer-06-persistence-history.md` | IndexedDB worker storage, history, clear data | 04, 05 |

## Shared docs

| File | Purpose |
|---|---|
| `00-project-context.md` | Product decisions, UX rules, safety rules, feature scope |
| `00-shared-contracts.md` | Types, worker messages, store contract, dependency list, folder layout |
| `00-subagent-handoff.md` | Dispatch/report/review instructions for subagents |

## Scope guardrails

- No tests in phase 1.
- No Tailwind.
- No backend.
- No raw PDF persistence.
- No diagnosis/medication advice.
- No implementation until explicitly requested.
