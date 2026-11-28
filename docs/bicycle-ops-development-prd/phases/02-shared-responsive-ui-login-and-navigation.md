# Phase 02 — Shared responsive UI, login and navigation

[Master PRD](../Bicycle-Ops-Phased-Development-PRD.md) · P02 of 20 · Planning status: NEEDS_BASELINE

Create one recognizable Bicycle Ops experience with simple language, meaningful color, direct actions and complete phone/web behavior.

## Inputs and dependency gate

Dependencies: P01.

**Decisions/input risks:** Final bicycle image/license; selected design direction; any route-consolidation impact; preserve current access-code authentication.

Dependencies may be satisfied by a signed contract/design/source baseline for independent presentation work; a stock/finance/auth mutation requires its real implementation and approval dependencies. Do not use the numbering as an excuse to postpone a reproduced critical integrity defect.

## Work items

### P02-T01 — Semantic colors, icons and scan hierarchy

- **Outcome:** Use blue for primary action/selection, amber for waiting/differences, green for confirmed success, red for blocked/error/destructive action, grey for history. Pair color with words, icons and quantities. Use large headings and a clear next action.
- **Acceptance:** Statuses remain understandable in grayscale and with color-vision differences. Red is not the default navigation color. Contrast and focus are checked; no arbitrary color per module.
- **Change type:** UI. Preserve existing behavior; any newly discovered functional difference needs a separate proposal.
- **Current evidence:** Design direction confirmed; complete app-wide implementation not certified. This is not current production acceptance.
- **Priority:** P1 within this scope; source-control revalidation is not permission to mutate production.
- **Traceability:** UX02; owner color/scanning feedback; retained meeting IDs: UX02; historical tickets: none.
- **Execution status:** NEEDS_BASELINE until the actual developer supplies current evidence. Owner/reviewer: Unassigned.

### P02-T02 — Responsive shell and native-feeling interactions

- **Outcome:** One shell with persistent selected location, clear Back, compact phone navigation, useful desktop tables and keyboard/scanner support. Gestures can accelerate visible actions; bottom sheets and swipe must have tap equivalents.
- **Acceptance:** 320/390/768/1024/1440 widths work without page-wide overflow or hidden actions. Sticky actions do not cover fields. Focus, keyboard, touch, zoom and reduced motion remain usable.
- **Change type:** UI. Preserve existing behavior; any newly discovered functional difference needs a separate proposal.
- **Current evidence:** Reuse and verify; current deployed acceptance not established. This is not current production acceptance.
- **Priority:** P1 within this scope; source-control revalidation is not permission to mutate production.
- **Traceability:** All-screens phone/web instruction; UX01–UX03; retained meeting IDs: UX03; historical tickets: none.
- **Execution status:** NEEDS_BASELINE until the actual developer supplies current evidence. Owner/reviewer: Unassigned.

### P02-T03 — Bicycle Ops login

- **Outcome:** Use a cool bicycle background, readable access-code field with the code visible as requested, and one Sign in action. Provide clear incorrect-code, loading, connection and retry states.
- **Acceptance:** Background never harms field contrast. Existing access-code login behavior is preserved; no migration to password/PIN/SSO is hidden in this visual change.
- **Change type:** UI. Preserve existing behavior; any newly discovered functional difference needs a separate proposal.
- **Current evidence:** Login prototype exists; deployed acceptance not certified. This is not current production acceptance.
- **Priority:** P1 within this scope; source-control revalidation is not permission to mutate production.
- **Traceability:** Login answer; 01-login prototype; retained meeting IDs: none; historical tickets: none.
- **Execution status:** NEEDS_BASELINE until the actual developer supplies current evidence. Owner/reviewer: Unassigned.

### P02-T04 — Screen meaning and copy contracts

- **Outcome:** For every screen record the job, what/how/where/when, decision authority, necessary information, placement and rationale for each section, sentence and button. Mark required fields plainly. Upload always includes the word Upload.
- **Acceptance:** Each phase includes a field/action parity and rationale review, not just a screenshot. Loading, empty, error, denied, saved, stale and conflict states are designed. Unavailable data never becomes a fake zero.
- **Change type:** UI. Preserve existing behavior; any newly discovered functional difference needs a separate proposal.
- **Current evidence:** Reuse and verify; current deployed acceptance not established. This is not current production acceptance.
- **Priority:** P1 within this scope; source-control revalidation is not permission to mutate production.
- **Traceability:** Owner screen-by-screen questions; full screen census; retained meeting IDs: none; historical tickets: none.
- **Execution status:** NEEDS_BASELINE until the actual developer supplies current evidence. Owner/reviewer: Unassigned.

### P02-T05 — Stitch/Figma comparison and developer handoff

- **Outcome:** Refine the accepted board concepts from this master PRD; provide paired phone/web frames and state links. Complete the Figma alternative when tools/quota permit, then compare real tasks with the same content and success criteria.
- **Acceptance:** Each selected design maps to route/task IDs and preserved fields. Record design URL/version, chosen direction and reason. Existing Stitch frames or a created Figma file are not counted as shipped app UI.
- **Change type:** UI. Preserve existing behavior; any newly discovered functional difference needs a separate proposal.
- **Current evidence:** Stitch designs/prototypes exist; recorded Figma composition was quota-blocked. This is not current production acceptance.
- **Priority:** P1 within this scope; source-control revalidation is not permission to mutate production.
- **Traceability:** Design delivery status; requested Stitch/Figma comparison; retained meeting IDs: none; historical tickets: none.
- **Execution status:** NEEDS_BASELINE until the actual developer supplies current evidence. Owner/reviewer: Unassigned.

## Primary route ownership

| Coverage ID | Route | Source/design boundary |
| --- | --- | --- |
| S163 | /login | src/app/login/page.tsx |

Every applicable tab, modal, drawer, form, public/print variant, denied, loading, empty, error, saved and conflict state of these routes is included. A route is not the same as a unique screen. See the complete ownership ledger for aliases/desktop placeholders and ambiguity notes.

## Completion gate

Shared components and login are accepted on phone/web; module teams receive the same tokens, copy rules and screen contract.

All tasks receive a confirmed current disposition. Apply the master common screen contract; preserve fields/outcomes; record phone/web and relevant denied/retry/concurrency checks. For actual application changes follow ASK → PLAN → BUILD → VERIFY, including a concrete affected-file plan and required npm run build. Build success alone does not establish workflow acceptance.

## Anti Gravity handoff

Implement only this accepted phase scope on the actual matched branch. First identify what already works and the residual gap; link existing PRs. Propose phone/web screens and every nested state using the shared design. Explain each logic difference and wait for explicit approval before implementing that difference. Preserve existing data, source IDs, permissions and unrelated workflows. Make bounded PRs; never commit/push directly to main. Return the exact active task, current blocker, changed files, validation output, preview/deployed build, acceptance evidence and remaining work. Do not self-certify the phase from screenshots alone.

## Progress update

```text
Phase: P02
Status: NEEDS_BASELINE | READY | IN_PROGRESS | BLOCKED | IN_REVIEW | ACCEPTED
Active work-item ID:
Owner / reviewer:
Verified current behavior and residual gap:
UI/design evidence:
Functional difference / explicit approval link:
Branch / PR / commit:
Preview or deployed build:
Checks and affected-page evidence:
Exact blocker / blocker owner:
Next action:
Last updated:
Acceptance decision / evidence:
```
