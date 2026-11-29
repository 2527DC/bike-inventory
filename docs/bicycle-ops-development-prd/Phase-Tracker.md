# Phase tracker

**Total: 20 phases · Updated: 2026-11-29 (Owner Q1–Q10 answers logged; Batch A UI foundations built on `feat/stitch-whole-app-ui`).**
Branch: `feat/stitch-whole-app-ui` (`ca58055` Stitch UI deployed to `https://bicyclecare.in` & staging on 2026-11-28 + `ad9b858` PR #9 PRD docs + Batch A Color Theory, `/login` storefront showcase, `/inbound` Upload Vendor Invoice, and simplified Bins/Home Rules UI). Structured task-level evidence for all **133 work items** is recorded in [Work-item-register.json](Work-item-register.json) and [Phase-tracker.json](Phase-tracker.json).

- **Disposition summary across 133 work items:** `REUSE_VERIFY`: 5 · `PARTIAL`: 115 · `MISSING_IN_SOURCE`: 8 · `OWNER_DECISION`: 5 · `DEFERRED`: `D-GST` (`/accounts/gst`), `D-PAY` (payroll), plus item classes/unit coding deferred (`Q4`). Note: `/team/attendance` (`D-ATT`) reopened by Owner for 32-employee PetPooja on-time/late tracking.
- **Execution status summary across 133 work items:** `IN_REVIEW`: 8 (`P01`, `P02-T01..T03`, `P05-T05`) · `IN_PROGRESS`: 1 (`P07-T01`) · `READY` (UI/plan prep ready, logic still gated): 47 · `BLOCKED` (awaiting functional-logic approval or sub-confirmations): 77.

| Phase | Scope | Execution status | Owner | Active task / blocker | Next action |
| --- | --- | --- | --- | --- | --- |
| P01 | Baseline reconciliation and delivery register | IN_REVIEW | Anti Gravity / Sandeep Pandey | P01-T01..T04 (Baseline reconciled; Owner Q1–Q10 answers recorded) — Owner answered Q1–Q10; awaiting P01 formal sign-off & 4 logic-batch confirmations | Confirm 4 remaining technical clarifications & approve next functional logic batch. |
| P02 | Shared responsive UI, login and navigation | IN_PROGRESS | Anti Gravity / Sandeep Pandey | P02-T01 / P02-T02 / P02-T03 (Color theory, maximumScale:1, /login photo done) — Batch A upgraded shared semantic colors, removed viewport zoom lock, added BCH storefront photo on /login | Verify Batch A build/screens cleanly; wire persistent store/warehouse switcher into desktop header. |
| P03 | Roles, responsibilities and data scopes | BLOCKED | Anti Gravity / Sandeep Pandey | P03-T01 / P03-T03 / P03-T05 (3-tier hierarchy, no self-approval, cost_price.view) — Owner confirmed Admin->Manager->Executor + no self-approval; schema `hierarchyLevel` & approval-guard plan awaiting approval (no role-name hardcoding) | Approve `Role.hierarchyLevel` schema + self-approval guard (`createdById !== actor.id`) + close `cost_price.view` leaks. |
| P04 | My Work, approvals and notifications | BLOCKED | Anti Gravity / Sandeep Pandey | P04-T01 / P04-T03 (My Work home vs Owner Dashboard; PO/Inbound out of /approvals) — Owner keeps PO/Inbound out of /approvals & wants My Work for staff + custom `/` dashboard for Owner | Confirm permission-based `/` -> `/work` landing for operators while keeping `/` until Owner's custom dashboard design arrives. |
| P05 | Catalog, stock, locations, bins and barcodes | IN_PROGRESS | Anti Gravity / Sandeep Pandey | P05-T06 / P05-T08 (Bins/Home Rules UX simplified; item classes deferred) — Owner deferred item-class/unit-coding changes (`Q4`) and asked for easier Bin Creation + Home Bin Rules UX (done in Batch A UI) | Verify simplified `/bins` UI; approve `cost_price.view` guard on `/price-correction`. |
| P06 | Purchasing, replenishment and vendors | BLOCKED | Anti Gravity / Sandeep Pandey | P06-T02 / P06-T06 (Zoho SKU-level matching & Books vs Inventory PO creation) — Owner confirmed PO/Bill MUST match Zoho SKUs (`item_id`) rather than creating new items; logic edit plan ready for approval | Confirm Books vs Inventory PO flow & approve `create-from-invoice` / `books.ts` SKU-matching fix + dedup guard. |
| P07 | Inbound and physical receipt | IN_PROGRESS | Anti Gravity / Sandeep Pandey | P07-T01 / P07-T04 (Upload Vendor Invoice mounted on /inbound; receive sheet colors) — Batch A mounted `InvoiceReviewModal` on `/inbound` + semantic colors on receive sheet; `inbound` permission alias & count-first approval await sign-off | Approve `inbound` permission support on invoice-extract/create-from-invoice & verify count-first state changes. |
| P08 | Stock transfers and movement documents | BLOCKED | Anti Gravity / Sandeep Pandey | P08-T02..T06 (Supervisor override + Screen Help screenshot & audio capture) — RoutePicker unified onto Blue (`Batch A`); Owner asked for Help button (screenshot + voice note) alongside supervisor-override actions | Approve `upload-policy.ts` `audio/*` + `supervisor-help` storage prefix & DB help-ticket schema, plus transfer reservation rules. |
| P09 | Stock audit and reconciliation | BLOCKED | Anti Gravity / Sandeep Pandey | P09-T01..T05 (Audit no-self-approval + Screen Help capture) — Owner blocked self-approval on audits and requested Screen Help (screenshot + audio) alongside supervisor confirmation | Approve self-approval check in `api/stock-counts/[id]` & shared Screen Help capture component. |
| P10 | Assembly and vendor issues | BLOCKED | Anti Gravity / Sandeep Pandey | P10-T03 / P10-T04 (Quality-hold owner & mechanic output window) — Owner decision needed on responsible staff role for assembly quality holds/vendor issues and mechanic output date/earnings rules | Confirm quality-hold owner role & output rules; upload assembly completion photos to object storage and call syncBinStock on moves. |
| P11 | Outbound, prebooking and deliveries | BLOCKED | Anti Gravity / Sandeep Pandey | P11-T01 / P11-T08 / P11-T10 (30-min sync, store-only dispatch, packing warning) — Owner confirmed 30-min auto-sync, Godown->Store->Customer store dispatch, and non-blocking packing warning; requires `CLAUDE.md` no-cron override confirmation | Confirm `CLAUDE.md` no-cron override for idempotent 30-min sales sync, store-only dispatch guard, and packing warning UI. |
| P12 | Returns, secondhand stock and complaints | BLOCKED | Anti Gravity / Sandeep Pandey | P12-T01 / P12-T04 / P12-T05 (Reverse pickup, refund authority, quarantine bins) — Owner/accountant decisions needed on reverse-pickup/exchange triggers, refund/credit approval authority, and returned-stock quarantine rules | Confirm reverse-pickup, refund authority, and quarantine bin workflow; link DeliveryDetail directly to Customer Complaints (P12-T03). |
| P13 | Expenses | BLOCKED | Anti Gravity / Sandeep Pandey | P13-T02 / P13-T03 (Approved expense categories & department attribution) — Owner sign-off needed on bank/spender-derived expense categories and department vs store/payer taxonomy | Confirm final expense categories & department fields; verify ₹150 phone/web entry and link cash expenses once to cash-close. |
| P14 | Vendor finance, ledgers, discounts, credits and payments | BLOCKED | Anti Gravity / Sandeep Pandey | P14-T06 / P14-T02..T05 (BCH/BCC 2 Zoho orgs + api/payments integrity patch) — Owner confirmed BCH & BCC are 2 separate Zoho orgs under 1 Zoho ID; 3 reproduced finance integrity patches await go-ahead | Confirm BCH vs BCC Zoho `organization_id` mapping on `Store`/`IntegrationConfig` & approve `api/payments` integrity fix (`P14-T06`). |
| P15 | Bank, POS, cash and customer receivables | BLOCKED | Anti Gravity / Sandeep Pandey | P15-T02 / P15-T04 / P15-T01 / P15-T05 (95% match & receivable balance patches; 4 banks) — Awaiting logic approval for P15-T02 & P15-T04 repairs + 4-bank CSV/XLS & Bajaj sample files | Approve P15-T02 & P15-T04 repairs; obtain ICICI/HDFC Hub/Centre HDFC/Dhanlaxmi & Bajaj sample files and shift cash-close rules. |
| P16 | Unified learning and LMS | BLOCKED | Anti Gravity / Sandeep Pandey | P16-T01..T09 (Integrate Training app into BCH Ops; quiz grading/key leak fixes) — Owner confirmed merging Training into BCH Ops while keeping Service/Content separate (`Q9`) | Approve LMS integration boundary (`bch-sales-training` repo link/migration) and P16-T03/T07 quiz/answer-key fixes. |
| P17 | Workshop/service operations | BLOCKED | Anti Gravity / Sandeep Pandey | P17-T01..T08 (Keep `bch-service` separate for now) — Owner confirmed keeping `bch-service` and `bch-content-app` separate (`Q9`) | Focus `/services/*` in Ops strictly on linked status/handoffs without merging `bch-service` prematurely. |
| P18 | Reports, forecasting and Sheets review | BLOCKED | Anti Gravity / Sandeep Pandey | P18-T06 / P18-T01..T07 (Google Sheets brand current stock + movement rate; Tally open) — Owner wants Google Sheet showing current brand inventory & process movement rates (`gsheets`/`gdrive` connected) | Present exact Google Sheet multi-tab schema (`Brand Live Stock`, `Daily Movement Ledger`, `Variance Cross-Check`) + build 5-filter reports with `cost_price.view` guard. |
| P19 | Integrations, central users, settings and utilities | BLOCKED | Anti Gravity / Sandeep Pandey | P19-T01..T06 / Reopened Attendance (Multi-org Zoho + PetPooja 32-emp punctuality; Tally open) — Owner confirmed 1 Zoho ID / 2 orgs (`BCH`/`BCC`), Tally open discussion, and requested 32-emp PetPooja on-time/late tracking plan | Review PetPooja 32-employee punctuality tracking blueprint; approve multi-org `IntegrationConfig` & `/api/activity` RBAC fix. |
| P20 | End-to-end acceptance and controlled release | BLOCKED | Anti Gravity / Sandeep Pandey | P20-T01..T05 (End-to-end AT01–AT20 suite, floor usability & release sign-off) — Blocked on sequential phase builds and staging verification | Execute `npm run build` + browser verification after Batch A, then each approved phase batch cleanly. |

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
