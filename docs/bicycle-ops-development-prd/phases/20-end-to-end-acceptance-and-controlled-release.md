# Phase 20 — End-to-end acceptance and controlled release

[Master PRD](../Bicycle-Ops-Phased-Development-PRD.md) · P20 of 20 · Planning status: NEEDS_BASELINE

Close the complete delivery with traceable phone/web behavior, approved logic, current deployment and operator acceptance.

## Inputs and dependency gate

Dependencies: P01, P02, P03, P04, P05, P06, P07, P08, P09, P10, P11, P12, P13, P14, P15, P16, P17, P18, P19.

**Decisions/input risks:** Release owner, accepted conditional scope, rollout sequence, rollback/migration plan and authorized production deployment.

Dependencies may be satisfied by a signed contract/design/source baseline for independent presentation work; a stock/finance/auth mutation requires its real implementation and approval dependencies. Do not use the numbering as an excuse to postpone a reproduced critical integrity defect.

## Work items

### P20-T01 — Close every screen and nested state

- **Outcome:** Use route ownership ledger plus neighbouring supplements to verify purpose, fields/actions, phone/web, all applicable nested states and permissions on actual release build.
- **Acceptance:** Every owned row has current evidence and decision. Alias/placeholder consolidation is explicit; newly found surfaces are added. No claim that165 routes equals165 distinct finished designs.
- **Change type:** VERIFY. Separate explicit owner approval is required before implementing any changed business, data, permission, authentication or integration logic.
- **Current evidence:** Reuse and verify; current deployed acceptance not established. This is not current production acceptance.
- **Priority:** P1 within this scope; source-control revalidation is not permission to mutate production.
- **Traceability:** Full route/state census; retained meeting IDs: none; historical tickets: none.
- **Execution status:** NEEDS_BASELINE until the actual developer supplies current evidence. Owner/reviewer: Unassigned.

### P20-T02 — Run cross-module integrity scenarios

- **Outcome:** Execute receipt→bin/unit→assembly→transfer→outward→return/audit plus PO/bill/payment/bank/value and learner/service/access scenarios with safe fixtures.
- **Acceptance:** All 20 retained meeting cases and additional master controls pass, including concurrency/retry/unknown-result/denied access and authoritative source balances.
- **Change type:** VERIFY. Separate explicit owner approval is required before implementing any changed business, data, permission, authentication or integration logic.
- **Current evidence:** Reuse and verify; current deployed acceptance not established. This is not current production acceptance.
- **Priority:** P1 within this scope; source-control revalidation is not permission to mutate production.
- **Traceability:** Meeting AT01–AT20; master task acceptance; retained meeting IDs: none; historical tickets: none.
- **Execution status:** NEEDS_BASELINE until the actual developer supplies current evidence. Owner/reviewer: Unassigned.

### P20-T03 — Observe real operator usability

- **Outcome:** Test representative receiver/sender/counter/mechanic/finance/reviewer tasks on phone and desktop. Observe task success, wrong actions, hesitation and unnecessary clicks; revise with the owner.
- **Acceptance:** Staff can explain next action and consequence without training prompts; no arbitrary30-second physical-task target. Camera/keyboard/scanner and low-bandwidth recovery are usable.
- **Change type:** VERIFY. Separate explicit owner approval is required before implementing any changed business, data, permission, authentication or integration logic.
- **Current evidence:** Reuse and verify; current deployed acceptance not established. This is not current production acceptance.
- **Priority:** P1 within this scope; source-control revalidation is not permission to mutate production.
- **Traceability:** Owner audience and simplicity instructions; retained meeting IDs: none; historical tickets: none.
- **Execution status:** NEEDS_BASELINE until the actual developer supplies current evidence. Owner/reviewer: Unassigned.

### P20-T04 — Approved code, checks, migration and controlled rollout

- **Outcome:** Use reviewable branches/PRs and required npm run build plus relevant focused workflow/permission checks. Verify affected pages, data migration and rollback before authorized production release.
- **Acceptance:** Build/page evidence and deployed commit recorded per phase; no direct main commit/push. Each logic change has prior explicit owner approval and a concrete file/impact plan.
- **Change type:** VERIFY. Separate explicit owner approval is required before implementing any changed business, data, permission, authentication or integration logic.
- **Current evidence:** Reuse and verify; current deployed acceptance not established. This is not current production acceptance.
- **Priority:** P1 within this scope; source-control revalidation is not permission to mutate production.
- **Traceability:** AGENTS.md workflow; UI-only implementation boundary; retained meeting IDs: none; historical tickets: none.
- **Execution status:** NEEDS_BASELINE until the actual developer supplies current evidence. Owner/reviewer: Unassigned.

### P20-T05 — Developer handoff and phase closeout

- **Outcome:** Deliver final PRD/design versions, phase/task/ticket/route dispositions, known limitations and support/rollback notes. Require Anti Gravity/Pandey status updates with evidence and next action.
- **Acceptance:** Owner can identify current active phase, exact blocked task, dependency, accountable next action and proof of acceptance. No phase closes from a model assertion alone.
- **Change type:** VERIFY. Separate explicit owner approval is required before implementing any changed business, data, permission, authentication or integration logic.
- **Current evidence:** Reuse and verify; current deployed acceptance not established. This is not current production acceptance.
- **Priority:** P1 within this scope; source-control revalidation is not permission to mutate production.
- **Traceability:** Current phased-delivery request; retained meeting IDs: none; historical tickets: none.
- **Execution status:** NEEDS_BASELINE until the actual developer supplies current evidence. Owner/reviewer: Unassigned.

## Primary route ownership

This is a cross-route gate; no page is assigned exclusively to it.

Every applicable tab, modal, drawer, form, public/print variant, denied, loading, empty, error, saved and conflict state of these routes is included. A route is not the same as a unique screen. See the complete ownership ledger for aliases/desktop placeholders and ambiguity notes.

## Completion gate

All in-scope task/route/ticket dispositions are accepted or explicitly deferred; release evidence and rollback/handoff are complete. No unresolved critical integrity control is hidden.

All tasks receive a confirmed current disposition. Apply the master common screen contract; preserve fields/outcomes; record phone/web and relevant denied/retry/concurrency checks. For actual application changes follow ASK → PLAN → BUILD → VERIFY, including a concrete affected-file plan and required npm run build. Build success alone does not establish workflow acceptance.

## Anti Gravity handoff

Implement only this accepted phase scope on the actual matched branch. First identify what already works and the residual gap; link existing PRs. Propose phone/web screens and every nested state using the shared design. Explain each logic difference and wait for explicit approval before implementing that difference. Preserve existing data, source IDs, permissions and unrelated workflows. Make bounded PRs; never commit/push directly to main. Return the exact active task, current blocker, changed files, validation output, preview/deployed build, acceptance evidence and remaining work. Do not self-certify the phase from screenshots alone.

## Progress update

```text
Phase: P20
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
