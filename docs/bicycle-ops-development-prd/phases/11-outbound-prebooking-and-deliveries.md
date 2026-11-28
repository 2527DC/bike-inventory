# Phase 11 — Outbound, prebooking and deliveries

[Master PRD](../Bicycle-Ops-Phased-Development-PRD.md) · P11 of 20 · Planning status: NEEDS_BASELINE

Fulfil the actual invoice from the correct stock source with simple route-specific steps, clear readiness and honest exceptions.

## Inputs and dependency gate

Dependencies: P01, P02, P03, P05, P08.

**Decisions/input risks:** 20 versus30-minute sync; final route-state mapping/counters; prebook/payment scope; contact destination; direct warehouse fulfilment; packing gate; delivery capacities.

Dependencies may be satisfied by a signed contract/design/source baseline for independent presentation work; a stock/finance/auth mutation requires its real implementation and approval dependencies. Do not use the numbering as an excuse to postpone a reproduced critical integrity defect.

## Work items

### P11-T01 — Repeat-safe sales-invoice sync and age

- **Outcome:** Automate approved Zoho sales-invoice imports on a chosen cadence; retain immutable IDs, versions and source timestamps. Show invoice age and sync health with manual recovery.
- **Acceptance:** Refetch/amend/cancel does not duplicate outward effects. Fulfilled lines preserve history; consequential amendments create reviewed reconciliation. Choose cadence before scheduling.
- **Change type:** FUNCTIONAL. Separate explicit owner approval is required before implementing any changed business, data, permission, authentication or integration logic.
- **Current evidence:** Reuse and verify; current deployed acceptance not established. This is not current production acceptance.
- **Priority:** P0 within this scope; source-control revalidation is not permission to mutate production.
- **Traceability:** OB01; continuation meeting; retained meeting IDs: OB01; historical tickets: none.
- **Execution status:** NEEDS_BASELINE until the actual developer supplies current evidence. Owner/reviewer: Unassigned.

### P11-T02 — Walkout/Bangalore/Outstation queues and clear states

- **Outcome:** Separate fulfilment modes. Use the later meeting main-stage vocabulary Pending, Scheduled, Out, Delivered, Shipped and In transit where relevant by route. Remove Flagged/Packed from the main funnel while retaining exception records, packing checks, Batched checkpoints and history. Reconcile summary cards with lists.
- **Acceptance:** Each counter opens the same filtered population. Out means left but not delivered. Confirm route-specific Out/Shipped/In transit mapping and one-time outward event; do not delete operational states just because a main chip is removed.
- **Change type:** MIXED. Separate explicit owner approval is required before implementing any changed business, data, permission, authentication or integration logic.
- **Current evidence:** Reuse and verify; current deployed acceptance not established. This is not current production acceptance.
- **Priority:** P1 within this scope; source-control revalidation is not permission to mutate production.
- **Traceability:** OB02/OB03; INV-050/053; retained meeting IDs: OB02, OB03; historical tickets: INV-053.
- **Execution status:** NEEDS_BASELINE until the actual developer supplies current evidence. Owner/reviewer: Unassigned.

### P11-T03 — Prebook from unavailable customer demand

- **Outcome:** Convert only intended unavailable line(s) with customer/requested date/payment context; link to one outstanding replenishment requirement and later fulfilment.
- **Acceptance:** Retry makes one prebook/demand. Unrelated invoice lines remain unchanged; fulfilled/cancelled demand closes appropriately and does not reorder forever.
- **Change type:** FUNCTIONAL. Separate explicit owner approval is required before implementing any changed business, data, permission, authentication or integration logic.
- **Current evidence:** Reuse and verify; current deployed acceptance not established. This is not current production acceptance.
- **Priority:** P1 within this scope; source-control revalidation is not permission to mutate production.
- **Traceability:** OB04/OB05; INV-046; retained meeting IDs: OB04; historical tickets: INV-046.
- **Execution status:** NEEDS_BASELINE until the actual developer supplies current evidence. Owner/reviewer: Unassigned.

### P11-T04 — Customer details, approved contact destination and self-fill

- **Outcome:** Provide Generate link, Copy link and manual WhatsApp action plus an equivalent staff-assisted form. Capture Bangalore/Outstation choice, full address, area/PIN, map link, alternate contact, instructions and relevant slot. Save contacts only to the approved authorized device/account.
- **Acceptance:** Correct customer gets the same working link; invalid/expired links expose no unrelated records. Staff-assisted/self-fill update the same delivery without re-entry. Contact failure is not silently successful or an invented handover blocker.
- **Change type:** MIXED. Separate explicit owner approval is required before implementing any changed business, data, permission, authentication or integration logic.
- **Current evidence:** Reuse and verify; current deployed acceptance not established. This is not current production acceptance.
- **Priority:** P1 within this scope; source-control revalidation is not permission to mutate production.
- **Traceability:** OB06/OB09; INV-047/048; retained meeting IDs: OB06, OB09; historical tickets: INV-047, INV-048.
- **Execution status:** NEEDS_BASELINE until the actual developer supplies current evidence. Owner/reviewer: Unassigned.

### P11-T05 — Capacity and stock readiness are distinct

- **Outcome:** Keep details complete, scheduled slot, stock reserved, assembly ready and packed separate. Enforce configured capacity/cutoff on server including simultaneous requests.
- **Acceptance:** A full slot cannot be overbooked. Completing a form does not fabricate stock readiness or reservation. Relevant missing prerequisite is visible.
- **Change type:** FUNCTIONAL. Separate explicit owner approval is required before implementing any changed business, data, permission, authentication or integration logic.
- **Current evidence:** Reuse and verify; current deployed acceptance not established. This is not current production acceptance.
- **Priority:** P0 within this scope; source-control revalidation is not permission to mutate production.
- **Traceability:** OB10; INV-049; retained meeting IDs: OB10; historical tickets: INV-049.
- **Execution status:** NEEDS_BASELINE until the actual developer supplies current evidence. Owner/reviewer: Unassigned.

### P11-T06 — Simple checked walkout and outward once

- **Outcome:** For a known paid/authorized stocked walkout, verify exact invoice items/accessories, supplying location/unit and handover checklist including salesperson confirmation, then record one outward event without a delivery schedule. Preserve applicable existing checks; no additional dispatch approval is inferred. Reuse once-only outward rules in other modes.
- **Acceptance:** Supplying location/unit reduces exactly once under retry/concurrency. Paid/authorized does not mean bank card settlement already received. No missing SKU is silently skipped.
- **Change type:** MIXED. Separate explicit owner approval is required before implementing any changed business, data, permission, authentication or integration logic.
- **Current evidence:** Reuse and verify; current deployed acceptance not established. This is not current production acceptance.
- **Priority:** P0 within this scope; source-control revalidation is not permission to mutate production.
- **Traceability:** OB07; INV-045/089; retained meeting IDs: OB07; historical tickets: INV-045.
- **Execution status:** NEEDS_BASELINE until the actual developer supplies current evidence. Owner/reviewer: Unassigned.

### P11-T07 — Finish employee task while stock reconciliation stays open

- **Outcome:** When physical handover happened but system stock mismatches, offer Request supervisor help; retain source evidence and linked reconciliation owner/case.
- **Acceptance:** Employee task can finish, but stock reconciliation remains open and visible. No invented stock, false delivered/stock-resolved state or silent write-off.
- **Change type:** FUNCTIONAL. Separate explicit owner approval is required before implementing any changed business, data, permission, authentication or integration logic.
- **Current evidence:** Reuse and verify; current deployed acceptance not established. This is not current production acceptance.
- **Priority:** P0 within this scope; source-control revalidation is not permission to mutate production.
- **Traceability:** OB08; explicit owner clarification; retained meeting IDs: OB08; historical tickets: none.
- **Execution status:** NEEDS_BASELINE until the actual developer supplies current evidence. Owner/reviewer: Unassigned.

### P11-T08 — Find warehouse stock and request linked transfer

- **Outcome:** Show exact available source/bin/condition; reserve or request a transfer from delivery context with responsible notification. Confirm whether direct warehouse-to-customer fulfilment is allowed.
- **Acceptance:** Retry creates one reservation/transfer; final outward deducts the actual supplying stock once. Warehouse and store are not both deducted for the same unit.
- **Change type:** FUNCTIONAL. Separate explicit owner approval is required before implementing any changed business, data, permission, authentication or integration logic.
- **Current evidence:** Reuse and verify; current deployed acceptance not established. This is not current production acceptance.
- **Priority:** P0 within this scope; source-control revalidation is not permission to mutate production.
- **Traceability:** OB11; INV-044/093; retained meeting IDs: OB11; historical tickets: INV-044.
- **Execution status:** NEEDS_BASELINE until the actual developer supplies current evidence. Owner/reviewer: Unassigned.

### P11-T09 — Batch dispatch, route planning and carrier details

- **Outcome:** Reuse Bangalore batch workflow, Maps stops, driver/Porter information and outstation courier/LR tracking with clear current action. Distinguish multi-stop link from route optimization.
- **Acceptance:** Scheduled eligible deliveries appear in correct batch; missing address handled; saved driver/courier details belong to intended dispatch. No claimed optimized route without an implemented optimizer.
- **Change type:** MIXED. Separate explicit owner approval is required before implementing any changed business, data, permission, authentication or integration logic.
- **Current evidence:** Reuse and verify; current deployed acceptance not established. This is not current production acceptance.
- **Priority:** P1 within this scope; source-control revalidation is not permission to mutate production.
- **Traceability:** INV-050/051/052/053/055; retained meeting IDs: none; historical tickets: INV-050, INV-051, INV-052.
- **Execution status:** NEEDS_BASELINE until the actual developer supplies current evidence. Owner/reviewer: Unassigned.

### P11-T10 — Packing covers the full invoice

- **Outcome:** Show every invoice item, quantity and packing confirmation, including cycle, e-cycle charger, accessories and approved nontracked classes.
- **Acceptance:** Check states persist by exact invoice line. Owner decides whether incomplete packing blocks dispatch or warns; no invisible untracked item is omitted.
- **Change type:** MIXED. Separate explicit owner approval is required before implementing any changed business, data, permission, authentication or integration logic.
- **Current evidence:** Reuse and verify; current deployed acceptance not established. This is not current production acceptance.
- **Priority:** P1 within this scope; source-control revalidation is not permission to mutate production.
- **Traceability:** INV-056/089; retained meeting IDs: none; historical tickets: INV-056.
- **Execution status:** NEEDS_BASELINE until the actual developer supplies current evidence. Owner/reviewer: Unassigned.

### P11-T11 — Honest customer WhatsApp and tracking actions

- **Outcome:** Prepare correct on-the-way/dispatched/tracking updates from saved delivery data. Keep copy/open-compose/confirmed-send states distinct.
- **Acceptance:** Wrong customer or stale tracking cannot be silently used. An opened WhatsApp window is not proof of message delivery; no automatic external send is enabled by this PRD.
- **Change type:** MIXED. Separate explicit owner approval is required before implementing any changed business, data, permission, authentication or integration logic.
- **Current evidence:** Reuse and verify; current deployed acceptance not established. This is not current production acceptance.
- **Priority:** P1 within this scope; source-control revalidation is not permission to mutate production.
- **Traceability:** OB12; INV-048/052/055; retained meeting IDs: OB12; historical tickets: INV-055.
- **Execution status:** NEEDS_BASELINE until the actual developer supplies current evidence. Owner/reviewer: Unassigned.

## Primary route ownership

| Coverage ID | Route | Source/design boundary |
| --- | --- | --- |
| S026 | /deliveries | src/app/(dashboard)/deliveries/page.tsx |
| S043 | /prebookings | src/app/(dashboard)/prebookings/page.tsx |
| S019 | /deliveries/[id] | src/app/(dashboard)/deliveries/[id]/page.tsx |
| S022 | /deliveries/blr | src/app/(dashboard)/deliveries/blr/page.tsx |
| S023 | /deliveries/dispatch | src/app/(dashboard)/deliveries/dispatch/page.tsx |
| S025 | /deliveries/outstation | src/app/(dashboard)/deliveries/outstation/page.tsx |
| S027 | /deliveries/prebook | src/app/(dashboard)/deliveries/prebook/page.tsx |
| S028 | /deliveries/walkout | src/app/(dashboard)/deliveries/walkout/page.tsx |
| S020 | /deliveries/[id]/walkout | src/app/(dashboard)/deliveries/[id]/walkout/page.tsx |
| S021 | /deliveries/blr/[id] | src/app/(dashboard)/deliveries/blr/[id]/page.tsx |
| S024 | /deliveries/outstation/[id] | src/app/(dashboard)/deliveries/outstation/[id]/page.tsx |
| S151 | /desktop/deliveries | src/app/desktop/deliveries/page.tsx |
| S150 | /desktop/deliveries/[id] | src/app/desktop/deliveries/[id]/page.tsx |
| S162 | /fill/[token] | src/app/fill/[token]/page.tsx |

Every applicable tab, modal, drawer, form, public/print variant, denied, loading, empty, error, saved and conflict state of these routes is included. A route is not the same as a unique screen. See the complete ownership ledger for aliases/desktop placeholders and ambiguity notes.

## Completion gate

Sales import, prebook, walkout, Bangalore, outstation, self-fill, warehouse shortage and delivery exceptions pass the stock-once and customer-handoff scenarios.

All tasks receive a confirmed current disposition. Apply the master common screen contract; preserve fields/outcomes; record phone/web and relevant denied/retry/concurrency checks. For actual application changes follow ASK → PLAN → BUILD → VERIFY, including a concrete affected-file plan and required npm run build. Build success alone does not establish workflow acceptance.

## Anti Gravity handoff

Implement only this accepted phase scope on the actual matched branch. First identify what already works and the residual gap; link existing PRs. Propose phone/web screens and every nested state using the shared design. Explain each logic difference and wait for explicit approval before implementing that difference. Preserve existing data, source IDs, permissions and unrelated workflows. Make bounded PRs; never commit/push directly to main. Return the exact active task, current blocker, changed files, validation output, preview/deployed build, acceptance evidence and remaining work. Do not self-certify the phase from screenshots alone.

## Progress update

```text
Phase: P11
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
