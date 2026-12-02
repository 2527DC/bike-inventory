# Phase 12 — Returns, secondhand stock and complaints

[Master PRD](../Bicycle-Ops-Phased-Development-PRD.md) · P12 of 20 · Planning status: NEEDS_BASELINE

Link reverse movement, physical inspection and financial disposition without confusing requested pickup with returned saleable stock.

## Inputs and dependency gate

Dependencies: P01, P02, P03, P05, P11.

**Decisions/input risks:** Return/refund authority; pickup states; used-cycle valuation; condition/quarantine; invoice-unit match; complaint owner.

Dependencies may be satisfied by a signed contract/design/source baseline for independent presentation work; a stock/finance/auth mutation requires its real implementation and approval dependencies. Do not use the numbering as an excuse to postpone a reproduced critical integrity defect.

## Work items

### P12-T01 — Reverse pickup and exchange workflow

- **Outcome:** Define trigger, responsible role, states and original customer/delivery/invoice links. Separate request, scheduled collection, collected, physically received and resolved.
- **Acceptance:** One approved example runs end-to-end; request/collection alone does not create saleable stock. Return and exchange retain distinct financial context.
- **Change type:** FUNCTIONAL. Separate explicit owner approval is required before implementing any changed business, data, permission, authentication or integration logic.
- **Current evidence:** Incomplete specification; owner decisions required. This is not current production acceptance.
- **Priority:** P1 within this scope; source-control revalidation is not permission to mutate production.
- **Traceability:** OB13; INV-057/087; retained meeting IDs: OB13; historical tickets: INV-057.
- **Execution status:** NEEDS_BASELINE until the actual developer supplies current evidence. Owner/reviewer: Unassigned.

### P12-T02 — Secondhand intake and sale

- **Outcome:** Record exact used unit, condition, evidence, source exchange/purchase and invoice-linked sale. Refresh secondhand list/detail/actions.
- **Acceptance:** Correct unit leaves available stock once; unknown invoice-unit mapping stays unresolved rather than guessing. Preserve sale audit history.
- **Change type:** MIXED. Separate explicit owner approval is required before implementing any changed business, data, permission, authentication or integration logic.
- **Current evidence:** Reuse and verify; current deployed acceptance not established. This is not current production acceptance.
- **Priority:** P1 within this scope; source-control revalidation is not permission to mutate production.
- **Traceability:** INV-088; OB13; retained meeting IDs: none; historical tickets: INV-088.
- **Execution status:** NEEDS_BASELINE until the actual developer supplies current evidence. Owner/reviewer: Unassigned.

### P12-T03 — Delivery problem to linked complaint

- **Outcome:** Carry customer, original sale/delivery/items, problem/evidence and responsible queue into Customer Complaints and service follow-up.
- **Acceptance:** No re-entered disconnected complaint or duplicate on retry. Customer-service handoff and permissions are visible.
- **Change type:** MIXED. Separate explicit owner approval is required before implementing any changed business, data, permission, authentication or integration logic.
- **Current evidence:** Reuse and verify; current deployed acceptance not established. This is not current production acceptance.
- **Priority:** P1 within this scope; source-control revalidation is not permission to mutate production.
- **Traceability:** INV-054; complaints routes; retained meeting IDs: none; historical tickets: INV-054.
- **Execution status:** NEEDS_BASELINE until the actual developer supplies current evidence. Owner/reviewer: Unassigned.

### P12-T04 — Approved refund/credit and stock disposition

- **Outcome:** Review return quantity/reason, original financial source, approved refund/credit and stock adjustment separately.
- **Acceptance:** No double refund/credit or duplicate stock addition. A supplier credit note, customer refund and physical return remain different events.
- **Change type:** FUNCTIONAL. Separate explicit owner approval is required before implementing any changed business, data, permission, authentication or integration logic.
- **Current evidence:** Reuse and verify; current deployed acceptance not established. This is not current production acceptance.
- **Priority:** P0 within this scope; source-control revalidation is not permission to mutate production.
- **Traceability:** INV-087; owner accounts return request; retained meeting IDs: none; historical tickets: INV-087.
- **Execution status:** NEEDS_BASELINE until the actual developer supplies current evidence. Owner/reviewer: Unassigned.

### P12-T05 — Inspect and place returned stock

- **Outcome:** After physical receipt, record condition, quarantine/repair/resale decision, bin/location and product/unit identity.
- **Acceptance:** Damaged/unidentified goods are not immediately available for sale. Rework links to service/assembly without duplicate units.
- **Change type:** FUNCTIONAL. Separate explicit owner approval is required before implementing any changed business, data, permission, authentication or integration logic.
- **Current evidence:** Reuse and verify; current deployed acceptance not established. This is not current production acceptance.
- **Priority:** P1 within this scope; source-control revalidation is not permission to mutate production.
- **Traceability:** OB13; returns/condition contracts; retained meeting IDs: none; historical tickets: none.
- **Execution status:** NEEDS_BASELINE until the actual developer supplies current evidence. Owner/reviewer: Unassigned.

## Primary route ownership

| Coverage ID | Route | Source/design boundary |
| --- | --- | --- |
| S063 | /second-hand | src/app/(dashboard)/second-hand/page.tsx |
| S061 | /second-hand/[id] | src/app/(dashboard)/second-hand/[id]/page.tsx |
| S062 | /second-hand/new | src/app/(dashboard)/second-hand/new/page.tsx |
| S064 | /second-hand/verify | src/app/(dashboard)/second-hand/verify/page.tsx |
| S016 | /complaints | src/app/(dashboard)/complaints/page.tsx |

Every applicable tab, modal, drawer, form, public/print variant, denied, loading, empty, error, saved and conflict state of these routes is included. A route is not the same as a unique screen. See the complete ownership ledger for aliases/desktop placeholders and ambiguity notes.

## Completion gate

Customer return, exchange, reverse pickup, used-cycle intake/sale and complaint journeys have approved policies and repeat-safe stock/financial effects.

All tasks receive a confirmed current disposition. Apply the master common screen contract; preserve fields/outcomes; record phone/web and relevant denied/retry/concurrency checks. For actual application changes follow ASK → PLAN → BUILD → VERIFY, including a concrete affected-file plan and required npm run build. Build success alone does not establish workflow acceptance.

## Anti Gravity handoff

Implement only this accepted phase scope on the actual matched branch. First identify what already works and the residual gap; link existing PRs. Propose phone/web screens and every nested state using the shared design. Explain each logic difference and wait for explicit approval before implementing that difference. Preserve existing data, source IDs, permissions and unrelated workflows. Make bounded PRs; never commit/push directly to main. Return the exact active task, current blocker, changed files, validation output, preview/deployed build, acceptance evidence and remaining work. Do not self-certify the phase from screenshots alone.

## Progress update

```text
Phase: P12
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
