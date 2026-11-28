# Phase 06 — Purchasing, replenishment and vendors

[Master PRD](../Bicycle-Ops-Phased-Development-PRD.md) · P06 of 20 · Planning status: NEEDS_BASELINE

Connect demand to one reviewable purchase order, supplier documents and expected inbound without duplicate financial records.

## Inputs and dependency gate

Dependencies: P01, P02, P03, P05.

**Decisions/input risks:** Zoho PO creation event; PO approver; vendor email approach/sender; store targets; prebooking demand definition; remote draft versus commitment.

Dependencies may be satisfied by a signed contract/design/source baseline for independent presentation work; a stock/finance/auth mutation requires its real implementation and approval dependencies. Do not use the numbering as an excuse to postpone a reproduced critical integrity defect.

## Work items

### P06-T01 — PO list, detail and supplier-invoice search

- **Outcome:** Show PO number, supplier invoice reference(s), vendor, date, approval and sync state. Keep one PO/multiple supplier invoices visible and searchable.
- **Acceptance:** Known invoice reference finds the correct PO/inbound record; missing invoice says Not yet linked, not a substituted internal number. This is Bicycle Ops UI, not Zoho SaaS customization.
- **Change type:** MIXED. Separate explicit owner approval is required before implementing any changed business, data, permission, authentication or integration logic.
- **Current evidence:** Reuse and verify; current deployed acceptance not established. This is not current production acceptance.
- **Priority:** P1 within this scope; source-control revalidation is not permission to mutate production.
- **Traceability:** PO03; explicit invoice-list answer; retained meeting IDs: PO03; historical tickets: none.
- **Execution status:** NEEDS_BASELINE until the actual developer supplies current evidence. Owner/reviewer: Unassigned.

### P06-T02 — Create one linked Zoho PO

- **Outcome:** Enter the order once in Ops; sync exact vendor/entity/lines using retained source IDs. Confirm when a draft is created versus approved/issued.
- **Acceptance:** Retries/unknown results reconcile before creation. One local order links one intended Zoho PO; failure is visible and does not fabricate success.
- **Change type:** FUNCTIONAL. Separate explicit owner approval is required before implementing any changed business, data, permission, authentication or integration logic.
- **Current evidence:** Requested integration; current behavior must be reconciled. This is not current production acceptance.
- **Priority:** P0 within this scope; source-control revalidation is not permission to mutate production.
- **Traceability:** PO01; prior owner accounts request; retained meeting IDs: PO01; historical tickets: none.
- **Execution status:** NEEDS_BASELINE until the actual developer supplies current evidence. Owner/reviewer: Unassigned.

### P06-T03 — PO approval and expected inbound handoff

- **Outcome:** Separate purchasing approval, supplier invoice review and physical receipt approval. Approved procurement produces one linked expected inbound requirement at the agreed event.
- **Acceptance:** PO approval creates zero physical stock and no duplicate supplier payable. A later bill links to the same expectation without duplicating demand.
- **Change type:** FUNCTIONAL. Separate explicit owner approval is required before implementing any changed business, data, permission, authentication or integration logic.
- **Current evidence:** Reuse and verify; current deployed acceptance not established. This is not current production acceptance.
- **Priority:** P0 within this scope; source-control revalidation is not permission to mutate production.
- **Traceability:** PO02; owner approval meeting; retained meeting IDs: PO02; historical tickets: none.
- **Execution status:** NEEDS_BASELINE until the actual developer supplies current evidence. Owner/reviewer: Unassigned.

### P06-T04 — Vendor/brand directory and terms

- **Outcome:** Refresh vendor list/detail, contacts, brand relationships, lead time, order evidence and linked ledger/issues. Distinguish supplier from brand.
- **Acceptance:** Ordering uses the correct vendor/entity and current terms. Missing vendor linkage is surfaced rather than guessed from brand.
- **Change type:** MIXED. Separate explicit owner approval is required before implementing any changed business, data, permission, authentication or integration logic.
- **Current evidence:** Reuse and verify; current deployed acceptance not established. This is not current production acceptance.
- **Priority:** P1 within this scope; source-control revalidation is not permission to mutate production.
- **Traceability:** INV-025; vendor routes; supplier ownership request; retained meeting IDs: none; historical tickets: none.
- **Execution status:** NEEDS_BASELINE until the actual developer supplies current evidence. Owner/reviewer: Unassigned.

### P06-T05 — Store replenishment targets and prebooking demand

- **Outcome:** Persist approved per-store/product min/target/max and lead-time inputs. Separate transfer-from-warehouse opportunities from supplier purchase demand. Include outstanding customer prebooks once.
- **Acceptance:** Known sale/shortage yields one demand; existing warehouse stock and open orders/reservations are considered under approved rules. Global targets are not falsely labelled per-store.
- **Change type:** FUNCTIONAL. Separate explicit owner approval is required before implementing any changed business, data, permission, authentication or integration logic.
- **Current evidence:** Historical target/reorder chain gaps; verify current implementation. This is not current production acceptance.
- **Priority:** P1 within this scope; source-control revalidation is not permission to mutate production.
- **Traceability:** INV-046/093/094; OB05; ST04; retained meeting IDs: OB05; historical tickets: INV-093, INV-094.
- **Execution status:** NEEDS_BASELINE until the actual developer supplies current evidence. Owner/reviewer: Unassigned.

### P06-T06 — PO and supplier-bill integrity

- **Outcome:** Revalidate returned total mismatch, cross-vendor duplicate-bill lookup and repeat-created POs. Fix only reproduced current failures through approved logic changes.
- **Acceptance:** Known vendor A cannot link vendor B bill; mismatched total is reviewed/rejected; retry does not create two orders or silently relink an existing bill.
- **Change type:** FUNCTIONAL. Separate explicit owner approval is required before implementing any changed business, data, permission, authentication or integration logic.
- **Current evidence:** Historical ba32fd5 function/stub reproductions; not certified live defects. This is not current production acceptance.
- **Priority:** P0 within this scope; source-control revalidation is not permission to mutate production.
- **Traceability:** Historical PO audit results; retained meeting IDs: none; historical tickets: none.
- **Execution status:** NEEDS_BASELINE until the actual developer supplies current evidence. Owner/reviewer: Unassigned.

### P06-T07 — PO email and document handoff

- **Outcome:** Reuse designated-sender PO PDF attachment flow; show recipient/CC/note and real sending readiness. Resolve Gmail compose versus in-app SMTP approach.
- **Acceptance:** Compose opened is not Sent. A confirmed send retains actual result and PO file; sender/vendor and errors are visible. No email is sent by this document.
- **Change type:** MIXED. Separate explicit owner approval is required before implementing any changed business, data, permission, authentication or integration logic.
- **Current evidence:** Reuse and verify; current deployed acceptance not established. This is not current production acceptance.
- **Priority:** P1 within this scope; source-control revalidation is not permission to mutate production.
- **Traceability:** INV-035/036; retained meeting IDs: none; historical tickets: INV-035, INV-036.
- **Execution status:** NEEDS_BASELINE until the actual developer supplies current evidence. Owner/reviewer: Unassigned.

## Primary route ownership

| Coverage ID | Route | Source/design boundary |
| --- | --- | --- |
| S048 | /purchase-orders | src/app/(dashboard)/purchase-orders/page.tsx |
| S052 | /reorder | src/app/(dashboard)/reorder/page.tsx |
| S146 | /vendors | src/app/(dashboard)/vendors/page.tsx |
| S046 | /purchase-orders/[id] | src/app/(dashboard)/purchase-orders/[id]/page.tsx |
| S047 | /purchase-orders/new | src/app/(dashboard)/purchase-orders/new/page.tsx |
| S144 | /vendors/[id] | src/app/(dashboard)/vendors/[id]/page.tsx |
| S145 | /vendors/new | src/app/(dashboard)/vendors/new/page.tsx |
| S161 | /desktop/vendors | src/app/desktop/vendors/page.tsx |
| S160 | /desktop/vendors/[id] | src/app/desktop/vendors/[id]/page.tsx |

Every applicable tab, modal, drawer, form, public/print variant, denied, loading, empty, error, saved and conflict state of these routes is included. A route is not the same as a unique screen. See the complete ownership ledger for aliases/desktop placeholders and ambiguity notes.

## Completion gate

PO lifecycle, vendor data, replenishment and email flow are accepted with duplicate/vendor/total controls on the matched branch.

All tasks receive a confirmed current disposition. Apply the master common screen contract; preserve fields/outcomes; record phone/web and relevant denied/retry/concurrency checks. For actual application changes follow ASK → PLAN → BUILD → VERIFY, including a concrete affected-file plan and required npm run build. Build success alone does not establish workflow acceptance.

## Anti Gravity handoff

Implement only this accepted phase scope on the actual matched branch. First identify what already works and the residual gap; link existing PRs. Propose phone/web screens and every nested state using the shared design. Explain each logic difference and wait for explicit approval before implementing that difference. Preserve existing data, source IDs, permissions and unrelated workflows. Make bounded PRs; never commit/push directly to main. Return the exact active task, current blocker, changed files, validation output, preview/deployed build, acceptance evidence and remaining work. Do not self-certify the phase from screenshots alone.

## Progress update

```text
Phase: P06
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
