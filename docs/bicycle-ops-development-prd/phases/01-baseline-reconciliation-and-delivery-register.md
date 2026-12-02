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
Status: IN_REVIEW
Active work-item ID: P01-T01, P01-T02, P01-T03, P01-T04
Owner / reviewer: Anti Gravity / Sandeep Pandey Â· Reviewer: Owner (Bharath)
Verified current behavior and residual gap:
  - P01-T01 (Deployment & Git map): bicyclecare.in (/var/www/bch-management, built 2026-11-28 11:44:58 UTC) and staging (/var/www/bch-inventory-staging, built 11:46:38 UTC) run exact src/ of feat/stitch-whole-app-ui @ ca58055 (which merges 2527DC/main ba32fd5 + local c578b4d + Waves 1-4 Stitch UI). Note: VPS /var/www/bch-management/.deploy-sha still reads ba32fd5 from an earlier GitHub Actions run. Neighbouring VPS PM2 apps mapped read-only: bch-service (/var/www/bch-service/releases/ab4f876), bch-content-app (/var/www/bch-content-app/releases/5634623), bch-kb-green/blue (/var/www/bch-kb-app/slots/{green,blue}), bch-sales-training (/var/www/bch-sales-training/current).
  - P01-T02 (133-item disposition): Reconciled all 133 work items in Work-item-register.json (5 REUSE_VERIFY, 115 PARTIAL, 8 MISSING_IN_SOURCE, 5 OWNER_DECISION). Located INV-095 in source at src/app/(dashboard)/more/requirements/page.tsx + src/app/api/requirements/srinu/route.ts.
  - P01-T03 (Route census): All 164 source routes in Route-Phase-Coverage.csv exist on feat/stitch-whole-app-ui; S165 (/work) is no longer live-only and exists in source at src/app/(dashboard)/work/page.tsx + prisma/rbac-catalog.ts. Four additional source page.tsx files not in the 165-row register are inventoried: /accounts/gst -> DEFERRED (D-GST), /team/attendance -> DEFERRED (D-ATT), /accounts/tds -> P14 (P14-T08), /more/requirements -> P19 (P19-T05 / INV-095). Total source page.tsx files = 169.
  - P01-T04 (Read-only integrity source verification, zero DB mutations):
    1. Inbound sequence (P07-T04): Confirmed in src/app/api/inbound/[id]/route.ts (L163-185) â€” requires approvedAt before receive and enforces qty === lineItem.quantity.
    2. PO duplicate-bill lookup (P06-T06): Confirmed in src/app/api/purchase-orders/create-from-invoice/route.ts (L337-356) â€” /bills?bill_number= omits vendor_id and total-mismatch guards; retry creates a second local PO before upserting VendorBill.
    3. Vendor payment allocations (P14-T06): Confirmed in src/app/api/payments/route.ts (L60-113) â€” omits bill.vendorId === data.vendorId check, adds cdDiscount above remaining balance, and drops unallocated payment remainder silently.
    4. POS settlement 95% threshold (P15-T02): Confirmed in src/app/api/pos/settlement/[id]/match/route.ts (L67) â€” totalMatched >= grandTotal * 0.95 marks 9500/10000 as FULLY_MATCHED.
    5. Zoho receivable import balance (P15-T04): Confirmed in src/lib/customers/zoho-receivable.ts (L76-95) â€” writes amount: inv.total with paidAmount: 0 and only places inv.balance in notes; src/app/api/customer-payments/route.ts (L50) omits invoice.customerId === data.customerId check.
    6. LMS grading/saves & fallback 85 (P16-T03, P16-T07): Confirmed client/API route mismatches (/modules/[id]/progress, /quiz-attempts), correct_index serialized to learner pages, and fallback score 85 on error in src/app/(dashboard)/staff-lms/practice/page.tsx.
UI/design evidence: Sir's Stitch 'BCH OPS Design Study' (project 1571027702808525117) deployed @ ca58055; conflict with PRD P02-T01 crimson-vs-blue rule flagged for owner decision.
Functional difference / explicit approval link: NONE IMPLEMENTED â€” zero runtime/business/finance/RBAC changes made during Phase 01.
Branch / PR / commit: feat/stitch-whole-app-ui (ca58055 + ad9b858 + Phase 01 baseline commit)
Preview or deployed build: https://bicyclecare.in + staging (/var/www/bch-inventory-staging)
Checks and affected-page evidence: npm run build passed (0 TS/compile errors); desktop & mobile browser checks passed on localhost:3000 and https://bicyclecare.in; JSON registers validated (20 phases, 133 tasks).
Exact blocker / blocker owner: Owner sign-off on Phase 01 baseline and batched policy/logic-approval decisions (Blocker owner: Owner / CA Deekshith for P14-P15).
Next action: Owner reviews Phase 01 baseline + answers batched questions; developer opens bounded phase PRs starting with approved P02/P03/integrity fixes.
Last updated: 2026-11-29T00:22:00+05:30
Acceptance decision / evidence: PENDING OWNER REVIEW
```
