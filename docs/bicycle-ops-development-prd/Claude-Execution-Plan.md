# Claude Phased Execution Plan — Bicycle Ops (`P01`–`P20`)

> **Purpose:** Ready-to-execute implementation blueprint for Claude once the Owner (Sir) replies to the 10 batched questions (`Q1`–`Q10`).
> **Authority:** [Bicycle-Ops-Phased-Development-PRD.md](Bicycle-Ops-Phased-Development-PRD.md) · [Anti-Gravity-Handoff.md](Anti-Gravity-Handoff.md) · [AGENTS.md](../../AGENTS.md)
> **Matched Baseline:** Branch `feat/stitch-whole-app-ui` · App source live on `https://bicyclecare.in` & `/var/www/bch-inventory-staging` @ `ca58055` + PR #9 PRD docs @ `ad9b858` + Batch A UI foundations (`bch-storefront-login.jpg`, semantic Color Theory tokens, Inbound Upload Vendor Invoice, simplified Bins/Home Rules UI).
> **Reopened Track:** PetPooja Attendance Punctuality (`/team/attendance` — deeper tracking of 32 employees' on-time vs late patterns requested by Owner). Remaining deferred items: Payroll (`D-PAY`) and Dedicated GST pages (`/accounts/gst`, `D-GST`).

---

## 1. Kickoff Prompt to Paste to Claude (Once Owner Replies)

```text
Read AGENTS.md, docs/bicycle-ops-development-prd/Bicycle-Ops-Phased-Development-PRD.md, docs/bicycle-ops-development-prd/Anti-Gravity-Handoff.md, docs/bicycle-ops-development-prd/Phase-Tracker.md, and docs/bicycle-ops-development-prd/Claude-Execution-Plan.md.

Phase 01 baseline reconciliation is already completed against the live deployed commit (ca58055) in Work-item-register.json and Phase-Tracker.md.
Here are the Owner's confirmed answers to Q1–Q10:
[PASTE SIR'S ANSWERS HERE]

Execute the work strictly one bounded PR / phase batch at a time following AGENTS.md (ASK -> PLAN -> BUILD -> VERIFY):
1. Never commit or push to main — create a clean feature branch per batch from the latest approved base.
2. Reuse existing working code listed in Work-item-register.json; implement only the confirmed residual gap.
3. For every logic/stock/finance/permission change, log the Logic-Change Review Record from Anti-Gravity-Handoff.md using the Owner's explicit approval above.
4. Run `npm run build` and verify affected desktop (1440px) and mobile (390px) screens + cross-module totals after every batch, then update Phase-Tracker.md, Phase-tracker.json, and Work-item-register.json with real commit/PR/check evidence.
```

---

## 2. Owner Decision Matrix (`Q1`–`Q10` → Exact Phase & Task Mapping)

Fill in the `Confirmed Decision` column when Sir replies:

| ID | Phase / Tasks | Decision Question | Confirmed Decision |
| :--- | :--- | :--- | :--- |
| **Q1** | `P02-T01`, `P02-T03` | **Colours & Login Photo:** Keep Stitch **BCH Crimson (`#B91C1C`)** active nav/buttons OR switch active nav/primary CTAs to **Semantic Blue (`#2563EB`)** (keeping Red strictly for errors/destructive actions)? Which bicycle photo on `/login`? | **CONFIRMED:** Use color theory cleanly across processes & actions so users understand button/screen meaning immediately (Blue = nav/selection, Green = confirm/approve, Amber = caution/pending/help, Red = destructive/error only). Storefront photo `public/images/bch-storefront-login.jpg` approved & wired on `/login`. |
| **Q2** | `P04-T01`, `P04-T03`, `P20-T01` | **Home Screen, Approvals & `/desktop/*`:** Merge `/` and `/work` so `/` renders **My Work** directly? Include **PO** and **Inbound** inside `/approvals`? Redirect the 15 legacy `/desktop/*` routes to responsive `(dashboard)` routes? | **CONFIRMED:** My Work should be the home screen for all team users, while Owner keeps a dedicated `/` Owner Dashboard (custom design pending from Owner). Keep PO and Inbound out of `/approvals`; surface **Upload Vendor Invoice** inside `/inbound` instead (`Batch A UI done`; inbound-permission backend alias pending approval). |
| **Q3** | `P03-T01`, `P03-T03`, `P03-T05`, `P09-T04` | **Roles, Self-Approval & Site Scope:** Seed the 16 role templates or keep admin-created roles? Can a supervisor with create + approve self-approve their own PO/Inbound/Transfer/Audit? Does assigned store/warehouse restrict **viewing** other sites or only **writing**? | **CONFIRMED (No Self-Approval + 3-Tier Hierarchy):** Strict 3 tiers: **Admin → Managers → Executors**. Executor work can be approved by Manager; Manager work can only be approved by Admin (or another Manager where permitted — exact peer-manager vs admin-only rule & DB `hierarchyLevel` schema field queued for approval). **Self-approval strictly blocked.** |
| **Q4** | `P05-T03`, `P05-T05`, `P05-T06`, `P05-T08` | **Item Classes, Bin Rules & Cost Lock:** Confirm categories for **coded `U-*` bikes** vs **qty-only spares/accessories** vs **non-stock services**; leaf-only vs parent fallback on Home Bin Rules; lock `/price-correction` & HSN/GST edits to finance/accountant permission? | **DEFERRED (Item Classes / Unit Coding):** Owner deferred item classes & unit coding until team begins using core app. **Home Bin Rules + Bin Creation:** Owner requested easier, zero-burden UI/UX (`Batch A UI simplified` with 1-tap bin presets, auto-code fill, plain-English rule preview, and Grouped-by-Bin cards). |
| **Q5** | `P06-T02`, `P06-T03`, `P06-T07`, `P07-T04..T06` | **PO → Zoho & Count-First Inbound:** Create Zoho PO on **Draft** or **Approval/Send** (and price source: `Product.costPrice` vs entered)? Keep in-app **SMTP** PO email or manual Gmail compose? Confirm **Count-first → Supervisor approves actual qty** inbound migration, shortage/extra closure rule, and mandatory arrival photo? | **CONFIRMED (Zoho SKU Matching Priority + Inbound Invoice Upload):** Zoho PO/Bill push MUST match existing Zoho items by **SKU** and push `item_id` instead of creating duplicate unlinked items/bills. `Upload Vendor Invoice` moves into `/inbound` workflow. Exact Books-vs-Inventory Zoho PO API behavior & count-first sequence queued for logic approval. |
| **Q6** | `P08-T02`, `P08-T04`, `P08-T06`, `P09-T05` | **Transfers & Audits:** Reserve transfer stock at **Creation**, **Approval**, or **Dispatch**? Confirm Challan vs Tax Invoice vs E-Way (>₹50k) rules; hold short/damaged transfer receipts for supervisor (instead of instant `LOST`); on mid-audit stock movement: **freeze bin**, **reconcile delta**, or **recount**? | **CONFIRMED (Supervisor Override + Screen Help Capture):** For supervisor-confirmation flows on Transfer & Audit, add a supervisor override button plus a compact **Help** button that captures a screenshot of the current screen and records an audio voice note of the operator's issue (backend upload-policy + `audio/*` & help-ticket schema queued for approval). |
| **Q7** | `P11-T01`, `P11-T05`, `P11-T08`, `P11-T10`, `P12-T01..T05` | **Outbound & Returns:** Auto-sync Zoho sales invoices every **20 min** or **30 min**? Direct **Godown → Customer** allowed or transfer to Store first? Incomplete accessory/charger packing **blocks** or **warns**? Confirm reverse-pickup/refund approver & quarantine bin rule. | **CONFIRMED:** Outbound deliveries **YES**; auto-sync Zoho sales invoices every **30 minutes** (requires explicit `CLAUDE.md` no-cron rule override approval); **Store-only dispatch** (Godown → Store transfer first, then Store delivers — no direct godown dispatch); incomplete accessory/charger packing triggers a **warning** (non-blocking). |
| **Q8** | `P14-T02..T08`, `P15-T01..T05` | **Finance & Integrity Fixes (with CA Deekshith):** Single vs separate Zoho orgs for **BCH** & **BCC**? Approve patching the 3 verified source bugs (`payments` vendor/CD cap, `95%` POS settlement match, Zoho receivable `balance` vs `total`)? Confirm 4-bank CSV/XLS formats (`ICICI`, `HDFC Hub`, `Centre HDFC`, `Dhanlaxmi`), Bajaj loan file, shift cash-close, Zoho payment push, and TDS scope. | **CONFIRMED (2 Zoho Orgs under 1 Zoho ID + Bug Fixes Open):** Owner confirmed **BCH** and **BCC** are two separate Zoho organizations under a single Zoho ID; 3 reproduced finance integrity bugs ready in functional-approval batch (`api/payments`, `95%` POS match, `zoho-receivable`). Exact org IDs per Store queued for confirmation. |
| **Q9** | `P16-T01..T09`, `P17-T01..T08` | **LMS & Workshop Service Boundaries:** Merge standalone `bch-service` (`22` routes), `training.bicyclecare.in`, and `bch-content-app` into `bike-inventory` or keep separate linked apps? Should workshop spare parts deduct store inventory? Confirm mechanic ₹100/10-jobs incentive rule & `INT04` meeting video link. | **CONFIRMED:** Keep `bch-service` and `bch-content-app` separate for now; integrate **Training** (`bch-sales-training` / LMS) inside **BCH Ops**. *(Also reopened `/team/attendance`: Owner requested deeper PetPooja on-time/late tracking for all 32 employees.)* |
| **Q10** | `P18-T03..T06`, `P19-T01..T03` | **Google Sheets, Tally & SSO:** Confirm Google Sheet tab layout per brand (one-way mirror on approval), Tally export vs import check mode, and whether cross-app login uses central SSO or separate app logins linked by employee ID. | **CONFIRMED (Google Sheets Inventory & Movement Sheet; Tally Open):** Keep Tally integration as open discussion. Build strong Google Sheet structure showing **current brand inventory + every process movement rate** (present-date scenario + reporting cross-check). (`gdrive` & `gsheets` accounts connected via `bharathcyclesdev@gmail.com`). |

---

## 3. Verified Codebase Hotspots & Confirmed Bugs (From Phase 01 Audit)

Claude MUST address these exact verified locations (do not guess or skip):

1. **Vendor Payments Integrity (`P14-T06` — `src/app/api/payments/route.ts` L60–113):**
   - `tx.vendorBill.findUnique({ where: { id: alloc.billId } })` **omits `bill.vendorId === data.vendorId`** (Vendor A payment can settle Vendor B bill).
   - `newPaidAmount = bill.paidAmount + alloc.amount + allocCd` can exceed `bill.amount` because L65 checks `alloc.amount > remaining + 0.01` without `allocCd`.
   - `data.amount` vs `sum(allocations)` is not reconciled — unallocated remainder is silently lost.
2. **POS Settlement 95% Auto-Match (`P15-T02` — `src/app/api/pos/settlement/[id]/match/route.ts` L67):**
   - `const allModesMatched = totalMatched >= settlement.grandTotal * 0.95;` marks `₹9,500 / ₹10,000` as `FULLY_MATCHED`, hiding `₹500` unexplained variance unless evidenced MDR/fees explain it.
3. **Zoho Receivable Balance Import & Customer Payment Ownership (`P15-T04`):**
   - `src/lib/customers/zoho-receivable.ts` L76–95 writes `amount: inv.total` with `paidAmount: 0` and puts `Balance: ₹${inv.balance}` only in `notes` (importing `₹4,000` balance as `₹10,000` unpaid).
   - `src/app/api/customer-payments/route.ts` L50 omits `invoice.customerId === data.customerId` check.
4. **PO Invoice-Upload Duplicate Bill Lookup (`P06-T06` — `src/app/api/purchase-orders/create-from-invoice/route.ts` L337–356):**
   - `/bills?bill_number=` lookup lacks `vendor_id` filter and total-mismatch validation; retry creates a second local PO before upserting `VendorBill`.
5. **Inbound Inverted Sequence (`P07-T04` — `src/app/api/inbound/[id]/route.ts` L163–185):**
   - Currently blocks receiving until `approvedAt` is set and rejects `qty !== lineItem.quantity` (`400`), posting stock on receive rather than `Needs counting -> Submit count snapshot (0 stock) -> Supervisor approves actual qty -> Post stock once`.
6. **Cost Price & Permission Leaks (`P03-T03`, `P05-T08`, `P14-T08`, `P18-T02`, `P19-T06`):**
   - `GET /api/stock/price-check/route.ts` & `/price-correction`: exposes `costPrice` and `lastBillPrice` to any `stock.view` holder without `cost_price.view`.
   - `GET /api/reports/stock-value/route.ts` & `src/app/(dashboard)/stock/_components/location-card.tsx` & `src/app/desktop/stock/page.tsx`: expose cost/valuation without `cost_price.view`.
   - `GET /api/accounts/tds/route.ts` & `GET /api/zoho/credit-notes/route.ts` & `/api/alerts/stock-outs/route.ts`: use `requireAuth()` only instead of module RBAC.
   - `GET /api/activity/route.ts`: checks `userCan(id, "team", "view")` while UI checks `canApprove("activity")`.
7. **Legacy `SerialItem` vs `InventoryUnit` Split (`P05-T06`, `P05-T07`):**
   - `/stock/[id]`, `/stock/[id]/serials`, `/stock/[id]/barcode`, and `src/components/scanner/scanner-panel.tsx` (`/api/serials/search`) still query legacy `SerialItem` instead of `InventoryUnit` (`U-*` codes).
8. **Staff LMS Client/API & Answer-Key Bugs (`P16-T02`, `P16-T03`, `P16-T07`):**
   - `module-client.tsx`, `quiz-player.tsx`, and `weekly-test-client.tsx` post to absent endpoints (`/modules/[id]/progress`, `/quiz-attempts`, `/weekly-tests`) or fail strict schema in `/api/staff-lms/progress`.
   - `quizzes/[id]/page.tsx` and `learning/[moduleId]/page.tsx` serialize `correct_index` to client props.
   - `staff-lms/practice/page.tsx` fabricates fallback score `85` when `/api/staff-lms/practice` fails; `learn-client.tsx` renders only `courses[0]`; stale pre-merge links (`/learn`, `/quizzes`, `/products`) break Back navigation.

---

## 4. Phased Build Sequence (8 Bounded PR Batches for Claude)

### Batch 1 — Shared Shell, Tokens, Login & RBAC Tightening (`P02` + `P03`)
- **Branch:** `feat/p02-p03-shell-and-rbac`
- **Scope:**
  - Apply `Q1` colour token decision across `src/components/ui/button.tsx`, `src/components/app-sidebar.tsx`, `src/components/bottom-nav.tsx`, `src/components/header.tsx`, and `src/components/ui/workbench.tsx`.
  - Remove `maximumScale: 1` in `src/app/layout.tsx` (`P02-T02`); wire persistent store/warehouse context into desktop top bar in `src/app/(dashboard)/layout.tsx`.
  - Add approved bicycle background + retry state to `src/app/login/page.tsx` (`P02-T03`, preserving exact access-code NextAuth flow).
  - Hide deferred `/team/attendance` and `/accounts/gst` CTAs on `/team` and `/accounts` unless reopened.
  - Close `cost_price.view` & RBAC leaks (`src/app/api/stock/price-check/route.ts`, `src/app/api/reports/stock-value/route.ts`, `location-card.tsx`, `/api/accounts/tds`, `/api/zoho/credit-notes`, `/api/activity`, `/api/alerts/stock-outs`) and apply `Q3` role-template, site-scope, and self-approval rules (`src/lib/rbac.ts`, `src/lib/approvals/actions/*`).
- **Verify:** `npm run build` + desktop/mobile check on `/login`, `/`, `/stock`, `/price-correction`, `/team`, `/profile` across Admin vs restricted Floor role.

### Batch 2 — Unified My Work, Approvals, Notifications & Catalog Foundations (`P04` + `P05`)
- **Branch:** `feat/p04-p05-my-work-and-catalog`
- **Scope:**
  - Unify `/` and `/work` per `Q2` (`src/app/(dashboard)/page.tsx`, `src/app/(dashboard)/work/page.tsx`, `src/app/api/work/queue/route.ts`): remove the `take: 3..5` / `slice(0, 12)` truncation, surface real `ErrorBanner` instead of `"All caught up"` on error, add urgent/due-today/waiting-on-others grouping, and wire `/approvals` (`src/lib/approvals/pending.ts`) + site-scoped notifications (`src/lib/rbac.ts` `usersWithPermission`).
  - Build **4 recognizable location cards** (`BCH Store`, `BCC Store`, `BCH Warehouse`, `BCC Warehouse`) with photo/fallback on `/stock` (`P05-T01`), surface `locationBreakdown` + condition splits on `/stock/[id]` (`P05-T02`), show uncoded `BinStock` in `BinsManager` drawer (`P05-T04`), and unify `/scanner`, `/stock/[id]/serials`, and `/stock/[id]/barcode` onto `InventoryUnit` (`U-*`) + `Q4` item-class rules (`P05-T06`, `P05-T07`).
- **Verify:** `npm run build` + unit/bin/store totals reconciliation across `/stock`, `/stock/by-bin`, `/stock/by-store`, `/bins`, and `/scanner`.

### Batch 3 — Purchasing, Replenishment & Count-First Inbound (`P06` + `P07`)
- **Branch:** `feat/p06-p07-po-and-inbound`
- **Scope:**
  - Show linked supplier invoice numbers (`"Not yet linked"` fallback) + invoice search on `/purchase-orders` (`P06-T01`); fix `create-from-invoice/route.ts` vendor/total/retry guards (`P06-T06`); implement `Q5` Zoho PO sync (`P06-T02`), PO → expected `InboundShipment` (`P06-T03`), per-store replenishment targets (`P06-T05`), and WhatsApp mark-sent confirmation (`P06-T07`).
  - Implement **Count-first Inbound** (`P07-T03..T07`): default `/inbound` queue to `Not approved` (remove `All`), store attribution on `InboundShipment`, durable `IgnoredInboundSource` + `Restore` (`P07-T02`), `Upload Vendor Invoice` deduped on `/inbound` (`P07-T01`), zero-stock count snapshot submission + versioned supervisor actual-qty approval (`Bill 10 / Count 8 -> +8 stock once, shortage 2 open`), atomic batch checked-items submit preserving `isRuleLocked` Home Bin Rules (`P07-T05`), and arrival/exception camera/upload photos (`P07-T06`).
- **Verify:** `npm run build` + fixture tests for `Bill 10 / Count 8`, extra count `12`, duplicate retry, Home Bin Rule lock, and Ignore/Restore.

### Batch 4 — Transfers, Stock Audit & Assembly (`P08` + `P09` + `P10`)
- **Branch:** `feat/p08-p09-p10-warehouse-flows`
- **Scope:**
  - **Transfers (`P08`):** 4-site photo `From → To` picker with blue destination state (`route-picker.tsx`), source-stock product search, `Q6` reservation lock, inline Create Bin drawer preserving draft (`P08-T03`), Zoho Challan/Invoice/E-Way download/print (`P08-T04`), unit barcode scan + vehicle photo on `DispatchSheet` & `ReceiveSheet` (`P08-T05`, `P08-T06`), supervisor hold instead of auto-`LOST` on short receipt, and destination dispatch notification (`P08-T07`).
  - **Stock Audit (`P09`):** Multi-bin assignment + pre-listing all stocked items in bin (`P09-T01`), item-class-aware counting (`P09-T02`), `AuditUnknownObservation` photo capture + resolver queue (`P09-T03`), mandatory adjustment reason + `Q3` self-approval guard (`P09-T04`), and `Q6` mid-count movement delta/freeze guard (`P09-T05`).
  - **Assembly (`P10`):** Supervisor reassign/unassign (`P10-T01`), object-storage upload + thumbnail viewer for completion photos (`P10-T02`), `VendorIssue` FK + duplicate guard + defect photo on hold (`P10-T03`), true IST `"Completed Today"` date filter (`my-queue-tab.tsx` `P10-T04`), and `syncBinStock` on assembly bin moves (`P10-T05`).
- **Verify:** `npm run build` + company-total conservation check across transfer dispatch/receive, audit variance apply, and assembly completion.

### Batch 5 — Outbound Deliveries, Prebooking, Returns & Second-Hand (`P11` + `P12`)
- **Branch:** `feat/p11-p12-outbound-and-returns`
- **Scope:**
  - `Q7` scheduled repeat-safe Zoho sales-invoice sync + sync health banner (`P11-T01`), unified stage chips (`Pending/Scheduled/Out/Delivered/Shipped/In transit`, `P11-T02`), line-level unavailable prebooking linked to single reorder demand (`P11-T03`), slot capacity server guard (`P11-T05`), walkout multi-line outward-once check (`P11-T06`), **handover-complete vs stock-reconciliation-open split** (`P11-T07`), delivery-linked warehouse transfer request (`P11-T08`), per-line packing check gate (`P11-T10`), and distinct Copy / Compose / Sent WhatsApp states (`P11-T11`).
  - Relational reverse-pickup/exchange state machine (`P12-T01`), exact Zoho sale → `SecondHandCycle` lock (`P12-T02`), Delivery/Service → `Complaint` link without requiring `U-*` (`P12-T03`), approved refund/credit separation (`P12-T04`), and quarantine bin hold for returned goods (`P12-T05`).
- **Verify:** `npm run build` + outward-once retry/concurrency checks across Walkout, Bangalore, Outstation, and Return/Quarantine.

### Batch 6 — Expenses, Vendor Finance, POS, 4-Bank & Receivables (`P13` + `P14` + `P15`)
- **Branch:** `feat/p13-p14-p15-finance-controls`
- **Scope:**
  - **Expenses (`P13`):** Owner-approved categories/departments, idempotency key on `POST /api/expenses`, and one-time cash-expense link to shift cash-close.
  - **Vendor Finance (`P14`):** Patch `POST /api/payments` (`P14-T06`: enforce `bill.vendorId === data.vendorId`, `alloc.amount + allocCd <= remaining`, explicit unallocated remainder), BCH vs BCC entity split across Accounts/Vendor Ledgers (`P14-T01..T03`), relational Zoho source-ID credit/debit notes (`P14-T04`), Zoho Books payment push (`P14-T05`), paid-date vs CD-window fix on `/reports/cd-summary` (`P14-T07`), and accountant-approved TDS register (`P14-T08`).
  - **POS, Bank & Receivables (`P15`):** Patch `pos/settlement/[id]/match/route.ts` L67 (`P15-T02`: remove `0.95` auto-match, model explicit MDR/fees), patch `zoho-receivable.ts` + `customer-payments/route.ts` (`P15-T04`: import `paidAmount = total - balance` and enforce `invoice.customerId === data.customerId`), shift counter cash-close (`P15-T01`), Bajaj/finance case tracker (`P15-T03`), 4-bank deduplicated statement parser + weekly sign-off (`P15-T05`), and unexplained-transaction suspense queue (`P15-T06`).
- **Verify:** `npm run build` + deterministic fixture tests for all historical finance cases (`Vendor A/B`, `100+20 CD`, `200 vs 50 alloc`, `9500/10000 EDC`, `4000/10000 receivable`).

### Batch 7 — Unified Staff LMS & Workshop Service Operations (`P16` + `P17`)
- **Branch:** `feat/p16-p17-lms-and-service`
- **Scope:**
  - **Staff LMS (`P16`):** Fix all client/API save paths (`/api/staff-lms/progress`, quiz attempts, weekly tests), strip `correct_index` from learner RSC payloads (`P16-T03`), remove fake `85` fallback score on `/staff-lms/practice` and `#1` empty rank (`P16-T07`), render all active courses (not just `courses[0]`, `P16-T04`), fix stale `/learn` & `/quizzes` Back links (`P16-T02`), enforce `requireFeature("staff_lms", ...)` on server pages & replace hardcoded `user.role !== "admin"` (`P16-T08`, `P16-T09`), and execute `Q9` cross-app Academy/Workbook integration.
  - **Workshop Service (`P17`):** Add `storeId` scoping + walk-in phone handling on `ServiceJob` (`P17-T02`), enforce own-mechanic scope on `GET /api/services/jobs` (`P17-T03`), apply `Q9` spare-parts stock rule (`P17-T04`), replace sequential `BCH-0001` public review tokens with unguessable tokens (`P17-T06`), replace hardcoded `SERVICE_MECHANIC` & UTC midnight in `/api/services/incentives` (`P17-T07`), and bring `/services/billing`, `/services/assembly`, and `/service-revenue` onto Stitch `WorkbenchHeader` UI (`P17-T05`, `P17-T08`).
- **Verify:** `npm run build` + phone/web check across `/staff-lms/*` (zero answer-key leak in HTML/network) and `/services/*`.

### Batch 8 — Reports, Google Sheets, Cross-App Settings & Release Gate (`P18` + `P19` + `P20`)
- **Branch:** `feat/p18-p19-p20-reports-and-release`
- **Scope:**
  - 5-dimension filters (`site/floor/bin/brand/category`) + filtered Excel/PDF `ExportButton` across all `/reports/*` (`P18-T01`, `P18-T02`), fix `/api/reports/purchase` (`VendorBill` vs `0`-total `PurchaseOrder`, `P18-T07`), implement `Q10` one-way idempotent Google Sheets review mirror (`P18-T06`), and shortage-to-tomorrow's-work generator (`P18-T05`).
  - Replace raw `fetch()` with `apiTry` on `/settings/integrations` (`P19-T04`), implement `Q8/Q10` multi-org Zoho / Tally / People & Access contracts (`P19-T01..T03`), redirect or upgrade remaining `/desktop/*` placeholders (`P20-T01`), write accurate `.deploy-sha` on VPS deploy scripts (`P20-T04`), and run the full `AT01–AT20` acceptance & concurrency suite on staging (`P20-T02..T05`).
- **Verify:** `npm run build` + `AT01–AT20` pass report + final `Phase-Tracker.md` closeout for Owner sign-off.
