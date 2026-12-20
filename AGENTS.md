# AGENTS.md — Blood Body Analyzer

This file is the first-read instruction file for any agent working in `blood-body-analyzer/`.

## Current state

- This project is in **implementation-planning handoff** state.
- Only planning/context documentation exists.
- **No app implementation has been done yet.**
- Do **not** implement application code until the user explicitly asks for implementation.

## Read first, in this order

1. `plans/README.md`
2. `plans/00-project-context.md`
3. `plans/00-shared-contracts.md`
4. The specific task plan you were dispatched to implement or review.

If any conflict exists, use this priority:

1. User's direct instruction in the current conversation
2. This `AGENTS.md`
3. `plans/00-shared-contracts.md`
4. The individual plan file
5. General defaults from skills

## Project summary

Build a client-side web app that:

1. Collects basic profile details: name, age, sex, report date.
2. Accepts a blood report PDF or sample report.
3. Parses the PDF in a **Web Worker** using `pdfjs-dist`.
4. Shows a **review extracted values** screen where users can correct unclear values.
5. Runs deterministic analysis in a worker-friendly pure domain layer.
6. Displays results in plain language, highlighting:
   - good things
   - possible issues
   - safe general next steps
7. Shows an interactive 3D body map using React Three Fiber.
8. Persists analysis results locally in IndexedDB.
9. Keeps all data on-device and never stores the raw PDF by default.

This is **educational**, not diagnosis or medical advice.

## Hard rules

- Use **Mantine** for UI. **Do not use Tailwind**.
- Use **Mantine theme/style props + CSS Modules**. Avoid hand-building UI primitives.
- Offload intensive work to Web Workers as much as possible:
  - PDF parsing and marker extraction
  - analysis computation
  - IndexedDB storage operations
- Main thread should handle UI rendering and 3D only.
- Phase 1 has **no automated tests**. Use manual verification and report the commands/actions and outcomes.
- Do not give diagnosis, medication advice, or definitive medical claims.
- Always preserve the educational disclaimer.
- Do not store raw PDF blobs in IndexedDB.
- Do not commit without explicit approval from the user in the current conversation.
- Do not push, merge, rebase, squash, tag, or amend.
- Do not dispatch subagents from an implementer/reviewer subagent. Review and delegation are controller responsibilities.
- If the task requires architecture decisions not settled in the docs, stop and report `NEEDS_CONTEXT` or `BLOCKED` instead of guessing.

## Expected implementation approach

The user requested **subagent-driven development**.

Controller responsibilities:

- Dispatch one implementer subagent per task.
- Provide a task brief and relevant context paths.
- Dispatch a fresh reviewer after each task.
- Maintain a ledger when implementation starts.
- Do not pause between tasks unless a stop condition is hit.

Implementer responsibilities:

- Read provided context first.
- Implement only the assigned task.
- Keep files focused and follow the planned structure.
- Manually verify the task deliverable.
- Write a detailed report to the report file provided by the controller.
- Do not commit unless the controller has explicit approval from the user.

Reviewer responsibilities:

- Review only the task diff.
- Verify spec compliance and code quality.
- Return findings with file:line evidence.
- Do not mutate the checkout.

## Coding conventions

- TypeScript strict mode where practical.
- Keep `src/domain/` pure: no React, DOM, PDF, Three.js, or IndexedDB imports.
- Keep worker message payloads serializable.
- Include `requestId` in worker requests/responses so stale responses can be ignored.
- Avoid large monolithic files. Split by responsibility, matching the plan.
- Prefer explicit named exports over default exports except app entry/config conventions.
- Use Mantine components consistently: `AppShell`, `Container`, `Stack`, `Group`, `Card`, `Alert`, `Badge`, `Table`, `Tooltip`, `Modal`, `Progress`, `Tabs`.
- Use shared `EmptyState`, `LoadingState`, and `ErrorState` for fallback UX.

## Verification expectations for phase 1

Since there are no automated tests, every implementation report should include:

- manual steps performed
- observed result
- console errors/warnings, if any
- screenshots or descriptions if UI behavior is involved
- whether desktop and mobile/narrow layout were checked when relevant

Do not claim completion without verification evidence.
