# Phase 07 — Inbound and physical receipt

[Master PRD](../Bicycle-Ops-Phased-Development-PRD.md) · P07 of 20 · Planning status: NEEDS_BASELINE

Make supplier receipt count-first, reviewable, fast and accurate without silently treating bill quantities as physical stock.

## Inputs and dependency gate

Dependencies: P01, P02, P03, P05, P06.

**Decisions/input risks:** Damage/extra disposition, final shortage closure, partial approval/versioning, supported file types and retention; operational count-first direction is already settled.

Dependencies may be satisfied by a signed contract/design/source baseline for independent presentation work; a stock/finance/auth mutation requires its real implementation and approval dependencies. Do not use the numbering as an excuse to postpone a reproduced critical integrity defect.

## Work items

### P07-T01 — Fetch/upload supplier invoices with review

- **Outcome:** Use Fetch Zoho or Upload vendor invoice with AI extraction review, supplier/entity/PO links, exact line/quantity/total checks and retained PDF. Move upload into inbound while preserving existing attachments.
- **Acceptance:** Fetch and upload of the same source cannot create two bills/shipments. AI fields are verified before posting; unknown response and failed extraction are recoverable.
- **Change type:** FUNCTIONAL. Separate explicit owner approval is required before implementing any changed business, data, permission, authentication or integration logic.
- **Current evidence:** Existing import/upload paths; dedup/PO linkage and migration acceptance pending. This is not current production acceptance.
- **Priority:** P0 within this scope; source-control revalidation is not permission to mutate production.
- **Traceability:** IN01; PO04; INV-037/038; retained meeting IDs: PO04, IN01; historical tickets: INV-037.
- **Execution status:** NEEDS_BASELINE until the actual developer supplies current evidence. Owner/reviewer: Unassigned.

### P07-T02 — Persistent Ignore and authorized Restore

- **Outcome:** Ignore test/unwanted source invoices durably by organization/source identity. Keep an Ignored list and authorized Restore, separate from Send back, Reject and physical supplier return.
- **Acceptance:** Ignored invoice stays out of future fetch/import until Restore. Restore returns it to review, never auto-imports, deletes a Zoho bill or reverses existing stock.
- **Change type:** FUNCTIONAL. Separate explicit owner approval is required before implementing any changed business, data, permission, authentication or integration logic.
- **Current evidence:** Durable exclusion not found in inspected source; design confirmed. This is not current production acceptance.
- **Priority:** P1 within this scope; source-control revalidation is not permission to mutate production.
- **Traceability:** IN05; explicit Ignore answer; retained meeting IDs: IN05; historical tickets: none.
- **Execution status:** NEEDS_BASELINE until the actual developer supplies current evidence. Owner/reviewer: Unassigned.

### P07-T03 — Selected-store queue starts Not approved

- **Outcome:** Default to Not approved; remove All from the main inbound view. Within planned receipt approval show Needs counting and Waiting for supervisor; keep shortage/partial/completed/history meaningful. Identify supplier, product names and total physical units.
- **Acceptance:** Selected-store list/count/search use authoritative store attribution. Bill line count is labelled as lines, not units. Returned-for-correction is not an ignored test or physical return.
- **Change type:** MIXED. Separate explicit owner approval is required before implementing any changed business, data, permission, authentication or integration logic.
- **Current evidence:** Current source status/query and store contract differs from target. This is not current production acceptance.
- **Priority:** P1 within this scope; source-control revalidation is not permission to mutate production.
- **Traceability:** IN03; confirmed store/list/default choices; retained meeting IDs: none; historical tickets: none.
- **Execution status:** NEEDS_BASELINE until the actual developer supplies current evidence. Owner/reviewer: Unassigned.

### P07-T04 — Count first, supervisor approves actual receipt

- **Outcome:** Count per exact model/line with expected and actual distinct; submit a reviewable count snapshot with zero stock effect. Supervisor approves actual eligible quantities; apply once.
- **Acceptance:** Bill 10/count 8: submission adds0, approval adds8 once, shortage 2 stays visible. Repeated approval cannot duplicate units. Supplier payable does not automatically shrink to8.
- **Change type:** FUNCTIONAL. Separate explicit owner approval is required before implementing any changed business, data, permission, authentication or integration logic.
- **Current evidence:** Current inspected source approves before receiving and accepts full billed lines only. This is not current production acceptance.
- **Priority:** P0 within this scope; source-control revalidation is not permission to mutate production.
- **Traceability:** IN03; count-first/shortage answers; retained meeting IDs: IN03; historical tickets: none.
- **Execution status:** NEEDS_BASELINE until the actual developer supplies current evidence. Owner/reviewer: Unassigned.

### P07-T05 — Receive all checked items and shared unmatched bin

- **Outcome:** Provide one batch action for physically checked outstanding lines. Preserve each Home Bin Rule destination; shared chosen bin affects unmatched eligible lines only. Use one explicit batch physical-check attestation with per-model quantity exceptions, including zero; do not require redundant per-model confirmation clicks when the complete batch has been checked.
- **Acceptance:** No automatic expected-equals-counted claim without physical confirmation. Rule-locked bins do not change. Batch shows eligible/ineligible lines and atomic or partial-failure policy before implementation.
- **Change type:** FUNCTIONAL. Separate explicit owner approval is required before implementing any changed business, data, permission, authentication or integration logic.
- **Current evidence:** No batch endpoint found in inspected source; design confirmed. This is not current production acceptance.
- **Priority:** P1 within this scope; source-control revalidation is not permission to mutate production.
- **Traceability:** IN04; shared-bin answer; retained meeting IDs: IN04; historical tickets: none.
- **Execution status:** NEEDS_BASELINE until the actual developer supplies current evidence. Owner/reviewer: Unassigned.

### P07-T06 — Arrival photo and count exceptions

- **Outcome:** Take photo opens camera directly where supported; Upload photo fallback, preview/retake/save. Record shortages, damaged/extra goods and issue evidence without forcing false full receipt.
- **Acceptance:** Extra actual counts are flagged for supervisor and do not post automatically. Evidence links to receipt/actor/time. Mandatory-photo rules and treatment of older records require explicit logic review.
- **Change type:** MIXED. Separate explicit owner approval is required before implementing any changed business, data, permission, authentication or integration logic.
- **Current evidence:** Reuse and verify; current deployed acceptance not established. This is not current production acceptance.
- **Priority:** P1 within this scope; source-control revalidation is not permission to mutate production.
- **Traceability:** IN02/IN03; UX03; extras answer; retained meeting IDs: IN02; historical tickets: none.
- **Execution status:** NEEDS_BASELINE until the actual developer supplies current evidence. Owner/reviewer: Unassigned.

### P07-T07 — Versioned approval and repeat-safe stock posting

- **Outcome:** Protect submitted counts/bin selection from silent mutation; show changed rules, stale version, failed upload, lost connection and unknown submission. Preserve existing once-only protections during migration.
- **Acceptance:** A changed count requires a new reviewed version or a blocked stale approval. Concurrent approvals/imports do not double post; recoverable draft is not labelled Submitted.
- **Change type:** FUNCTIONAL. Separate explicit owner approval is required before implementing any changed business, data, permission, authentication or integration logic.
- **Current evidence:** Reuse and verify; current deployed acceptance not established. This is not current production acceptance.
- **Priority:** P0 within this scope; source-control revalidation is not permission to mutate production.
- **Traceability:** IN03/IN04; Inbound acceptance criteria; retained meeting IDs: none; historical tickets: none.
- **Execution status:** NEEDS_BASELINE until the actual developer supplies current evidence. Owner/reviewer: Unassigned.

### P07-T08 — Invoice and tracking evidence in the right context

- **Outcome:** Keep supplier invoice number/PDF and vendor tracking with PO/inbound references. Show the same tracking from both contexts without re-entry.
- **Acceptance:** Historical attachments remain retrievable; expected shipment does not mean received. Carrier fields and mandatory requirements use agreed operational data.
- **Change type:** MIXED. Separate explicit owner approval is required before implementing any changed business, data, permission, authentication or integration logic.
- **Current evidence:** Reuse and verify; current deployed acceptance not established. This is not current production acceptance.
- **Priority:** P1 within this scope; source-control revalidation is not permission to mutate production.
- **Traceability:** PO03/PO04; INV-037/038; retained meeting IDs: none; historical tickets: INV-038.
- **Execution status:** NEEDS_BASELINE until the actual developer supplies current evidence. Owner/reviewer: Unassigned.

## Primary route ownership

| Coverage ID | Route | Source/design boundary |
| --- | --- | --- |
| S032 | /inbound | src/app/(dashboard)/inbound/page.tsx |
| S031 | /inbound/[id] | src/app/(dashboard)/inbound/[id]/page.tsx |
| S153 | /desktop/inbound | src/app/desktop/inbound/page.tsx |
| S152 | /desktop/inbound/[id] | src/app/desktop/inbound/[id]/page.tsx |

Every applicable tab, modal, drawer, form, public/print variant, denied, loading, empty, error, saved and conflict state of these routes is included. A route is not the same as a unique screen. See the complete ownership ledger for aliases/desktop placeholders and ambiguity notes.

## Completion gate

All import/list/count/batch/review/exception/Home Bin Rule interactions pass the agreed receipt examples and preserve existing evidence.

All tasks receive a confirmed current disposition. Apply the master common screen contract; preserve fields/outcomes; record phone/web and relevant denied/retry/concurrency checks. For actual application changes follow ASK → PLAN → BUILD → VERIFY, including a concrete affected-file plan and required npm run build. Build success alone does not establish workflow acceptance.

## Anti Gravity handoff

Implement only this accepted phase scope on the actual matched branch. First identify what already works and the residual gap; link existing PRs. Propose phone/web screens and every nested state using the shared design. Explain each logic difference and wait for explicit approval before implementing that difference. Preserve existing data, source IDs, permissions and unrelated workflows. Make bounded PRs; never commit/push directly to main. Return the exact active task, current blocker, changed files, validation output, preview/deployed build, acceptance evidence and remaining work. Do not self-certify the phase from screenshots alone.

## Progress update

```text
Phase: P07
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
