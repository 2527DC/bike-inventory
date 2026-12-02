# Phase 08 — Stock transfers and movement documents

[Master PRD](../Bicycle-Ops-Phased-Development-PRD.md) · P08 of 20 · Planning status: NEEDS_BASELINE

Make a transfer feel like sending goods from a clear place to a clear place, with verified sender/receiver handoffs.

## Inputs and dependency gate

Dependencies: P01, P02, P03, P05.

**Decisions/input risks:** Transfer creation/approval policy from actual roles; document applicability; partial/damage/extra closure; in-transit ownership and reservations.

Dependencies may be satisfied by a signed contract/design/source baseline for independent presentation work; a stock/finance/auth mutation requires its real implementation and approval dependencies. Do not use the numbering as an excuse to postpone a reproduced critical integrity defect.

## Work items

### P08-T01 — Photo From → To flow

- **Outcome:** Use four named site cards and a visible arrow; show route inside creation, dispatch and receipt. Select from source stock rather than typing an unknown SKU.
- **Acceptance:** All permitted warehouse/store combinations work. Destination selection is blue, not false success green; receipt always shows where goods came from.
- **Change type:** MIXED. Separate explicit owner approval is required before implementing any changed business, data, permission, authentication or integration logic.
- **Current evidence:** Reuse and verify; current deployed acceptance not established. This is not current production acceptance.
- **Priority:** P1 within this scope; source-control revalidation is not permission to mutate production.
- **Traceability:** TR01; UX01; meeting transfer screenshots; retained meeting IDs: TR01; historical tickets: none.
- **Execution status:** NEEDS_BASELINE until the actual developer supplies current evidence. Owner/reviewer: Unassigned.

### P08-T02 — Transfer eligible quantities and exact units

- **Outcome:** Support multiple products; show source/bin/condition/available quantity and reserve under approved policy. Scan/identify exact tracked units.
- **Acceptance:** If2 eligible,3 is rejected including simultaneous transfers. Same unit cannot be reserved/dispatched twice. Source/transit/destination sum reconciles.
- **Change type:** FUNCTIONAL. Separate explicit owner approval is required before implementing any changed business, data, permission, authentication or integration logic.
- **Current evidence:** Transfers exist; source reservation/concurrency control gaps need current reproduction. This is not current production acceptance.
- **Priority:** P0 within this scope; source-control revalidation is not permission to mutate production.
- **Traceability:** TR02; INV-028; retained meeting IDs: TR02; historical tickets: INV-028.
- **Execution status:** NEEDS_BASELINE until the actual developer supplies current evidence. Owner/reviewer: Unassigned.

### P08-T03 — Create missing bin without losing transfer draft

- **Outcome:** Explain why no active bin is available, offer permitted create-bin/setup path and return to the preserved draft.
- **Acceptance:** Source/destination/product selections survive setup. No active bin is not disguised as no stock; unauthorized staff get a help path.
- **Change type:** MIXED. Separate explicit owner approval is required before implementing any changed business, data, permission, authentication or integration logic.
- **Current evidence:** Reuse and verify; current deployed acceptance not established. This is not current production acceptance.
- **Priority:** P1 within this scope; source-control revalidation is not permission to mutate production.
- **Traceability:** TR03; meeting missing-bin example; retained meeting IDs: TR03; historical tickets: none.
- **Execution status:** NEEDS_BASELINE until the actual developer supplies current evidence. Owner/reviewer: Unassigned.

### P08-T04 — Correct movement document, download and print

- **Outcome:** Generate/retrieve the approved movement document from the transfer with retained Zoho/document identity. Support Download/Print for vehicle handoff; show readiness and unknown fields.
- **Acceptance:** Do not treat a challan as correct for every movement. Accountant-approved entity/document rules decide invoice/challan/e-way requirements. Missing applicable document blocks dispatch under approved policy; retries do not duplicate documents.
- **Change type:** FUNCTIONAL. Separate explicit owner approval is required before implementing any changed business, data, permission, authentication or integration logic.
- **Current evidence:** Manual attachment path exists; automatic correct-document contract requested. This is not current production acceptance.
- **Priority:** P0 within this scope; source-control revalidation is not permission to mutate production.
- **Traceability:** TR04/TR05; INV-071; retained meeting IDs: TR04, TR05; historical tickets: INV-071.
- **Execution status:** NEEDS_BASELINE until the actual developer supplies current evidence. Owner/reviewer: Unassigned.

### P08-T05 — Dispatch with scans and vehicle photo

- **Outcome:** Sender checks items/unit codes, captures the vehicle photo and dispatches when required evidence/documents are ready. Reduce typing where photo is useful.
- **Acceptance:** Photo does not replace legally/operationally required structured fields. Dispatch timestamp/actor/unit identities persist; retry has one stock effect.
- **Change type:** FUNCTIONAL. Separate explicit owner approval is required before implementing any changed business, data, permission, authentication or integration logic.
- **Current evidence:** Reuse and verify; current deployed acceptance not established. This is not current production acceptance.
- **Priority:** P1 within this scope; source-control revalidation is not permission to mutate production.
- **Traceability:** TR06; UX03; dispatch-scan answer; retained meeting IDs: TR06; historical tickets: none.
- **Execution status:** NEEDS_BASELINE until the actual developer supplies current evidence. Owner/reviewer: Unassigned.

### P08-T06 — Receive with route, scans, photo and differences

- **Outcome:** Receiver sees sent versus actual quantities/unit codes and captures the arriving vehicle. Exact receipt is staff-confirmed without another supervisor approval; discrepancies go to supervisor.
- **Acceptance:** Wrong/short/damaged units remain open; partial receipt does not label the full transfer complete. Receipt retry adds nothing twice. No silent replacement of sent serials.
- **Change type:** FUNCTIONAL. Separate explicit owner approval is required before implementing any changed business, data, permission, authentication or integration logic.
- **Current evidence:** Reuse and verify; current deployed acceptance not established. This is not current production acceptance.
- **Priority:** P0 within this scope; source-control revalidation is not permission to mutate production.
- **Traceability:** TR08; exact-receipt and scan answers; retained meeting IDs: TR08; historical tickets: none.
- **Execution status:** NEEDS_BASELINE until the actual developer supplies current evidence. Owner/reviewer: Unassigned.

### P08-T07 — Movement trail, notification and manual sharing

- **Outcome:** Show sender/source → in transit → receiver/destination with evidence and responsibility. Notify destination; offer a concise copy/share summary or screenshot action.
- **Acceptance:** All-location stock stays consistent; route/evidence are accessible from product history. Share preparation is not automatic external sending or proof of delivery.
- **Change type:** MIXED. Separate explicit owner approval is required before implementing any changed business, data, permission, authentication or integration logic.
- **Current evidence:** Reuse and verify; current deployed acceptance not established. This is not current production acceptance.
- **Priority:** P1 within this scope; source-control revalidation is not permission to mutate production.
- **Traceability:** TR07/TR09; INV-044/028; retained meeting IDs: TR07, TR09; historical tickets: none.
- **Execution status:** NEEDS_BASELINE until the actual developer supplies current evidence. Owner/reviewer: Unassigned.

## Primary route ownership

| Coverage ID | Route | Source/design boundary |
| --- | --- | --- |
| S139 | /transfers | src/app/(dashboard)/transfers/page.tsx |
| S137 | /transfers/[id] | src/app/(dashboard)/transfers/[id]/page.tsx |
| S138 | /transfers/new | src/app/(dashboard)/transfers/new/page.tsx |

Every applicable tab, modal, drawer, form, public/print variant, denied, loading, empty, error, saved and conflict state of these routes is included. A route is not the same as a unique screen. See the complete ownership ledger for aliases/desktop placeholders and ambiguity notes.

## Completion gate

Multi-item transfer, document, scan/photo, dispatch, exact/partial receipt and stock totals pass end-to-end without double counting.

All tasks receive a confirmed current disposition. Apply the master common screen contract; preserve fields/outcomes; record phone/web and relevant denied/retry/concurrency checks. For actual application changes follow ASK → PLAN → BUILD → VERIFY, including a concrete affected-file plan and required npm run build. Build success alone does not establish workflow acceptance.

## Anti Gravity handoff

Implement only this accepted phase scope on the actual matched branch. First identify what already works and the residual gap; link existing PRs. Propose phone/web screens and every nested state using the shared design. Explain each logic difference and wait for explicit approval before implementing that difference. Preserve existing data, source IDs, permissions and unrelated workflows. Make bounded PRs; never commit/push directly to main. Return the exact active task, current blocker, changed files, validation output, preview/deployed build, acceptance evidence and remaining work. Do not self-certify the phase from screenshots alone.

## Progress update

```text
Phase: P08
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
