# Phase 13 — Expenses

[Master PRD](../Bicycle-Ops-Phased-Development-PRD.md) · P13 of 20 · Planning status: NEEDS_BASELINE

Let staff record real store spending in a few understandable actions while keeping payer and evidence traceable.

## Inputs and dependency gate

Dependencies: P01, P02, P03.

**Decisions/input risks:** Approved categories/payment methods; source statements/chats; department versus payer meaning; receipt requirements and review/post policy.

Dependencies may be satisfied by a signed contract/design/source baseline for independent presentation work; a stock/finance/auth mutation requires its real implementation and approval dependencies. Do not use the numbering as an excuse to postpone a reproduced critical integrity defect.

## Work items

### P13-T01 — Simple expense entry

- **Outcome:** Refine amount → category → payer/payment method → photo → submit, retaining necessary date/store without a redundant final review screen.
- **Acceptance:** Phone/web staff can record150 and retrieve the same details/photo. Failed upload/save is clear and preserves entry. Existing working preset/wizard is reused.
- **Change type:** MIXED. Separate explicit owner approval is required before implementing any changed business, data, permission, authentication or integration logic.
- **Current evidence:** Expense wizard and newer live presets exist; current acceptance pending. This is not current production acceptance.
- **Priority:** P1 within this scope; source-control revalidation is not permission to mutate production.
- **Traceability:** INV-003/005; retained meeting IDs: none; historical tickets: INV-003.
- **Execution status:** NEEDS_BASELINE until the actual developer supplies current evidence. Owner/reviewer: Unassigned.

### P13-T02 — Real categories and trustworthy presets

- **Outcome:** Derive categories from authorized bank data and the two regular spenders’ chats; keep tea/beverages, porter/delivery, transport and stationery as reviewed starting points.
- **Acceptance:** Record source coverage and owner approval; zero bank lines/one chat is not proven two-spender/bank analysis. AI suggestions or fixed preset amounts are not treated as facts.
- **Change type:** MIXED. Separate explicit owner approval is required before implementing any changed business, data, permission, authentication or integration logic.
- **Current evidence:** Category-mining UI observed; requested source provenance incomplete. This is not current production acceptance.
- **Priority:** P1 within this scope; source-control revalidation is not permission to mutate production.
- **Traceability:** INV-004/005; retained meeting IDs: none; historical tickets: INV-004, INV-005.
- **Execution status:** NEEDS_BASELINE until the actual developer supplies current evidence. Owner/reviewer: Unassigned.

### P13-T03 — Payer, store and department attribution

- **Outcome:** Distinguish who entered, who paid, reimbursement owed, store and department/cost purpose. Keep nonstaff payer handling and permissions understandable.
- **Acceptance:** Reports/filtering retain correct attribution after reload. Store assignment alone is not a department model.
- **Change type:** MIXED. Separate explicit owner approval is required before implementing any changed business, data, permission, authentication or integration logic.
- **Current evidence:** Reuse and verify; current deployed acceptance not established. This is not current production acceptance.
- **Priority:** P1 within this scope; source-control revalidation is not permission to mutate production.
- **Traceability:** INV-070; owner expense request; retained meeting IDs: none; historical tickets: INV-070.
- **Execution status:** NEEDS_BASELINE until the actual developer supplies current evidence. Owner/reviewer: Unassigned.

### P13-T04 — Expense evidence and finance integration

- **Outcome:** Keep receipt/photo, amount/date/payment reference, review and source posting distinct. Trace cash expenses into cash-close and authorized finance records once.
- **Acceptance:** Retry/import cannot duplicate expense or reduce cash twice; rejected/missing evidence remains visible. No automatic bank transfer or new finance authority.
- **Change type:** MIXED. Separate explicit owner approval is required before implementing any changed business, data, permission, authentication or integration logic.
- **Current evidence:** Reuse and verify; current deployed acceptance not established. This is not current production acceptance.
- **Priority:** P1 within this scope; source-control revalidation is not permission to mutate production.
- **Traceability:** INV-003/070; owner inventory/accounts integration; retained meeting IDs: none; historical tickets: none.
- **Execution status:** NEEDS_BASELINE until the actual developer supplies current evidence. Owner/reviewer: Unassigned.

## Primary route ownership

| Coverage ID | Route | Source/design boundary |
| --- | --- | --- |
| S030 | /expenses | src/app/(dashboard)/expenses/page.tsx |
| S029 | /expenses/new | src/app/(dashboard)/expenses/new/page.tsx |

Every applicable tab, modal, drawer, form, public/print variant, denied, loading, empty, error, saved and conflict state of these routes is included. A route is not the same as a unique screen. See the complete ownership ledger for aliases/desktop placeholders and ambiguity notes.

## Completion gate

Existing expense entry/presets/categories are revalidated and refined, with evidence retrieval, attribution and financial review intact.

All tasks receive a confirmed current disposition. Apply the master common screen contract; preserve fields/outcomes; record phone/web and relevant denied/retry/concurrency checks. For actual application changes follow ASK → PLAN → BUILD → VERIFY, including a concrete affected-file plan and required npm run build. Build success alone does not establish workflow acceptance.

## Anti Gravity handoff

Implement only this accepted phase scope on the actual matched branch. First identify what already works and the residual gap; link existing PRs. Propose phone/web screens and every nested state using the shared design. Explain each logic difference and wait for explicit approval before implementing that difference. Preserve existing data, source IDs, permissions and unrelated workflows. Make bounded PRs; never commit/push directly to main. Return the exact active task, current blocker, changed files, validation output, preview/deployed build, acceptance evidence and remaining work. Do not self-certify the phase from screenshots alone.

## Progress update

```text
Phase: P13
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
