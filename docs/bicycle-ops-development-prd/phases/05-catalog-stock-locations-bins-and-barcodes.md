# Phase 05 — Catalog, stock, locations, bins and barcodes

[Master PRD](../Bicycle-Ops-Phased-Development-PRD.md) · P05 of 20 · Planning status: NEEDS_BASELINE

Make physical stock easy to find and understand while retaining exact product/unit/location identities.

## Inputs and dependency gate

Dependencies: P01, P02, P03.

**Decisions/input risks:** Canonical four-site names/photos; tracked item classes; bin directions; barcode/serial convention; approved price/cost/tax fields.

Dependencies may be satisfied by a signed contract/design/source baseline for independent presentation work; a stock/finance/auth mutation requires its real implementation and approval dependencies. Do not use the numbering as an excuse to postpone a reproduced critical integrity defect.

## Work items

### P05-T01 — Four recognizable location cards

- **Outcome:** Start stock browsing with BCH Store, BCC Store, BCH Warehouse and BCC Warehouse using labelled photos or clear fallbacks. Permit direct global product search without forcing unnecessary navigation.
- **Acceptance:** Selected IDs scope products/bins correctly. Warehouse-to-warehouse and store-to-store remain possible; same source and destination cannot form a transfer.
- **Change type:** MIXED. Separate explicit owner approval is required before implementing any changed business, data, permission, authentication or integration logic.
- **Current evidence:** Reuse and verify; current deployed acceptance not established. This is not current production acceptance.
- **Priority:** P1 within this scope; source-control revalidation is not permission to mutate production.
- **Traceability:** UX01; ST01; INV-026; retained meeting IDs: UX01, ST01; historical tickets: INV-026.
- **Execution status:** NEEDS_BASELINE until the actual developer supplies current evidence. Owner/reviewer: Unassigned.

### P05-T02 — Stock browsing and product detail

- **Outcome:** After location show brand/category paths; search name, SKU, approved aliases and unit code. Product detail explains stock by site/bin/condition, availability and recent linked movements. Add optional product thumbnails gradually with exact name/SKU/variant fallbacks; missing photography must not block rollout.
- **Acceptance:** Available, reserved, in-transit, damaged/held, assembled/unassembled and total are distinguishable without double counting. Price/cost visibility follows permissions.
- **Change type:** MIXED. Separate explicit owner approval is required before implementing any changed business, data, permission, authentication or integration logic.
- **Current evidence:** Reuse and verify; current deployed acceptance not established. This is not current production acceptance.
- **Priority:** P1 within this scope; source-control revalidation is not permission to mutate production.
- **Traceability:** ST01–ST03; INV-027/091; retained meeting IDs: ST02, ST03; historical tickets: none.
- **Execution status:** NEEDS_BASELINE until the actual developer supplies current evidence. Owner/reviewer: Unassigned.

### P05-T03 — Product/category/brand lifecycle and lead time

- **Outcome:** Refresh catalog editors and categories; keep active/inactive brands separate and show brand details/lead time together. Retain historical references when deactivating. Preserve approved HSN/tax metadata.
- **Acceptance:** Existing products remain linked to inactive brands. Lead time persists and is used consistently; invalid category mappings and unsupported tax changes are not silently introduced.
- **Change type:** MIXED. Separate explicit owner approval is required before implementing any changed business, data, permission, authentication or integration logic.
- **Current evidence:** Reuse and verify; current deployed acceptance not established. This is not current production acceptance.
- **Priority:** P1 within this scope; source-control revalidation is not permission to mutate production.
- **Traceability:** INV-024/025/085; category/catalog routes; retained meeting IDs: none; historical tickets: INV-024, INV-025, INV-085.
- **Execution status:** NEEDS_BASELINE until the actual developer supplies current evidence. Owner/reviewer: Unassigned.

### P05-T04 — Bins, directions and mixed contents

- **Outcome:** Show location photo, bin code, floor/rack/line/side/landmark, quantities and mixed products distinctly. Provide create/edit/inspect/move and useful quantity sorting.
- **Acceptance:** Two brands/models/sizes/colors in one bin retain exact identities and quantities after a move/reload. Reported largest-first order matches known counts.
- **Change type:** MIXED. Separate explicit owner approval is required before implementing any changed business, data, permission, authentication or integration logic.
- **Current evidence:** Reuse and verify; current deployed acceptance not established. This is not current production acceptance.
- **Priority:** P1 within this scope; source-control revalidation is not permission to mutate production.
- **Traceability:** INV-029/030/031/032; retained meeting IDs: none; historical tickets: INV-029, INV-030.
- **Execution status:** NEEDS_BASELINE until the actual developer supplies current evidence. Owner/reviewer: Unassigned.

### P05-T05 — Home Bin Rules UI and matching explanation

- **Outcome:** Refresh warehouse → brand → multiple category → bin setup. Explain matched rule versus editable default suggestion, active scope and unmatched fallback. Preserve server-locked rule bins during inbound.
- **Acceptance:** Save/reopen retains selected categories. Revalidate current leaf/subtree semantics; do not broaden matching or move existing stock merely by editing a rule.
- **Change type:** MIXED. Separate explicit owner approval is required before implementing any changed business, data, permission, authentication or integration logic.
- **Current evidence:** Reuse and verify; current deployed acceptance not established. This is not current production acceptance.
- **Priority:** P1 within this scope; source-control revalidation is not permission to mutate production.
- **Traceability:** IN04; INV-034; Inbound current source contract; retained meeting IDs: none; historical tickets: INV-034.
- **Execution status:** NEEDS_BASELINE until the actual developer supplies current evidence. Owner/reviewer: Unassigned.

### P05-T06 — One stock identity and balance model

- **Outcome:** Map tracked bicycle units, legacy quantity stock, quantity-tracked spares/accessories/tubes and non-stock services. Display compatible totals and explain condition transitions.
- **Acceptance:** A known unit is counted once across all reports and movement stages. No stock is invented for services; migration/quantity-to-unit corrections need a reviewed plan.
- **Change type:** MIXED. Separate explicit owner approval is required before implementing any changed business, data, permission, authentication or integration logic.
- **Current evidence:** Reuse and verify; current deployed acceptance not established. This is not current production acceptance.
- **Priority:** P0 within this scope; source-control revalidation is not permission to mutate production.
- **Traceability:** INV-027/028/089; AU06; owner accounts unit journey; retained meeting IDs: none; historical tickets: INV-027, INV-089.
- **Execution status:** NEEDS_BASELINE until the actual developer supplies current evidence. Owner/reviewer: Unassigned.

### P05-T07 — Barcode, serial, scanner and label workflows

- **Outcome:** Refresh scanner entry, product/unit serials, barcode queue, label designer, preview and print. Keep desktop/barcode’s actual label purpose. Offer manual code fallback.
- **Acceptance:** Scan and print preserve exact product/unit identity; denied camera/scanner/print and duplicate serial errors are clear. No duplicate unit labels on retry.
- **Change type:** MIXED. Separate explicit owner approval is required before implementing any changed business, data, permission, authentication or integration logic.
- **Current evidence:** Reuse and verify; current deployed acceptance not established. This is not current production acceptance.
- **Priority:** P1 within this scope; source-control revalidation is not permission to mutate production.
- **Traceability:** Source routes for barcode/labels/serials/scanner; retained meeting IDs: none; historical tickets: none.
- **Execution status:** NEEDS_BASELINE until the actual developer supplies current evidence. Owner/reviewer: Unassigned.

### P05-T08 — Price correction and protected stock corrections

- **Outcome:** Make change history, current value, proposed value, reason and permission clear. Keep cost visibility separate from selling price and correction authority.
- **Acceptance:** No UI refresh grants cost access or overwrites historical transaction prices. Approved corrections are attributable; unapproved bulk adjustment is blocked.
- **Change type:** MIXED. Separate explicit owner approval is required before implementing any changed business, data, permission, authentication or integration logic.
- **Current evidence:** Reuse and verify; current deployed acceptance not established. This is not current production acceptance.
- **Priority:** P1 within this scope; source-control revalidation is not permission to mutate production.
- **Traceability:** Price-correction and stock correction capability census; retained meeting IDs: none; historical tickets: none.
- **Execution status:** NEEDS_BASELINE until the actual developer supplies current evidence. Owner/reviewer: Unassigned.

## Primary route ownership

| Coverage ID | Route | Source/design boundary |
| --- | --- | --- |
| S014 | /bins | src/app/(dashboard)/bins/page.tsx |
| S015 | /categories | src/app/(dashboard)/categories/page.tsx |
| S044 | /price-correction | src/app/(dashboard)/price-correction/page.tsx |
| S060 | /scanner | src/app/(dashboard)/scanner/page.tsx |
| S124 | /stock | src/app/(dashboard)/stock/page.tsx |
| S130 | /stock-management | src/app/(dashboard)/stock-management/page.tsx |
| S131 | /stores | src/app/(dashboard)/stores/page.tsx |
| S035 | /more/bins | src/app/(dashboard)/more/bins/page.tsx |
| S037 | /more/label-designer | src/app/(dashboard)/more/label-designer/page.tsx |
| S118 | /stock/[id] | src/app/(dashboard)/stock/[id]/page.tsx |
| S120 | /stock/by-bin | src/app/(dashboard)/stock/by-bin/page.tsx |
| S122 | /stock/by-store | src/app/(dashboard)/stock/by-store/page.tsx |
| S123 | /stock/condition | src/app/(dashboard)/stock/condition/page.tsx |
| S140 | /units/labels | src/app/(dashboard)/units/labels/page.tsx |
| S117 | /stock/[id]/barcode | src/app/(dashboard)/stock/[id]/barcode/page.tsx |
| S119 | /stock/[id]/serials | src/app/(dashboard)/stock/[id]/serials/page.tsx |
| S121 | /stock/by-location/[location] | src/app/(dashboard)/stock/by-location/[location]/page.tsx |
| S149 | /desktop/barcode | src/app/desktop/barcode/page.tsx |
| S158 | /desktop/stock | src/app/desktop/stock/page.tsx |
| S157 | /desktop/stock/[id] | src/app/desktop/stock/[id]/page.tsx |
| S036 | /more/brands | src/app/(dashboard)/more/brands/page.tsx |

Every applicable tab, modal, drawer, form, public/print variant, denied, loading, empty, error, saved and conflict state of these routes is included. A route is not the same as a unique screen. See the complete ownership ledger for aliases/desktop placeholders and ambiguity notes.

## Completion gate

All owned catalog/stock/bin/barcode routes and nested states are accepted; totals reconcile across units, conditions, locations and exports.

All tasks receive a confirmed current disposition. Apply the master common screen contract; preserve fields/outcomes; record phone/web and relevant denied/retry/concurrency checks. For actual application changes follow ASK → PLAN → BUILD → VERIFY, including a concrete affected-file plan and required npm run build. Build success alone does not establish workflow acceptance.

## Anti Gravity handoff

Implement only this accepted phase scope on the actual matched branch. First identify what already works and the residual gap; link existing PRs. Propose phone/web screens and every nested state using the shared design. Explain each logic difference and wait for explicit approval before implementing that difference. Preserve existing data, source IDs, permissions and unrelated workflows. Make bounded PRs; never commit/push directly to main. Return the exact active task, current blocker, changed files, validation output, preview/deployed build, acceptance evidence and remaining work. Do not self-certify the phase from screenshots alone.

## Progress update

```text
Phase: P05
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
