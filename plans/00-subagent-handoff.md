# Subagent Handoff Instructions

Use this file when dispatching or resuming implementation/review subagents.

## For controller

Before implementation starts:

1. Confirm git state. If not a git repo, decide with the user how to initialize/branch before commits.
2. Check branch guard: do not implement on `main`/`master` without explicit user consent.
3. Create an SDD ledger.
4. Run preflight conflict scan and record it in the ledger.
5. Generate task briefs per task.
6. Dispatch one implementer at a time. Never dispatch multiple implementation subagents in parallel.
7. Record BASE SHA before each task.
8. Generate review package after each task.
9. Dispatch a fresh reviewer.
10. Append completion to ledger.
11. After all tasks, dispatch a final broad reviewer.

No commits are allowed without explicit user approval in the current conversation.

## Implementer instructions

You are implementing exactly one task.

Read first:

1. `../../AGENTS.md`
2. `00-project-context.md`
3. `00-shared-contracts.md`
4. Your task brief
5. Any task-specific files referenced by the brief

Then:

- Implement only the assigned task.
- Do not create app code outside the assigned task's files.
- Do not add tests; phase 1 has no automated tests.
- Do not dispatch subagents.
- Do not commit unless the controller explicitly tells you commit approval exists.
- Manually verify behavior.
- Write a detailed report to the report file.
- Return only the short status contract requested by the controller.

Manual verification must include:

- command/action run
- observed outcome
- console warnings/errors if relevant
- desktop/mobile check if UI is involved

Status values:

- `DONE`
- `DONE_WITH_CONCERNS`
- `BLOCKED`
- `NEEDS_CONTEXT`

## Reviewer instructions

You are reviewing exactly one task diff.

Read:

1. Task brief
2. Implementer report
3. Review package/diff file
4. `00-shared-contracts.md` for binding contracts
5. Relevant global constraints from the plan/AGENTS

Return:

- spec compliance verdict
- strengths
- Critical/Important/Minor findings with `file:line`
- task quality verdict

Do not mutate the working tree. Do not run the whole test suite. There are no automated tests in phase 1.

## Common stop conditions

Stop and report instead of guessing if:

- a task contradicts another task or shared contract
- the user must approve a commit
- a destructive/irreversible operation is required
- a side effect outside the workspace is required
- the plan is so broken every path forward is a guess

## Important defaults

- Mantine only, no Tailwind.
- Worker-first architecture.
- Pure `domain/` layer.
- Educational, non-diagnostic language.
- No raw PDF persistence.
- Use shared contracts for all type/message/store names.
