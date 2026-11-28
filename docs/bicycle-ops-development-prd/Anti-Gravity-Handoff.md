# Anti Gravity / Pandey handoff

Use [the master PRD](Bicycle-Ops-Phased-Development-PRD.md) as the authority for this20-phase plan, not the old meeting filename. Start by reconciling active work in Phase 01. Assign ownership and implementation sequence with the owner; this package does not assert that Anti Gravity has already adopted these statuses.

## Copy into the developer’s working context

```text
Read Bicycle-Ops-Phased-Development-PRD.md, the current phase file, relevant source registers and the approved selected designs.
Work only the agreed phase/task scope. First match the real deployed branch/commit and identify existing working features/current PRs. Reuse them; do not rebuild features because an old ticket said Not done.
For each screen preserve fields, evidence, role/entity/site permissions and existing outcomes. Supply phone and web layouts and applicable nested/error/denied/stale states, with purpose and copy/action rationale.
Separate UI-only changes from functional logic changes. Before changing stock/finance/approval/import/auth/access/grade/automation behavior, explain current versus proposed behavior, affected files/data/migrations, risks, tests and rollback; obtain explicit owner approval for the concrete change.
Follow the repository AGENTS.md. Use approved feature branches and reviewable PRs; never commit or push directly to main. Do not overwrite unrelated changes. Run npm run build and appropriate focused checks, inspect affected pages and cross-module outcomes after actual code changes.
Return evidence, not only “done”: task IDs, preserved/changed behavior, PR/commit, preview/deployed build, checks, phone/web screenshots or demos, unresolved issues and owner acceptance request.
Update Phase-Tracker.md/Phase-tracker.json and task status with exact blocker, blocker owner, next action and last update. A design, source file, build pass or AI statement alone does not close the phase.
Attendance and dedicated GST pages remain deferred; dependent payroll is future policy work. Do not add a practical competency sign-off to the new LMS flow. Do not assign named people or grant all-app access automatically.
```

## Logic-change review record

```text
Task ID:
Current behavior on matched commit/build:
Requested behavior and reason:
UI-only portion:
Functional behavior/data/permission changes:
Affected files and shared consumers:
Existing records/migration and backward compatibility:
Approval/posting authority and external side effects:
Retry/concurrency/unknown-result policy:
Focused verification and affected-page plan:
Rollback:
Owner explicit approval reference:
```

## Sharing and version control

Share the neutral master Markdown and the whole folder/ZIP together so relative links and phase files travel with it. Keep one agreed version and tracker owner; a ZIP is a handoff snapshot, not a live collaboration/status system. Pandey can place the docs in the chosen Git branch/docs location through the normal authorized PR workflow. Record design URLs/version IDs alongside task IDs; do not share an API key as a substitute for app/project membership. No credentials are included here.

Keep original ticket IDs and source requirement IDs when splitting work into smaller PRs. A subtask inherits its primary phase and acceptance criteria; it does not become a hidden21st phase. New or reopened scope gets a documented disposition/version change before development.
