# Phase 15 — Bank, POS, cash and customer receivables

[Master PRD](../Bicycle-Ops-Phased-Development-PRD.md) · P15 of 20 · Planning status: NEEDS_BASELINE

Show what money is truly received, pending, matched or unexplained without closing unresolved differences.

## Inputs and dependency gate

Dependencies: P01, P02, P03, P13, P14.

**Decisions/input risks:** Shift/register boundaries; bank account mappings/formats; MDR/fees/tolerances; loan source inputs; receivable ownership and sign-off policy.

Dependencies may be satisfied by a signed contract/design/source baseline for independent presentation work; a stock/finance/auth mutation requires its real implementation and approval dependencies. Do not use the numbering as an excuse to postpone a reproduced critical integrity defect.

## Work items

### P15-T01 — Counter cash and daily/shift close

- **Outcome:** Compare counted cash with opening cash + cash receipts + evidenced cash-in − refunds/expenses/deposits/cash-out for the proper store/register/shift.
- **Acceptance:** Expected/count/variance/actor/time and sign-off retained. Omitted cash movements cannot create a false match. No automatic loss-of-pay or write-off.
- **Change type:** FUNCTIONAL. Separate explicit owner approval is required before implementing any changed business, data, permission, authentication or integration logic.
- **Current evidence:** Reuse and verify; current deployed acceptance not established. This is not current production acceptance.
- **Priority:** P0 within this scope; source-control revalidation is not permission to mutate production.
- **Traceability:** INV-059/065; retained meeting IDs: none; historical tickets: INV-065.
- **Execution status:** NEEDS_BASELINE until the actual developer supplies current evidence. Owner/reviewer: Unassigned.

### P15-T02 — Card/EDC batch settlement and charges

- **Outcome:** Link ICICI EDC/POS batch/email evidence to bank credit; show gross, documented MDR/charges/adjustments, expected net, received net and remaining difference.
- **Acceptance:** Expected10000/received 9500 retains500 unresolved unless separately evidenced charges explain it. A95% threshold alone cannot mean Fully matched.
- **Change type:** FUNCTIONAL. Separate explicit owner approval is required before implementing any changed business, data, permission, authentication or integration logic.
- **Current evidence:** Partial matching exists; historical equality-control gap. This is not current production acceptance.
- **Priority:** P0 within this scope; source-control revalidation is not permission to mutate production.
- **Traceability:** INV-066; retained meeting IDs: none; historical tickets: INV-066.
- **Execution status:** NEEDS_BASELINE until the actual developer supplies current evidence. Owner/reviewer: Unassigned.

### P15-T03 — Loan approval/disbursement/settlement cases

- **Outcome:** Link each Bajaj/finance sale to approval, expected payout, actual disbursement/fees and bank settlement. Separate customer down-payment from finance clearing.
- **Acceptance:** Approval is not cash received; partial payouts and missing reference stay pending. Authorized export/API/portal inputs are established, not assumed.
- **Change type:** FUNCTIONAL. Separate explicit owner approval is required before implementing any changed business, data, permission, authentication or integration logic.
- **Current evidence:** Reuse and verify; current deployed acceptance not established. This is not current production acceptance.
- **Priority:** P1 within this scope; source-control revalidation is not permission to mutate production.
- **Traceability:** INV-068; retained meeting IDs: none; historical tickets: INV-068.
- **Execution status:** NEEDS_BASELINE until the actual developer supplies current evidence. Owner/reviewer: Unassigned.

### P15-T04 — Customer/corporate receivables and imported payments

- **Outcome:** Show authoritative invoice balance, historical payments/credits and pending amount. Separate customer due from card/loan settlement transit to avoid counting the same money twice.
- **Acceptance:** Source part-paid balance4000 does not import as10000 outstanding. Customer payments retain invoice/source identity, permitted allocations and date/reference.
- **Change type:** FUNCTIONAL. Separate explicit owner approval is required before implementing any changed business, data, permission, authentication or integration logic.
- **Current evidence:** Receivable pages exist; historical import balance-control gap. This is not current production acceptance.
- **Priority:** P0 within this scope; source-control revalidation is not permission to mutate production.
- **Traceability:** INV-069; accounts audit; retained meeting IDs: none; historical tickets: INV-069.
- **Execution status:** NEEDS_BASELINE until the actual developer supplies current evidence. Owner/reviewer: Unassigned.

### P15-T05 — Four-bank statement reconciliation

- **Outcome:** Map ICICI, HDFC Hub, Centre HDFC and Dhanlaxmi inputs; deduplicate overlapping statement imports and propose traceable matches with source timestamps. Provide selected-week review with a configured sign-off owner and retained sign-off evidence.
- **Acceptance:** For a selected week, opening/closing/matched/unmatched totals reconcile by account and the authorized weekly sign-off retains actor/time/evidence. Empty un-fetched lists are not proof of integration failure; ambiguous AI matches require review.
- **Change type:** FUNCTIONAL. Separate explicit owner approval is required before implementing any changed business, data, permission, authentication or integration logic.
- **Current evidence:** Reuse and verify; current deployed acceptance not established. This is not current production acceptance.
- **Priority:** P1 within this scope; source-control revalidation is not permission to mutate production.
- **Traceability:** INV-074; bank statement owner request; retained meeting IDs: none; historical tickets: INV-074.
- **Execution status:** NEEDS_BASELINE until the actual developer supplies current evidence. Owner/reviewer: Unassigned.

### P15-T06 — Unexplained transaction clarification queue

- **Outcome:** Assign unmatched credits/debits to configured clarification owner; retain accountant/owner notes, evidence and approved final mapping.
- **Acceptance:** Suspense entry remains visible until approved resolution; no silent deletion or arbitrary revenue/expense categorization.
- **Change type:** MIXED. Separate explicit owner approval is required before implementing any changed business, data, permission, authentication or integration logic.
- **Current evidence:** Reuse and verify; current deployed acceptance not established. This is not current production acceptance.
- **Priority:** P1 within this scope; source-control revalidation is not permission to mutate production.
- **Traceability:** INV-075; retained meeting IDs: none; historical tickets: INV-075.
- **Execution status:** NEEDS_BASELINE until the actual developer supplies current evidence. Owner/reviewer: Unassigned.

### P15-T07 — Financial matching integrity and reporting acceptance

- **Outcome:** Revalidate settlement equality, receivable balances, duplicate transactions, partial allocations and source-import timing across customer/card/loan/bank paths.
- **Acceptance:** All matched statuses reconcile gross-to-net with explainable residuals; one transaction cannot satisfy two incompatible allocations. No false success on failed source loads.
- **Change type:** FUNCTIONAL. Separate explicit owner approval is required before implementing any changed business, data, permission, authentication or integration logic.
- **Current evidence:** Reuse and verify; current deployed acceptance not established. This is not current production acceptance.
- **Priority:** P0 within this scope; source-control revalidation is not permission to mutate production.
- **Traceability:** Historical accounts audit; INV-065/066/068/069/074; retained meeting IDs: none; historical tickets: none.
- **Execution status:** NEEDS_BASELINE until the actual developer supplies current evidence. Owner/reviewer: Unassigned.

## Primary route ownership

| Coverage ID | Route | Source/design boundary |
| --- | --- | --- |
| S001 | /accounts/bank-upload | src/app/(dashboard)/accounts/bank-upload/page.tsx |
| S005 | /accounts/settlement | src/app/(dashboard)/accounts/settlement/page.tsx |
| S003 | /accounts/reconcile/[id] | src/app/(dashboard)/accounts/reconcile/[id]/page.tsx |
| S004 | /accounts/settlement/[id] | src/app/(dashboard)/accounts/settlement/[id]/page.tsx |
| S018 | /customers | src/app/(dashboard)/customers/page.tsx |
| S051 | /receivables | src/app/(dashboard)/receivables/page.tsx |
| S049 | /receivables/[id] | src/app/(dashboard)/receivables/[id]/page.tsx |
| S050 | /receivables/new | src/app/(dashboard)/receivables/new/page.tsx |
| S017 | /customers/[id]/receivables | src/app/(dashboard)/customers/[id]/receivables/page.tsx |

Every applicable tab, modal, drawer, form, public/print variant, denied, loading, empty, error, saved and conflict state of these routes is included. A route is not the same as a unique screen. See the complete ownership ledger for aliases/desktop placeholders and ambiguity notes.

## Completion gate

Cash, card, loan, bank and customer balances reconcile to approved source samples; unresolved money stays assigned and visible.

All tasks receive a confirmed current disposition. Apply the master common screen contract; preserve fields/outcomes; record phone/web and relevant denied/retry/concurrency checks. For actual application changes follow ASK → PLAN → BUILD → VERIFY, including a concrete affected-file plan and required npm run build. Build success alone does not establish workflow acceptance.

## Anti Gravity handoff

Implement only this accepted phase scope on the actual matched branch. First identify what already works and the residual gap; link existing PRs. Propose phone/web screens and every nested state using the shared design. Explain each logic difference and wait for explicit approval before implementing that difference. Preserve existing data, source IDs, permissions and unrelated workflows. Make bounded PRs; never commit/push directly to main. Return the exact active task, current blocker, changed files, validation output, preview/deployed build, acceptance evidence and remaining work. Do not self-certify the phase from screenshots alone.

## Progress update

```text
Phase: P15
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
