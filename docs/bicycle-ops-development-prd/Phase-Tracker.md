# Phase tracker

**Total: 20 phases Â· Reconciled: 2026-11-29 (Phase 01 baseline complete, awaiting owner sign-off).**
Branch: `feat/stitch-whole-app-ui` (`ca58055` Stitch UI deployed to `https://bicyclecare.in` & staging on 2026-11-28 + `ad9b858` PR #9 PRD docs). Structured task-level evidence for all **133 work items** is recorded in [Work-item-register.json](Work-item-register.json) and [Phase-tracker.json](Phase-tracker.json).

- **Disposition summary across 133 work items:** `REUSE_VERIFY`: 5 Â· `PARTIAL`: 115 Â· `MISSING_IN_SOURCE`: 8 Â· `OWNER_DECISION`: 5 Â· `DEFERRED` (tracked in `D-ATT` / `D-GST` / `D-PAY`): 3 backlog groups (`/team/attendance`, `/accounts/gst`, payroll).
- **Execution status summary across 133 work items:** `IN_REVIEW`: 4 (`P01`) Â· `READY` (UI/plan prep ready, logic still gated): 50 Â· `BLOCKED` (awaiting owner/accountant decision or explicit logic approval): 79.

| Phase | Scope | Execution status | Owner | Active task / blocker | Next action |
| --- | --- | --- | --- | --- | --- |
| P01 | Baseline reconciliation and delivery register | IN_REVIEW | Anti Gravity / Sandeep Pandey | P01-T01..T04 (Baseline complete; awaiting owner sign-off) â€” Awaiting owner review of baseline register & batched policy answers | Owner reviews Phase 01 baseline, signs off P01, and answers batched policy questions. |
| P02 | Shared responsive UI, login and navigation | BLOCKED | Anti Gravity / Sandeep Pandey | P02-T01 / P02-T03 (Color token conflict & login hero asset) â€” Stitch crimson (#B91C1C) active nav/CTA conflicts with PRD P02-T01 semantic blue rule; /login bicycle background asset unchosen | Owner decides Stitch crimson vs PRD blue tokens + /login image; developer removes maximumScale:1 & wires header store context. |
| P03 | Roles, responsibilities and data scopes | BLOCKED | Anti Gravity / Sandeep Pandey | P03-T01 / P03-T03 / P03-T05 (Role templates, site/cost scope, self-approval) â€” Owner decision needed on 16 role templates, server-side site/entity read scoping, and supervisor self-approval rule | Confirm role-template seeding, site scoping, and self-approval rule; close cost_price.view leaks on /api/stock/price-check & location cards. |
| P04 | My Work, approvals and notifications | BLOCKED | Anti Gravity / Sandeep Pandey | P04-T01 / P04-T03 / P04-T05 (Single My Work home, Approvals scope, KB ownership) â€” Owner decision needed on unifying / vs /work, re-including Inbound/PO in /approvals, and Ops-vs-KB task ownership | Confirm canonical home URL (/ vs /work), /approvals Inbound/PO inclusion, and KB task authority; remove 12-item queue cap on /work. |
| P05 | Catalog, stock, locations, bins and barcodes | BLOCKED | Anti Gravity / Sandeep Pandey | P05-T06 / P05-T08 (SerialItem->InventoryUnit unification & price-correction guard) â€” Owner/logic approval needed for item-class tracking rules (coded bikes vs qty spares vs services) and /api/stock/price-check cost_price.view lock | Approve item-class + InventoryUnit unification plan and cost_price.view guard on /price-correction; build 4 photo location cards on /stock. |
| P06 | Purchasing, replenishment and vendors | BLOCKED | Anti Gravity / Sandeep Pandey | P06-T02 / P06-T03 / P06-T06 (Zoho PO sync, expected inbound trigger, bill dedup) â€” Owner decision needed on Zoho PO creation trigger/pricing, PO->expected inbound event, per-store targets, and SMTP vs Gmail compose | Confirm Zoho PO trigger & pricing; approve P06-T06 vendor_id/total-mismatch guard in create-from-invoice/route.ts. |
| P07 | Inbound and physical receipt | BLOCKED | Anti Gravity / Sandeep Pandey | P07-T04 / P07-T05 / P07-T06 (Count-first receipt, batch submit, shortage/extra policy) â€” Explicit logic approval required to invert inbound from approve-first to count-first snapshot and confirm shortage/extra/photo rules | Owner approves count-first receipt state machine, atomic batch rule, and arrival-photo policy; implement IgnoredInboundSource (P07-T02). |
| P08 | Stock transfers and movement documents | BLOCKED | Anti Gravity / Sandeep Pandey | P08-T02 / P08-T04 / P08-T06 (Transfer reservation, movement docs, short-receipt hold) â€” Owner/accountant decision needed on reservation timing, Challan/Invoice/E-Way rules, and replacing short-receipt LOST write-off with supervisor hold | Confirm reservation timing, movement-document matrix, and short-receipt discrepancy state; add unit scan & vehicle photo. |
| P09 | Stock audit and reconciliation | BLOCKED | Anti Gravity / Sandeep Pandey | P09-T04 / P09-T05 / P09-T06 (Concurrent movement strategy, self-approval, audit cadence) â€” Owner decision needed on bin freeze vs delta reconciliation during counts, self-approval/reason policy, and recurring spare/bike audit schedule | Confirm concurrent-movement handling & self-approval policy; build multi-bin assignment and unknown-product photo observation (P09-T03). |
| P10 | Assembly and vendor issues | BLOCKED | Anti Gravity / Sandeep Pandey | P10-T03 / P10-T04 (Quality-hold owner & mechanic output window) â€” Owner decision needed on responsible staff role for assembly quality holds/vendor issues and mechanic output date/earnings rules | Confirm quality-hold owner role & output rules; upload assembly completion photos to object storage and call syncBinStock on moves. |
| P11 | Outbound, prebooking and deliveries | BLOCKED | Anti Gravity / Sandeep Pandey | P11-T01 / P11-T02 / P11-T05 / P11-T08 (Sync cadence, stage vocabulary, capacities, godown dispatch) â€” Owner decisions needed on 20-vs-30m sync cadence, stage mapping, slot capacities, direct warehouse dispatch, and incomplete-packing gate | Confirm outbound sync cadence, stage chips, slot capacities, and packing gate; implement handover-done vs stock-reconciliation-open split (P11-T07). |
| P12 | Returns, secondhand stock and complaints | BLOCKED | Anti Gravity / Sandeep Pandey | P12-T01 / P12-T04 / P12-T05 (Reverse pickup, refund authority, quarantine bins) â€” Owner/accountant decisions needed on reverse-pickup/exchange triggers, refund/credit approval authority, and returned-stock quarantine rules | Confirm reverse-pickup, refund authority, and quarantine bin workflow; link DeliveryDetail directly to Customer Complaints (P12-T03). |
| P13 | Expenses | BLOCKED | Anti Gravity / Sandeep Pandey | P13-T02 / P13-T03 (Approved expense categories & department attribution) â€” Owner sign-off needed on bank/spender-derived expense categories and department vs store/payer taxonomy | Confirm final expense categories & department fields; verify â‚¹150 phone/web entry and link cash expenses once to cash-close. |
| P14 | Vendor finance, ledgers, discounts, credits and payments | BLOCKED | Anti Gravity / Sandeep Pandey | P14-T06 / P14-T02..T05 / P14-T08 (Vendor payment integrity fix, BCH/BCC ledgers, TDS scope) â€” Explicit logic approval needed for reproduced api/payments integrity fix (P14-T06) plus accountant sign-off on BCH/BCC ledgers, Zoho payment push & TDS | Approve P14-T06 fix in src/app/api/payments/route.ts; confirm BCH/BCC entity split, CD order, Zoho payment push, and TDS RBAC/scope. |
| P15 | Bank, POS, cash and customer receivables | BLOCKED | Anti Gravity / Sandeep Pandey | P15-T02 / P15-T04 / P15-T01 / P15-T05 (95% settlement match, Zoho receivable balance, 4-bank formats) â€” Explicit logic approval needed to replace 95% auto-match (P15-T02) & Zoho receivable total-vs-balance bug (P15-T04), plus 4-bank/Bajaj/shift specs | Approve P15-T02 & P15-T04 repairs; obtain ICICI/HDFC Hub/Centre HDFC/Dhanlaxmi & Bajaj sample files and shift cash-close rules. |
| P16 | Unified learning and LMS | BLOCKED | Anti Gravity / Sandeep Pandey | P16-T01 / P16-T03 / P16-T06 (Cross-app LMS boundary, quiz grading/key leak fix, Script Workbook) â€” Owner decision needed on merging vs linking training.bicyclecare.in & bch-content-app, INT04 recording link, and logic approval for quiz save/key fixes | Confirm Ops LMS vs bch-sales-training/bch-content-app boundary and approve P16-T03/T07 fixes (quiz save routes, answer-key strip, fake-85 removal). |
| P17 | Workshop/service operations | BLOCKED | Anti Gravity / Sandeep Pandey | P17-T01 / P17-T04 / P17-T07 (Standalone bch-service vs Ops /services authority, spare parts stock, incentives) â€” Owner decision needed on production authority (bch-service vs Ops /services/*), spare-parts stock deduction, /services/assembly merge, and mechanic incentives | Confirm service app consolidation, spare-parts stock rule, and incentive formula; restyle /services/billing, /services/assembly & /service-revenue. |
| P18 | Reports, forecasting and Sheets review | BLOCKED | Anti Gravity / Sandeep Pandey | P18-T06 / P18-T03 / P18-T07 (Google Sheets mirror spec, forecast inputs, BCH/BCC valuation) â€” Owner/accountant decisions needed on Google Sheet ID/tab layout, forecast seasonality/caps, BCH/BCC valuation split, and tomorrow's-work rules | Wire filtered Excel/PDF exports + cost_price.view guard on /reports/* (P18-T02); confirm Sheets mirror layout and forecast/entity policies. |
| P19 | Integrations, central users, settings and utilities | BLOCKED | Anti Gravity / Sandeep Pandey | P19-T01 / P19-T03 / P19-T06 (Central identity/SSO, BCH/BCC Zoho orgs & Tally, /api/activity guard) â€” Owner/accountant decisions needed on SSO vs linked IDs across apps, BCH/BCC single-vs-dual Zoho org, Tally export/import mode, and KB/CCTV scope | Approve /api/activity permission fix (P19-T06) and apiTry cleanup on /settings/integrations; confirm SSO, Zoho multi-org, and Tally direction. |
| P20 | End-to-end acceptance and controlled release | BLOCKED | Anti Gravity / Sandeep Pandey | P20-T01..T05 (End-to-end AT01â€“AT20 suite, floor usability & release sign-off) â€” Blocked on P01 sign-off, P02â€“P19 residual-gap closures, /desktop/* consolidation decision, and isolated staging DB for AT01â€“AT20 | Confirm release reviewer + isolated AT01â€“AT20 test DB, write accurate .deploy-sha on VPS deploys, and execute phase gates sequentially. |

## Status rules

| Status | Meaning |
| --- | --- |
| NEEDS_BASELINE | Current source/deployed/developer state not reconciled. |
| READY | Dependencies, owner and concrete scope/required approvals are satisfied. |
| IN_PROGRESS | Active work-item ID and branch/design evidence exist. |
| BLOCKED | Named task cannot proceed due to a stated input/dependency/approval; blocker owner and next action recorded. |
| IN_REVIEW | Evidence-backed result awaits reviewer/owner acceptance. |
| ACCEPTED | Current-build checks and phase criteria passed, and designated reviewer/owner accepted. |
| DEFERRED | Explicitly excluded or future conditional scope, with reason; never counted as accepted delivery. |

Keep separate columns for design acceptance, source implementation, deployed parity, functional approval and workflow acceptance. A code-present historical ticket is neither automatically accepted nor automatically missing. Calculate progress only after the current in-scope denominator and completed evidence are established. No invented percentages or duration estimates are supplied.

## Each developer update must contain

```text
Date/time:
Phase / active task ID:
Owner / reviewer:
Status and change since previous update:
Verified existing behavior / residual gap:
Design/source/PR/build links:
Explicit functional approval reference, if applicable:
Checks performed / acceptance evidence:
Exact blocker / blocker owner / dependency:
Next concrete action:
Acceptance decision or remaining work:
```

The owner can ask â€œShow all BLOCKED tasks grouped by blocker ownerâ€ or â€œShow P07 tasks without acceptance evidence.â€ A phase is not complete merely because its primary screen looks different. A blocker should not disappear when the employee task is finished but the reconciliation case remains open.
