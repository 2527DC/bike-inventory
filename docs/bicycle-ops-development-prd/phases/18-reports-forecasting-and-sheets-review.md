# Phase 18 — Reports, forecasting and Sheets review

[Master PRD](../Bicycle-Ops-Phased-Development-PRD.md) · P18 of 20 · Planning status: NEEDS_BASELINE

Turn stock and finance records into trustworthy decisions, filtered exports, daily plans and clearly labelled forecasts.

## Inputs and dependency gate

Dependencies: P01, P02, P03, P05, P06, P09, P14, P15.

**Decisions/input risks:** Metric definitions; forecast horizon/signals; min/max targets; monitoring recipients; Sheet layout, direction, refresh and sharing policy.

Dependencies may be satisfied by a signed contract/design/source baseline for independent presentation work; a stock/finance/auth mutation requires its real implementation and approval dependencies. Do not use the numbering as an excuse to postpone a reproduced critical integrity defect.

## Work items

### P18-T01 — Reports by site/floor/bin/brand/category

- **Outcome:** Refresh stock, movement, purchase, condition, bin, floor and operational report entry/detail with useful filters and clear source date/period.
- **Acceptance:** Known unit/quantity reconciles across all five dimensions; unknown data is distinct from0. Counts and drill-downs use identical filters.
- **Change type:** MIXED. Separate explicit owner approval is required before implementing any changed business, data, permission, authentication or integration logic.
- **Current evidence:** Reuse and verify; current deployed acceptance not established. This is not current production acceptance.
- **Priority:** P1 within this scope; source-control revalidation is not permission to mutate production.
- **Traceability:** INV-031/090/091; ST01–ST03; retained meeting IDs: none; historical tickets: INV-031, INV-091.
- **Execution status:** NEEDS_BASELINE until the actual developer supplies current evidence. Owner/reviewer: Unassigned.

### P18-T02 — Exact filtered exports

- **Outcome:** Offer clearly labelled Excel/PDF/available formats and practical print/share views for the same filtered source population.
- **Acceptance:** Export rows/totals/site/period match screen, not unfiltered data. Cost and private fields obey permissions; empty/error export states are clear.
- **Change type:** MIXED. Separate explicit owner approval is required before implementing any changed business, data, permission, authentication or integration logic.
- **Current evidence:** Reuse and verify; current deployed acceptance not established. This is not current production acceptance.
- **Priority:** P1 within this scope; source-control revalidation is not permission to mutate production.
- **Traceability:** ST05; INV-031/091; retained meeting IDs: ST05; historical tickets: none.
- **Execution status:** NEEDS_BASELINE until the actual developer supplies current evidence. Owner/reviewer: Unassigned.

### P18-T03 — Demand forecast and replenishment explanation

- **Outcome:** Show observed sales separately from forecast; declare seasonality, live/trending demand and planned marketing inputs, source window, confidence/limitations and lead-time restock window. Include approved accessories/free gifts scope.
- **Acceptance:** Known sample is reproducible; missing history is visible. Forecast is not guaranteed demand or an automatic unapproved PO. Targets respect cash-flow policy.
- **Change type:** FUNCTIONAL. Separate explicit owner approval is required before implementing any changed business, data, permission, authentication or integration logic.
- **Current evidence:** Forecast full contract not established. This is not current production acceptance.
- **Priority:** P1 within this scope; source-control revalidation is not permission to mutate production.
- **Traceability:** INV-012; ST04; retained meeting IDs: ST04; historical tickets: INV-012.
- **Execution status:** NEEDS_BASELINE until the actual developer supplies current evidence. Owner/reviewer: Unassigned.

### P18-T04 — Fast-mover stock-out alerts

- **Outcome:** Use approved high-velocity products/accessories, location thresholds, observation window and recipients; show why the alert exists and next permitted action.
- **Acceptance:** Qualifying shortage visible at correct site with source data; repeated checks do not duplicate demand/transfers or spam alerts.
- **Change type:** FUNCTIONAL. Separate explicit owner approval is required before implementing any changed business, data, permission, authentication or integration logic.
- **Current evidence:** Reuse and verify; current deployed acceptance not established. This is not current production acceptance.
- **Priority:** P1 within this scope; source-control revalidation is not permission to mutate production.
- **Traceability:** INV-078/093; retained meeting IDs: none; historical tickets: INV-078.
- **Execution status:** NEEDS_BASELINE until the actual developer supplies current evidence. Owner/reviewer: Unassigned.

### P18-T05 — Turn today’s stock into tomorrow’s work

- **Outcome:** Link current stock/condition shortages to assigned build, count, transfer or procurement work with owner/due time and KB plan reference.
- **Acceptance:** One stock need produces accountable work rather than duplicate disconnected tasks. Job types and priority rules are approved.
- **Change type:** FUNCTIONAL. Separate explicit owner approval is required before implementing any changed business, data, permission, authentication or integration logic.
- **Current evidence:** Reuse and verify; current deployed acceptance not established. This is not current production acceptance.
- **Priority:** P1 within this scope; source-control revalidation is not permission to mutate production.
- **Traceability:** INV-092; INT02; retained meeting IDs: none; historical tickets: INV-092.
- **Execution status:** NEEDS_BASELINE until the actual developer supplies current evidence. Owner/reviewer: Unassigned.

### P18-T06 — Google Sheets as review mirror

- **Outcome:** Mirror approved counts/stock/movements by agreed file/tab/brand with source IDs, sync time and stale/error status. Application remains operational source unless an explicit alternative is approved.
- **Acceptance:** Retry appends no duplicate movement rows. Sheet failure never rolls back or rewrites approved stock; arbitrary Sheet edits do not automatically change app stock.
- **Change type:** FUNCTIONAL. Separate explicit owner approval is required before implementing any changed business, data, permission, authentication or integration logic.
- **Current evidence:** Reuse and verify; current deployed acceptance not established. This is not current production acceptance.
- **Priority:** P1 within this scope; source-control revalidation is not permission to mutate production.
- **Traceability:** INT01; owner requested brand Sheets; retained meeting IDs: INT01; historical tickets: none.
- **Execution status:** NEEDS_BASELINE until the actual developer supplies current evidence. Owner/reviewer: Unassigned.

### P18-T07 — Inventory value and financial reconciliation reports

- **Outcome:** Expose quantity-to-value and purchase/payment/credit/expense/CD bridges to official sources with separate entity and period.
- **Acceptance:** Accountant-approved sample reconciles; internal transfers do not create revenue or extra asset. Valuation rules are approved in P14 before reporting.
- **Change type:** MIXED. Separate explicit owner approval is required before implementing any changed business, data, permission, authentication or integration logic.
- **Current evidence:** Reuse and verify; current deployed acceptance not established. This is not current production acceptance.
- **Priority:** P1 within this scope; source-control revalidation is not permission to mutate production.
- **Traceability:** Owner accounts attachment; ST03; finance report census; retained meeting IDs: none; historical tickets: none.
- **Execution status:** NEEDS_BASELINE until the actual developer supplies current evidence. Owner/reviewer: Unassigned.

### P18-T08 — Operational analytics versus camera analytics

- **Outcome:** Define floor decisions, source freshness, assignment backlog and manager exceptions. Keep workflow analytics separate from camera footfall and CCTV viewing.
- **Acceptance:** Every metric answers an agreed decision and traces to a record; no synthetic productivity score or privacy-expanding access is introduced.
- **Change type:** MIXED. Separate explicit owner approval is required before implementing any changed business, data, permission, authentication or integration logic.
- **Current evidence:** Reuse and verify; current deployed acceptance not established. This is not current production acceptance.
- **Priority:** P1 within this scope; source-control revalidation is not permission to mutate production.
- **Traceability:** INV-090; analytics source routes; retained meeting IDs: none; historical tickets: INV-090.
- **Execution status:** NEEDS_BASELINE until the actual developer supplies current evidence. Owner/reviewer: Unassigned.

## Primary route ownership

| Coverage ID | Route | Source/design boundary |
| --- | --- | --- |
| S009 | /analytics | src/app/(dashboard)/analytics/page.tsx |
| S057 | /reports | src/app/(dashboard)/reports/page.tsx |
| S008 | /analytics/devices | src/app/(dashboard)/analytics/devices/page.tsx |
| S053 | /reports/cd-summary | src/app/(dashboard)/reports/cd-summary/page.tsx |
| S054 | /reports/daily | src/app/(dashboard)/reports/daily/page.tsx |
| S055 | /reports/expense-summary | src/app/(dashboard)/reports/expense-summary/page.tsx |
| S056 | /reports/movement | src/app/(dashboard)/reports/movement/page.tsx |
| S058 | /reports/purchase | src/app/(dashboard)/reports/purchase/page.tsx |
| S059 | /reports/stock-value | src/app/(dashboard)/reports/stock-value/page.tsx |
| S156 | /desktop/reports | src/app/desktop/reports/page.tsx |

Every applicable tab, modal, drawer, form, public/print variant, denied, loading, empty, error, saved and conflict state of these routes is included. A route is not the same as a unique screen. See the complete ownership ledger for aliases/desktop placeholders and ambiguity notes.

## Completion gate

Reports reconcile to their source grain; exports match filters; forecast and Sheet mirror behavior have approved inputs and repeat-safe acceptance.

All tasks receive a confirmed current disposition. Apply the master common screen contract; preserve fields/outcomes; record phone/web and relevant denied/retry/concurrency checks. For actual application changes follow ASK → PLAN → BUILD → VERIFY, including a concrete affected-file plan and required npm run build. Build success alone does not establish workflow acceptance.

## Anti Gravity handoff

Implement only this accepted phase scope on the actual matched branch. First identify what already works and the residual gap; link existing PRs. Propose phone/web screens and every nested state using the shared design. Explain each logic difference and wait for explicit approval before implementing that difference. Preserve existing data, source IDs, permissions and unrelated workflows. Make bounded PRs; never commit/push directly to main. Return the exact active task, current blocker, changed files, validation output, preview/deployed build, acceptance evidence and remaining work. Do not self-certify the phase from screenshots alone.

## Progress update

```text
Phase: P18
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
