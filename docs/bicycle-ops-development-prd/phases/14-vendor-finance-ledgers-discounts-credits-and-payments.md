# Phase 14 — Vendor finance, ledgers, discounts, credits and payments

[Master PRD](../Bicycle-Ops-Phased-Development-PRD.md) · P14 of 20 · Planning status: NEEDS_BASELINE

Make inventory and accounts traceable together while preserving Zoho as official financial source and BCH Ops as operational/reconciliation overlay.

## Inputs and dependency gate

Dependencies: P01, P02, P03, P06, P07.

**Decisions/input risks:** Legal entity/Zoho mapping; opening balances; recognition/valuation policy; discount terms/order; note types; payment accounts/post authority; TDS scope/rules.

Dependencies may be satisfied by a signed contract/design/source baseline for independent presentation work; a stock/finance/auth mutation requires its real implementation and approval dependencies. Do not use the numbering as an excuse to postpone a reproduced critical integrity defect.

## Work items

### P14-T01 — Accounts home with useful actions

- **Outcome:** Refresh Accounts and desktop equivalent around payables, receivables, money to verify, missing evidence, supplier issues and unresolved cases. Explain each number and prepare/review/approve/post stage.
- **Acceptance:** Every amount opens its same entity/period/population. Verify existing POS placement under Accounts instead of moving it again. Finance data is visible only with permitted scope.
- **Change type:** MIXED. Separate explicit owner approval is required before implementing any changed business, data, permission, authentication or integration logic.
- **Current evidence:** Reuse and verify; current deployed acceptance not established. This is not current production acceptance.
- **Priority:** P1 within this scope; source-control revalidation is not permission to mutate production.
- **Traceability:** INV-059; accounts dashboard request; retained meeting IDs: none; historical tickets: INV-059.
- **Execution status:** NEEDS_BASELINE until the actual developer supplies current evidence. Owner/reviewer: Unassigned.

### P14-T02 — Native vendor/brand ledgers and historical migration

- **Outcome:** Retain vendor-specific invoices/payments/credits/opening balances, claims/gaps, statement PDFs and issue updates separately for BCH/BCC. Reconcile old ledger-app data and links.
- **Acceptance:** Signed sample migration balances match source and evidence stays retrievable. A new menu link does not count as migrated history.
- **Change type:** MIXED. Separate explicit owner approval is required before implementing any changed business, data, permission, authentication or integration logic.
- **Current evidence:** Reuse and verify; current deployed acceptance not established. This is not current production acceptance.
- **Priority:** P1 within this scope; source-control revalidation is not permission to mutate production.
- **Traceability:** INV-061/076; owner ledger integration request; retained meeting IDs: none; historical tickets: INV-061, INV-076.
- **Execution status:** NEEDS_BASELINE until the actual developer supplies current evidence. Owner/reviewer: Unassigned.

### P14-T03 — PO commitment → bill → receipt/unit → inventory value

- **Outcome:** Show PO commitments separately from recognized bill payables; trace supplier bill through expected/approved receipts and unit movement/assembly/outward. Explain asset quantity/value bridge to official books.
- **Acceptance:** PO creation/internal transfer does not create duplicate purchase liability. Short receipt does not silently change supplier bill. Accountant approves recognition, cost allocation and cross-entity treatment.
- **Change type:** FUNCTIONAL. Separate explicit owner approval is required before implementing any changed business, data, permission, authentication or integration logic.
- **Current evidence:** Reuse and verify; current deployed acceptance not established. This is not current production acceptance.
- **Priority:** P0 within this scope; source-control revalidation is not permission to mutate production.
- **Traceability:** Owner accounts attachment; PO01/PO02; ST03; retained meeting IDs: none; historical tickets: none.
- **Execution status:** NEEDS_BASELINE until the actual developer supplies current evidence. Owner/reviewer: Unassigned.

### P14-T04 — Credit notes, expected brand credits and cash discounts

- **Outcome:** Separate expected claim, issued credit, unused balance and applied credit. Import credit and debit notes by immutable Zoho source ID, retaining correct note type, party and entity; apply approved CD terms/credits once, show net payable/captured/missed margin.
- **Acceptance:** Import one eligible credit note and one eligible debit note, then repeat: correct type/party/entity and no duplicates. Known invoice calculation traces all terms and remaining balance; expected credit is neither cash nor received credit. Prevent double application and wrong-vendor/entity note use.
- **Change type:** FUNCTIONAL. Separate explicit owner approval is required before implementing any changed business, data, permission, authentication or integration logic.
- **Current evidence:** Credit/claim models and CD summary exist; controls/current acceptance pending. This is not current production acceptance.
- **Priority:** P0 within this scope; source-control revalidation is not permission to mutate production.
- **Traceability:** INV-011/062/064/067; retained meeting IDs: none; historical tickets: INV-011, INV-062, INV-064, INV-067.
- **Execution status:** NEEDS_BASELINE until the actual developer supplies current evidence. Owner/reviewer: Unassigned.

### P14-T05 — Evidence-backed vendor payments and Zoho posting

- **Outcome:** Record bank account/date/vendor/UTR or transaction reference/amount and exact bill allocations with related PO context. Post authorized payment to Zoho once and retain returned ID/state.
- **Acceptance:** Allocation ownership and remaining payable validated. Any allowed unallocated amount is explicit. Unknown remote outcome is reconciled before retry; bank evidence is not authority to execute a bank transfer.
- **Change type:** FUNCTIONAL. Separate explicit owner approval is required before implementing any changed business, data, permission, authentication or integration logic.
- **Current evidence:** Payment entry exists; complete push/retry acceptance not established. This is not current production acceptance.
- **Priority:** P0 within this scope; source-control revalidation is not permission to mutate production.
- **Traceability:** INV-063; earlier owner accounts request; retained meeting IDs: none; historical tickets: INV-063.
- **Execution status:** NEEDS_BASELINE until the actual developer supplies current evidence. Owner/reviewer: Unassigned.

### P14-T06 — Reproduce and repair historical finance integrity cases

- **Outcome:** Revalidate cross-vendor allocation, cash+discount over-settlement and payment amount/allocation disagreement on actual branch. Preserve diagnostic evidence and fix root causes after explicit logic approval.
- **Acceptance:** VendorA payment cannot allocate vendor B bill. Bill 100 with cash 100+discount 20 cannot settle120 without a legitimate separate treatment. Submitted200/allocations 50 must expose/explain150, not lose it.
- **Change type:** FUNCTIONAL. Separate explicit owner approval is required before implementing any changed business, data, permission, authentication or integration logic.
- **Current evidence:** Historical local-function/stub findings; not certified live defects. This is not current production acceptance.
- **Priority:** P0 within this scope; source-control revalidation is not permission to mutate production.
- **Traceability:** Historical accounts audit; retained meeting IDs: none; historical tickets: none.
- **Execution status:** NEEDS_BASELINE until the actual developer supplies current evidence. Owner/reviewer: Unassigned.

### P14-T07 — Ageing, overdue history and discount opportunity

- **Outcome:** Use approved invoice/due-date basis and actual paid-date history; show outstanding residuals,30/45-day groups, priority and CD opportunity/capture/loss.
- **Acceptance:** Partial payment and late settlement do not reset true ageing or claim an unearned discount. Existing CD report is checked rather than duplicated.
- **Change type:** MIXED. Separate explicit owner approval is required before implementing any changed business, data, permission, authentication or integration logic.
- **Current evidence:** Reuse and verify; current deployed acceptance not established. This is not current production acceptance.
- **Priority:** P1 within this scope; source-control revalidation is not permission to mutate production.
- **Traceability:** INV-011/077; owner paid-when and overdue request; retained meeting IDs: none; historical tickets: INV-077.
- **Execution status:** NEEDS_BASELINE until the actual developer supplies current evidence. Owner/reviewer: Unassigned.

### P14-T08 — Conditional TDS register and evidence

- **Outcome:** Inventory the reported TDS capability, then specify accountant-approved register, payee/period/deduction/challan/payment evidence and unresolved review. This is separate from owner-deferred GST pages.
- **Acceptance:** Only proceed to detailed implementation with confirmed scope, approved rules and current source. No invented tax rates/dates or automatic tax payment/filing.
- **Change type:** PLAN. Separate explicit owner approval is required before implementing any changed business, data, permission, authentication or integration logic.
- **Current evidence:** Historical requirement; current deployed parity and accountant policy unverified. This is not current production acceptance.
- **Priority:** P1 within this scope; source-control revalidation is not permission to mutate production.
- **Traceability:** INV-086; retained meeting IDs: none; historical tickets: INV-086.
- **Execution status:** NEEDS_BASELINE until the actual developer supplies current evidence. Owner/reviewer: Unassigned.

## Primary route ownership

| Coverage ID | Route | Source/design boundary |
| --- | --- | --- |
| S002 | /accounts | src/app/(dashboard)/accounts/page.tsx |
| S013 | /bills | src/app/(dashboard)/bills/page.tsx |
| S006 | /accounts/vendor-ledger | src/app/(dashboard)/accounts/vendor-ledger/page.tsx |
| S012 | /bills/[id] | src/app/(dashboard)/bills/[id]/page.tsx |
| S033 | /ledger/[id] | src/app/(dashboard)/ledger/[id]/page.tsx |
| S042 | /payments/new | src/app/(dashboard)/payments/new/page.tsx |
| S147 | /desktop/accounts | src/app/desktop/accounts/page.tsx |

Every applicable tab, modal, drawer, form, public/print variant, denied, loading, empty, error, saved and conflict state of these routes is included. A route is not the same as a unique screen. See the complete ownership ledger for aliases/desktop placeholders and ambiguity notes.

## Completion gate

Entity-specific ledgers, source links, credits/discounts, payments and outstanding balances pass accountant-approved cases and reproduced integrity repairs.

All tasks receive a confirmed current disposition. Apply the master common screen contract; preserve fields/outcomes; record phone/web and relevant denied/retry/concurrency checks. For actual application changes follow ASK → PLAN → BUILD → VERIFY, including a concrete affected-file plan and required npm run build. Build success alone does not establish workflow acceptance.

## Anti Gravity handoff

Implement only this accepted phase scope on the actual matched branch. First identify what already works and the residual gap; link existing PRs. Propose phone/web screens and every nested state using the shared design. Explain each logic difference and wait for explicit approval before implementing that difference. Preserve existing data, source IDs, permissions and unrelated workflows. Make bounded PRs; never commit/push directly to main. Return the exact active task, current blocker, changed files, validation output, preview/deployed build, acceptance evidence and remaining work. Do not self-certify the phase from screenshots alone.

## Progress update

```text
Phase: P14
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
