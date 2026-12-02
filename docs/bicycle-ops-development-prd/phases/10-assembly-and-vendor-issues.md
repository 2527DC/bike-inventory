# Phase 10 — Assembly and vendor issues

[Master PRD](../Bicycle-Ops-Phased-Development-PRD.md) · P10 of 20 · Planning status: NEEDS_BASELINE

Make mechanic work, bicycle condition, quality evidence and vendor follow-up attributable and easy to complete.

## Inputs and dependency gate

Dependencies: P01, P02, P03, P05.

**Decisions/input risks:** Completion definition/date range, required photos, quality hold/issue ownership; preserve service assembly versus inventory build-line distinctions.

Dependencies may be satisfied by a signed contract/design/source baseline for independent presentation work; a stock/finance/auth mutation requires its real implementation and approval dependencies. Do not use the numbering as an excuse to postpone a reproduced critical integrity defect.

## Work items

### P10-T01 — Assembly queues and saved condition

- **Outcome:** Refresh awaiting/assigned/mine/start/hold/reassign states; keep the recorded product/unit assembly condition and current owner visible.
- **Acceptance:** A saved condition is reused without being copied to another unit. Assignment and return paths are understandable on phone/web.
- **Change type:** MIXED. Separate explicit owner approval is required before implementing any changed business, data, permission, authentication or integration logic.
- **Current evidence:** Reuse and verify; current deployed acceptance not established. This is not current production acceptance.
- **Priority:** P1 within this scope; source-control revalidation is not permission to mutate production.
- **Traceability:** INV-041; assembly route/state census; retained meeting IDs: none; historical tickets: INV-041.
- **Execution status:** NEEDS_BASELINE until the actual developer supplies current evidence. Owner/reviewer: Unassigned.

### P10-T02 — Completion photo and once-only output

- **Outcome:** Require a completion photo for eligible assembly completions, with direct capture/upload and clear save status, as already requested in INV-042. Baseline determines current implementation, eligible scope and historical-record handling; it does not reopen the photo requirement. Preserve checks, timestamps and mechanic attribution.
- **Acceptance:** Eligible completion without a photo is rejected server-side; uploaded evidence remains retrievable afterward. Explain and approve any required functional repair before coding. Completed output counts actual unique completed jobs once across retry/rework.
- **Change type:** MIXED. Separate explicit owner approval is required before implementing any changed business, data, permission, authentication or integration logic.
- **Current evidence:** Historical export claims photo update; older inspected source disagrees—verify deployed build. This is not current production acceptance.
- **Priority:** P1 within this scope; source-control revalidation is not permission to mutate production.
- **Traceability:** INV-040/042; retained meeting IDs: none; historical tickets: INV-042.
- **Execution status:** NEEDS_BASELINE until the actual developer supplies current evidence. Owner/reviewer: Unassigned.

### P10-T03 — Mechanic → responsible staff → vendor issue

- **Outcome:** Raise quality issue from the exact assembly/unit, retain mechanic, photos, product/vendor and route responsibility without re-entry.
- **Acceptance:** One issue on retry; responsible staff owns follow-up and vendor response. Missing product/vendor link is a visible exception.
- **Change type:** FUNCTIONAL. Separate explicit owner approval is required before implementing any changed business, data, permission, authentication or integration logic.
- **Current evidence:** Reuse and verify; current deployed acceptance not established. This is not current production acceptance.
- **Priority:** P1 within this scope; source-control revalidation is not permission to mutate production.
- **Traceability:** INV-039/043; retained meeting IDs: none; historical tickets: INV-039, INV-043.
- **Execution status:** NEEDS_BASELINE until the actual developer supplies current evidence. Owner/reviewer: Unassigned.

### P10-T04 — Mechanic output and permitted performance views

- **Outcome:** Show completed jobs by approved date/completion basis, current work, holds and quality issues. Preserve existing earnings views where authorized.
- **Acceptance:** Counts trace to unique jobs; incentives are not invented payroll formulas. Rework/cancelled tasks do not inflate completed output.
- **Change type:** MIXED. Separate explicit owner approval is required before implementing any changed business, data, permission, authentication or integration logic.
- **Current evidence:** Reuse and verify; current deployed acceptance not established. This is not current production acceptance.
- **Priority:** P1 within this scope; source-control revalidation is not permission to mutate production.
- **Traceability:** INV-040; assembly/earnings source capabilities; retained meeting IDs: none; historical tickets: INV-040.
- **Execution status:** NEEDS_BASELINE until the actual developer supplies current evidence. Owner/reviewer: Unassigned.

### P10-T05 — Condition and stock transition history

- **Outcome:** Explain how a unit moves from unassembled to assembled, held, quality issue or rework without increasing company stock.
- **Acceptance:** Unit/location/condition totals reconcile before and after assembly. Inventory build-line and workshop service records retain their business identities.
- **Change type:** MIXED. Separate explicit owner approval is required before implementing any changed business, data, permission, authentication or integration logic.
- **Current evidence:** Reuse and verify; current deployed acceptance not established. This is not current production acceptance.
- **Priority:** P1 within this scope; source-control revalidation is not permission to mutate production.
- **Traceability:** INV-027/033; product unit journey; source assembly distinctions; retained meeting IDs: none; historical tickets: none.
- **Execution status:** NEEDS_BASELINE until the actual developer supplies current evidence. Owner/reviewer: Unassigned.

## Primary route ownership

| Coverage ID | Route | Source/design boundary |
| --- | --- | --- |
| S011 | /assembly | src/app/(dashboard)/assembly/page.tsx |
| S143 | /vendor-issues | src/app/(dashboard)/vendor-issues/page.tsx |
| S141 | /vendor-issues/[id] | src/app/(dashboard)/vendor-issues/[id]/page.tsx |
| S142 | /vendor-issues/new | src/app/(dashboard)/vendor-issues/new/page.tsx |

Every applicable tab, modal, drawer, form, public/print variant, denied, loading, empty, error, saved and conflict state of these routes is included. A route is not the same as a unique screen. See the complete ownership ledger for aliases/desktop placeholders and ambiguity notes.

## Completion gate

Assignment through completion/rework and vendor escalation preserve the exact unit, mechanic, evidence and unique output counts.

All tasks receive a confirmed current disposition. Apply the master common screen contract; preserve fields/outcomes; record phone/web and relevant denied/retry/concurrency checks. For actual application changes follow ASK → PLAN → BUILD → VERIFY, including a concrete affected-file plan and required npm run build. Build success alone does not establish workflow acceptance.

## Anti Gravity handoff

Implement only this accepted phase scope on the actual matched branch. First identify what already works and the residual gap; link existing PRs. Propose phone/web screens and every nested state using the shared design. Explain each logic difference and wait for explicit approval before implementing that difference. Preserve existing data, source IDs, permissions and unrelated workflows. Make bounded PRs; never commit/push directly to main. Return the exact active task, current blocker, changed files, validation output, preview/deployed build, acceptance evidence and remaining work. Do not self-certify the phase from screenshots alone.

## Progress update

```text
Phase: P10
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
