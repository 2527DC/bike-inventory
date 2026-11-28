# Phase 09 — Stock audit and reconciliation

[Master PRD](../Bicycle-Ops-Phased-Development-PRD.md) · P09 of 20 · Planning status: NEEDS_BASELINE

Give counters an understandable count task and supervisors an evidence-backed decision before any adjustment.

## Inputs and dependency gate

Dependencies: P01, P02, P03, P05.

**Decisions/input risks:** Freeze/reconcile/recount strategy; adjustment versus difference-only authority; baseline scope and realistic schedule; recurring audit frequency.

Dependencies may be satisfied by a signed contract/design/source baseline for independent presentation work; a stock/finance/auth mutation requires its real implementation and approval dependencies. Do not use the numbering as an excuse to postpone a reproduced critical integrity defect.

## Work items

### P09-T01 — Assign clear multi-bin audit work

- **Outcome:** Choose location photos, bins/directions/count quantities, counter role and due date. Sort largest stock first where useful; link notification to exact audit.
- **Acceptance:** Known bin quantities/sort order match records. Assignee sees what/where/when/how and cannot count a different scope unnoticed.
- **Change type:** MIXED. Separate explicit owner approval is required before implementing any changed business, data, permission, authentication or integration logic.
- **Current evidence:** Reuse and verify; current deployed acceptance not established. This is not current production acceptance.
- **Priority:** P1 within this scope; source-control revalidation is not permission to mutate production.
- **Traceability:** AU01; INV-029/032; retained meeting IDs: AU01; historical tickets: INV-032.
- **Execution status:** NEEDS_BASELINE until the actual developer supplies current evidence. Owner/reviewer: Unassigned.

### P09-T02 — Expected-visible SKU and condition counting

- **Outcome:** Show expected quantity separately from actual; search brand/name/SKU/category. Count assembled/unassembled and quantity-only classes appropriately, including actual zero.
- **Acceptance:** Saved product/bin/condition breakdown reconciles; zero remains a valid count. Bulk expected-as-actual cannot silently replace physical checking.
- **Change type:** MIXED. Separate explicit owner approval is required before implementing any changed business, data, permission, authentication or integration logic.
- **Current evidence:** Reuse and verify; current deployed acceptance not established. This is not current production acceptance.
- **Priority:** P1 within this scope; source-control revalidation is not permission to mutate production.
- **Traceability:** AU02; INV-033; expected-visible answer; retained meeting IDs: AU02; historical tickets: INV-033.
- **Execution status:** NEEDS_BASELINE until the actual developer supplies current evidence. Owner/reviewer: Unassigned.

### P09-T03 — Unknown product photo observation

- **Outcome:** If a physical item cannot be identified, capture/upload photo with location, description and observed quantity and route it to an authorized resolver.
- **Acceptance:** Observation is retained and linked after product mapping; it does not silently create an SKU, valuation or saleable stock.
- **Change type:** FUNCTIONAL. Separate explicit owner approval is required before implementing any changed business, data, permission, authentication or integration logic.
- **Current evidence:** Reuse and verify; current deployed acceptance not established. This is not current production acceptance.
- **Priority:** P1 within this scope; source-control revalidation is not permission to mutate production.
- **Traceability:** AU03; meeting unidentified product question; retained meeting IDs: AU03; historical tickets: none.
- **Execution status:** NEEDS_BASELINE until the actual developer supplies current evidence. Owner/reviewer: Unassigned.

### P09-T04 — Supervisor variance approval and posting mode

- **Outcome:** Separate submitted evidence, approved difference and actual stock adjustment. Make record-differences-only versus adjust-system-stock explicit to permitted reviewers.
- **Acceptance:** No stock changes on count submission. Authorized approved adjustment applies once with reason; denied/stale/recount outcomes preserve evidence.
- **Change type:** FUNCTIONAL. Separate explicit owner approval is required before implementing any changed business, data, permission, authentication or integration logic.
- **Current evidence:** Reuse and verify; current deployed acceptance not established. This is not current production acceptance.
- **Priority:** P0 within this scope; source-control revalidation is not permission to mutate production.
- **Traceability:** AU04; adjustment-after-approval answer; retained meeting IDs: AU04; historical tickets: none.
- **Execution status:** NEEDS_BASELINE until the actual developer supplies current evidence. Owner/reviewer: Unassigned.

### P09-T05 — Movements during a count

- **Outcome:** Record count time/snapshot and explain receipts/transfers/sales during the audit. Implement an agreed freeze, movement reconciliation or recount strategy.
- **Acceptance:** A transfer/sale during counting cannot be overwritten by a later stale total. Reviewer sees relevant movement context before adjustment.
- **Change type:** FUNCTIONAL. Separate explicit owner approval is required before implementing any changed business, data, permission, authentication or integration logic.
- **Current evidence:** Reuse and verify; current deployed acceptance not established. This is not current production acceptance.
- **Priority:** P0 within this scope; source-control revalidation is not permission to mutate production.
- **Traceability:** AU05; audit current control risks; retained meeting IDs: AU05; historical tickets: none.
- **Execution status:** NEEDS_BASELINE until the actual developer supplies current evidence. Owner/reviewer: Unassigned.

### P09-T06 — Full baseline and recurring physical coverage

- **Outcome:** Plan all approved physical classes, including tubes/spares/accessories, not only visible bicycle SKUs. Agree SKU conventions, coverage checkpoints and recurring audits.
- **Acceptance:** Every in-scope location/bin/class has an accountable completed or unresolved count. Meeting relative deadlines/jokes are not a new fixed delivery or payroll rule.
- **Change type:** PLAN. Separate explicit owner approval is required before implementing any changed business, data, permission, authentication or integration logic.
- **Current evidence:** Reuse and verify; current deployed acceptance not established. This is not current production acceptance.
- **Priority:** P1 within this scope; source-control revalidation is not permission to mutate production.
- **Traceability:** AU06; INV-089; complete-godown objective; retained meeting IDs: AU06; historical tickets: none.
- **Execution status:** NEEDS_BASELINE until the actual developer supplies current evidence. Owner/reviewer: Unassigned.

## Primary route ownership

| Coverage ID | Route | Source/design boundary |
| --- | --- | --- |
| S129 | /stock-audit | src/app/(dashboard)/stock-audit/page.tsx |
| S125 | /stock-audit/[id] | src/app/(dashboard)/stock-audit/[id]/page.tsx |
| S127 | /stock-audit/brand-count | src/app/(dashboard)/stock-audit/brand-count/page.tsx |
| S128 | /stock-audit/new | src/app/(dashboard)/stock-audit/new/page.tsx |
| S126 | /stock-audit/[id]/review | src/app/(dashboard)/stock-audit/[id]/review/page.tsx |

Every applicable tab, modal, drawer, form, public/print variant, denied, loading, empty, error, saved and conflict state of these routes is included. A route is not the same as a unique screen. See the complete ownership ledger for aliases/desktop placeholders and ambiguity notes.

## Completion gate

Assignment, expected-visible count, unknown-product report, variance review and approved adjustment work with concurrent movements and all approved item classes.

All tasks receive a confirmed current disposition. Apply the master common screen contract; preserve fields/outcomes; record phone/web and relevant denied/retry/concurrency checks. For actual application changes follow ASK → PLAN → BUILD → VERIFY, including a concrete affected-file plan and required npm run build. Build success alone does not establish workflow acceptance.

## Anti Gravity handoff

Implement only this accepted phase scope on the actual matched branch. First identify what already works and the residual gap; link existing PRs. Propose phone/web screens and every nested state using the shared design. Explain each logic difference and wait for explicit approval before implementing that difference. Preserve existing data, source IDs, permissions and unrelated workflows. Make bounded PRs; never commit/push directly to main. Return the exact active task, current blocker, changed files, validation output, preview/deployed build, acceptance evidence and remaining work. Do not self-certify the phase from screenshots alone.

## Progress update

```text
Phase: P09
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
