# Phase 01 — Baseline reconciliation and delivery register

[Master PRD](../Bicycle-Ops-Phased-Development-PRD.md) · P01 of 20 · Planning status: NEEDS_BASELINE

Establish what is actually deployed, already under development, still a design, or a verified gap before changing the app.

## Inputs and dependency gate

First reconcile the actual deployment, branch and active development.

**Decisions/input risks:** Actual Anti Gravity branch/PR and deployed commit; current work ownership; test environment; authoritative entities and source systems.

Dependencies may be satisfied by a signed contract/design/source baseline for independent presentation work; a stock/finance/auth mutation requires its real implementation and approval dependencies. Do not use the numbering as an excuse to postpone a reproduced critical integrity defect.

## Work items

### P01-T01 — Match production, Git and design sources

- **Outcome:** Identify the deployed commit/branch for Bicycle Ops, Training/Academy, KB and Service; compare Pandey’s current work. Preserve local uncommitted work and unrelated branches.
- **Acceptance:** Record source commit, deployed build and relevant PR for each app. Explain every live-only or source-only route, including /work. No historical source finding is called a current live failure.
- **Change type:** READ/PLAN. Separate explicit owner approval is required before implementing any changed business, data, permission, authentication or integration logic.
- **Current evidence:** Local census at 7c69275; some earlier audits at ba32fd5; deployed parity unresolved. This is not current production acceptance.
- **Priority:** P0 within this scope; source-control revalidation is not permission to mutate production.
- **Traceability:** Source census; deployment mismatch discussed in chat; retained meeting IDs: none; historical tickets: none.
- **Execution status:** NEEDS_BASELINE until the actual developer supplies current evidence. Owner/reviewer: Unassigned.

### P01-T02 — Reconcile every task with current development

- **Outcome:** For each task, record reuse/verify, in progress with evidence, confirmed missing, owner decision, accepted, or deferred. Link existing tickets/PRs instead of creating duplicate development.
- **Acceptance:** Every work item has a current disposition and owner or explicit Unassigned. Existing fixes are credited only after current-build evidence; no invented completion percentage.
- **Change type:** READ/PLAN. Separate explicit owner approval is required before implementing any changed business, data, permission, authentication or integration logic.
- **Current evidence:** Reuse and verify; current deployed acceptance not established. This is not current production acceptance.
- **Priority:** P1 within this scope; source-control revalidation is not permission to mutate production.
- **Traceability:** 77-ticket crosswalk; all chat decisions; current Anti Gravity work; retained meeting IDs: none; historical tickets: INV-095.
- **Execution status:** NEEDS_BASELINE until the actual developer supplies current evidence. Owner/reviewer: Unassigned.

### P01-T03 — Finish the screen and nested-state census

- **Outcome:** Use all 165 registered routes and the separate neighbouring app supplements. Inventory page, tab, drawer, modal, form, print, public, role-denied and error states; compare each field/action to source.
- **Acceptance:** Every route has one primary phase; dynamic variants and desktop aliases are retained. Any newly discovered route gets an ID and owner phase before closeout.
- **Change type:** READ/PLAN. Separate explicit owner approval is required before implementing any changed business, data, permission, authentication or integration logic.
- **Current evidence:** Reuse and verify; current deployed acceptance not established. This is not current production acceptance.
- **Priority:** P1 within this scope; source-control revalidation is not permission to mutate production.
- **Traceability:** Route-Phase-Coverage; screen-purpose register; cross-app register; retained meeting IDs: none; historical tickets: none.
- **Execution status:** NEEDS_BASELINE until the actual developer supplies current evidence. Owner/reviewer: Unassigned.

### P01-T04 — Agree source authority and reproduce integrity cases safely

- **Outcome:** Map entity/site, product/unit, supplier/customer, PO/bill, receipt/movement, payment and source IDs. Reproduce historical stock, LMS and finance findings on the matched branch with safe fixtures.
- **Acceptance:** Document current versus proposed behavior and safe evidence. Escalate reproduced integrity failures before enabling dependent automation; no production mutation during the audit.
- **Change type:** READ/PLAN. Separate explicit owner approval is required before implementing any changed business, data, permission, authentication or integration logic.
- **Current evidence:** Reuse and verify; current deployed acceptance not established. This is not current production acceptance.
- **Priority:** P0 within this scope; source-control revalidation is not permission to mutate production.
- **Traceability:** Historical accounts/PO harnesses; LMS flow findings; owner accounts attachment; retained meeting IDs: none; historical tickets: none.
- **Execution status:** NEEDS_BASELINE until the actual developer supplies current evidence. Owner/reviewer: Unassigned.

## Primary route ownership

This is a cross-route gate; no page is assigned exclusively to it.

Every applicable tab, modal, drawer, form, public/print variant, denied, loading, empty, error, saved and conflict state of these routes is included. A route is not the same as a unique screen. See the complete ownership ledger for aliases/desktop placeholders and ambiguity notes.

## Completion gate

Owner and developer agree a source/build map, one deduplicated backlog and an evidence-backed disposition for each work item.

All tasks receive a confirmed current disposition. Apply the master common screen contract; preserve fields/outcomes; record phone/web and relevant denied/retry/concurrency checks. For actual application changes follow ASK → PLAN → BUILD → VERIFY, including a concrete affected-file plan and required npm run build. Build success alone does not establish workflow acceptance.

## Anti Gravity handoff

Implement only this accepted phase scope on the actual matched branch. First identify what already works and the residual gap; link existing PRs. Propose phone/web screens and every nested state using the shared design. Explain each logic difference and wait for explicit approval before implementing that difference. Preserve existing data, source IDs, permissions and unrelated workflows. Make bounded PRs; never commit/push directly to main. Return the exact active task, current blocker, changed files, validation output, preview/deployed build, acceptance evidence and remaining work. Do not self-certify the phase from screenshots alone.

## Progress update

```text
Phase: P01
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
