# Phase 17 — Workshop/service operations

[Master PRD](../Bicycle-Ops-Phased-Development-PRD.md) · P17 of 20 · Planning status: NEEDS_BASELINE

Apply the same meaningful phone/web design to service workspaces while preserving the separate service workflow and existing records.

## Inputs and dependency gate

Dependencies: P01, P02, P03.

**Decisions/input risks:** Which service app/source is active; job/parts/billing authority; customer promise and handover stages; review and incentive rules.

Dependencies may be satisfied by a signed contract/design/source baseline for independent presentation work; a stock/finance/auth mutation requires its real implementation and approval dependencies. Do not use the numbering as an excuse to postpone a reproduced critical integrity defect.

## Work items

### P17-T01 — Reconcile service workspaces and sources

- **Outcome:** Map Inventory services, neighbouring service app, roles, sessions and jobs before consolidating navigation. Refresh each role landing workspace with relevant next action.
- **Acceptance:** Do not rebuild all source-present service features as missing. Preserve current server-backed session security and job IDs; explain overlap/aliases.
- **Change type:** READ/PLAN. Separate explicit owner approval is required before implementing any changed business, data, permission, authentication or integration logic.
- **Current evidence:** Source present, deployed parity unverified. This is not current production acceptance.
- **Priority:** P1 within this scope; source-control revalidation is not permission to mutate production.
- **Traceability:** Cross-app Service22-route register; Inventory services census; retained meeting IDs: none; historical tickets: none.
- **Execution status:** NEEDS_BASELINE until the actual developer supplies current evidence. Owner/reviewer: Unassigned.

### P17-T02 — Counter intake and queue

- **Outcome:** Make job/customer/bicycle intake and waiting queue easy, with issue, promise/date, location, evidence and next responsibility.
- **Acceptance:** One customer/job entered once; staff can find/resume exact queue item. Required versus optional information and failure states are clear.
- **Change type:** MIXED. Separate explicit owner approval is required before implementing any changed business, data, permission, authentication or integration logic.
- **Current evidence:** Reuse and verify; current deployed acceptance not established. This is not current production acceptance.
- **Priority:** P1 within this scope; source-control revalidation is not permission to mutate production.
- **Traceability:** Counter/intake/queue service capabilities; retained meeting IDs: none; historical tickets: none.
- **Execution status:** NEEDS_BASELINE until the actual developer supplies current evidence. Owner/reviewer: Unassigned.

### P17-T03 — Supervisor assignment and mechanic work

- **Outcome:** Show assign/start/hold/reassign/complete actions, owner and priority with job evidence and next step.
- **Acceptance:** Mechanic sees own actionable jobs; supervisor sees exceptions and workload. Existing decisions/permissions are preserved unless separately approved.
- **Change type:** MIXED. Separate explicit owner approval is required before implementing any changed business, data, permission, authentication or integration logic.
- **Current evidence:** Reuse and verify; current deployed acceptance not established. This is not current production acceptance.
- **Priority:** P1 within this scope; source-control revalidation is not permission to mutate production.
- **Traceability:** Manager/mechanic/service assembly source capabilities; retained meeting IDs: none; historical tickets: none.
- **Execution status:** NEEDS_BASELINE until the actual developer supplies current evidence. Owner/reviewer: Unassigned.

### P17-T04 — Parts, customer promise and updates

- **Outcome:** Keep parts need/availability, authorized approval, customer commitment and updates with the job. Show blocked reason and help route.
- **Acceptance:** No promise or parts availability is invented; stock-linked part movements are explicit and repeat-safe under approved item-class scope.
- **Change type:** MIXED. Separate explicit owner approval is required before implementing any changed business, data, permission, authentication or integration logic.
- **Current evidence:** Reuse and verify; current deployed acceptance not established. This is not current production acceptance.
- **Priority:** P1 within this scope; source-control revalidation is not permission to mutate production.
- **Traceability:** Service job and updates sections; cross-app feature register; retained meeting IDs: none; historical tickets: none.
- **Execution status:** NEEDS_BASELINE until the actual developer supplies current evidence. Owner/reviewer: Unassigned.

### P17-T05 — Billing, pickup and collections

- **Outcome:** Refresh service pricing/billing/pickup and collection review with source evidence, amounts and paid/pending/handover meanings.
- **Acceptance:** Collection confirmation, bank settlement and physical handover remain distinct; no duplicate finance/stock effect when moving between apps.
- **Change type:** MIXED. Separate explicit owner approval is required before implementing any changed business, data, permission, authentication or integration logic.
- **Current evidence:** Reuse and verify; current deployed acceptance not established. This is not current production acceptance.
- **Priority:** P1 within this scope; source-control revalidation is not permission to mutate production.
- **Traceability:** Service billing/collections/counter source routes; retained meeting IDs: none; historical tickets: none.
- **Execution status:** NEEDS_BASELINE until the actual developer supplies current evidence. Owner/reviewer: Unassigned.

### P17-T06 — Handover, customer care, history and reviews

- **Outcome:** Provide job completion evidence, handover checklist, history, care follow-up and correctly scoped public customer review.
- **Acceptance:** Review link identifies permitted job/customer context; customer history remains private. Complaint links retain original job/sale.
- **Change type:** MIXED. Separate explicit owner approval is required before implementing any changed business, data, permission, authentication or integration logic.
- **Current evidence:** Reuse and verify; current deployed acceptance not established. This is not current production acceptance.
- **Priority:** P1 within this scope; source-control revalidation is not permission to mutate production.
- **Traceability:** History/customer review/handover service capabilities; retained meeting IDs: none; historical tickets: none.
- **Execution status:** NEEDS_BASELINE until the actual developer supplies current evidence. Owner/reviewer: Unassigned.

### P17-T07 — Manager reports, prices and permitted incentives

- **Outcome:** Refresh reports, price maintenance, service revenue, performance and existing incentive views with attributable source records.
- **Acceptance:** Reports drill down; old source earnings do not imply full payroll. Any changed incentive formula needs explicit approval.
- **Change type:** MIXED. Separate explicit owner approval is required before implementing any changed business, data, permission, authentication or integration logic.
- **Current evidence:** Reuse and verify; current deployed acceptance not established. This is not current production acceptance.
- **Priority:** P1 within this scope; source-control revalidation is not permission to mutate production.
- **Traceability:** Service prices/reporting/growth/incentive capabilities; retained meeting IDs: none; historical tickets: none.
- **Execution status:** NEEDS_BASELINE until the actual developer supplies current evidence. Owner/reviewer: Unassigned.

### P17-T08 — Service media, learning and operational links

- **Outcome:** Keep uploads/photos, updates, relevant training/workshops and SOP/help in the common design language with safe return to the job.
- **Acceptance:** All relevant feature panels in the60-entry cross-app register are dispositioned; external pages are not left as unexplained context switches.
- **Change type:** MIXED. Separate explicit owner approval is required before implementing any changed business, data, permission, authentication or integration logic.
- **Current evidence:** Reuse and verify; current deployed acceptance not established. This is not current production acceptance.
- **Priority:** P1 within this scope; source-control revalidation is not permission to mutate production.
- **Traceability:** Cross-app service feature register; shared app experience request; retained meeting IDs: none; historical tickets: none.
- **Execution status:** NEEDS_BASELINE until the actual developer supplies current evidence. Owner/reviewer: Unassigned.

## Primary route ownership

| Coverage ID | Route | Source/design boundary |
| --- | --- | --- |
| S065 | /service-revenue | src/app/(dashboard)/service-revenue/page.tsx |
| S066 | /services/assembly | src/app/(dashboard)/services/assembly/page.tsx |
| S067 | /services/billing | src/app/(dashboard)/services/billing/page.tsx |
| S068 | /services/counter | src/app/(dashboard)/services/counter/page.tsx |
| S070 | /services/history | src/app/(dashboard)/services/history/page.tsx |
| S071 | /services/manager | src/app/(dashboard)/services/manager/page.tsx |
| S072 | /services/mechanic | src/app/(dashboard)/services/mechanic/page.tsx |
| S073 | /services/prices | src/app/(dashboard)/services/prices/page.tsx |
| S075 | /services/supervisor | src/app/(dashboard)/services/supervisor/page.tsx |
| S076 | /services/updates | src/app/(dashboard)/services/updates/page.tsx |
| S069 | /services/counter/queue | src/app/(dashboard)/services/counter/queue/page.tsx |
| S074 | /services/supervisor/assign | src/app/(dashboard)/services/supervisor/assign/page.tsx |
| S164 | /review/[token] | src/app/review/[token]/page.tsx |

Every applicable tab, modal, drawer, form, public/print variant, denied, loading, empty, error, saved and conflict state of these routes is included. A route is not the same as a unique screen. See the complete ownership ledger for aliases/desktop placeholders and ambiguity notes.

Also review all 22 neighbouring Service source routes and feature sections in the cross-app appendix; source presence is not a claim of missing functionality.

## Completion gate

All owned13 Inventory service/review routes and 22 neighbouring Service routes have mapped contracts and accepted role workflows or explicit consolidation decisions.

All tasks receive a confirmed current disposition. Apply the master common screen contract; preserve fields/outcomes; record phone/web and relevant denied/retry/concurrency checks. For actual application changes follow ASK → PLAN → BUILD → VERIFY, including a concrete affected-file plan and required npm run build. Build success alone does not establish workflow acceptance.

## Anti Gravity handoff

Implement only this accepted phase scope on the actual matched branch. First identify what already works and the residual gap; link existing PRs. Propose phone/web screens and every nested state using the shared design. Explain each logic difference and wait for explicit approval before implementing that difference. Preserve existing data, source IDs, permissions and unrelated workflows. Make bounded PRs; never commit/push directly to main. Return the exact active task, current blocker, changed files, validation output, preview/deployed build, acceptance evidence and remaining work. Do not self-certify the phase from screenshots alone.

## Progress update

```text
Phase: P17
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
