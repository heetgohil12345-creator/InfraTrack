# Antigravity Work Workflow

Use this file as the default workflow whenever you are asked to work on this repository. The repository root is the directory containing `package.json`, `frontend/`, `backend/`, and `ai/`.

## 1. Find and understand the request

1. Read the user's prompt carefully and identify the requested outcome, constraints, and acceptance criteria.
2. Check `ai/chatgpt/` for supplied briefs, code, screenshots, data, or other reference files. Read the relevant files before making changes. Treat the user's latest prompt as the source of truth if it conflicts with older notes.
3. Read relevant project documentation and inspect the existing implementation before editing. Follow established patterns in `frontend/` and `backend/` rather than replacing working architecture without a reason.
4. If essential information is missing and cannot be safely inferred, ask a concise question before doing dependent work. Otherwise, state reasonable assumptions in your final report and proceed.

## 2. Make a focused plan

Before editing, outline the work in a few steps. Identify the files or areas likely to change and how you will confirm the requested behavior. Keep the change focused on the requested outcome; preserve unrelated user work.

## 3. Implement the change

1. Make the change in the correct application area: UI and client behavior in `frontend/`; server, data, and integration behavior in `backend/`; shared or project-wide configuration only where needed.
2. Reuse existing components, styles, utilities, and data access patterns where practical. Keep interfaces responsive and accessible when changing UI.
3. Do not put secrets in source files. Use the existing environment-variable approach and update `.env.example` if a new variable is required. Never overwrite a real `.env` file.
4. Do not delete, overwrite, or reformat unrelated work. Do not make broad rewrites when a smaller change satisfies the request.
5. If the request involves a plan or design decision, record useful outcomes in `ai/antigravity/` so the handoff has a durable reference.

## 4. Check the result

1. Review the changed files and confirm they address each acceptance criterion.
2. Run appropriate checks when the request calls for verification and the project provides them. For this repository, available npm scripts are `npm run build` and `npm run lint`. If a check cannot run, report the reason; do not claim it passed.
3. For UI work, inspect the relevant screen or route when a usable local preview is available. Check for obvious layout, console, and interaction issues.
4. Fix issues found during checks, then review the final diff for accidental or unrelated edits.

## 5. Report back

When finished, provide a concise handoff with:

- What changed and why.
- The main files or areas updated.
- Checks performed and their results, including any checks not run.
- Any assumptions, remaining issues, or manual steps the user needs to take.

Do not say the work is complete if a required part remains unfinished. If blocked, explain the blocker and the next specific action needed.

## How to hand off work to Antigravity

1. Put the task brief and any reference material in `ai/chatgpt/`.
2. Open the repository root in Antigravity, or ensure Antigravity's workspace includes this repository.
3. Ask Antigravity to read `ai/antigravity/WORKFLOW.md` and the relevant files in `ai/chatgpt/`, then implement the brief in the appropriate project files.
4. Include acceptance criteria and any limits (for example, which screens to change, what must stay as-is, and whether to run checks).
5. Review Antigravity's summary and changed files before accepting the result.

### Reusable prompt

```text
Read and follow ai/antigravity/WORKFLOW.md. Read the task brief and relevant references in ai/chatgpt/ before editing. Implement the requested work in the appropriate existing project files, preserve unrelated changes, and report the files changed, checks performed and results, and any remaining issues.

Task: [describe the outcome]
Acceptance criteria:
- [observable result]
- [observable result]
Constraints:
- [scope, design, compatibility, or other limits]
```
