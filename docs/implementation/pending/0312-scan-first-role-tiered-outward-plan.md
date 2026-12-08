# Scan-First, Bin-Aware & Role-Tiered Outward (`/deliveries`) + 2-Tab Scan-Verified Stock Transfer (`/transfers`)

Status: approved — 3 Dec 2026
Branch: **`feat/0212-scan-first-stock-audit`**

---

## 0. Requirement

### 0.1 The owner's & team's words, verbatim (3 Dec 2026)

> untill Sir, reply: let's redesign the outward, how it's working, and the UI works also.
>
> A1: (Recommended) Strict Match + Manager Override — warn ("Billed C29MS-5068-1 in Bin A1!"), block floor staff, allow Manager to approve a swap if needed
> A2: (Recommended) Scan at Gate/Handover — quick 2-second scan in BCH OPS confirms the physical cycle leaving the store matches the bill & deducts its Bin
> A3: (Recommended) Yes — Role-Tiered Outward Hub (Floor/Dispatch Exec mobile pick & van view vs Manager sign-off/slot/ST hub vs Admin overview)
> A4: (Recommended) Require Assembled by default, with an explicit "Sealed Box-Piece Sale" toggle when selling an unbuilt carton
>
> Voice note (Sir, 3 Dec 2026 16:11 IST):
> "Bhai aur kya hai, agar apan sirf box hi deliver kar rahe hain, toh we must be able to track ke apan box hi deliver kar rahe hain — unassembled hi deliver kar rahe hain. Woh ek aap add kar lo, baaki sab aapka jo recommended option hai wahi sahi hai."
>
> Stock Transfer redesign (3 Dec 2026 17:33–17:47 IST):
> "I think it should create the transfer request in the godown manager so they should know that this product needs to be transferred. The godown manager will do the transfer outward for that particular product and it will be done.
> The transfer will be so that the godown person can only do inward and outward for that particular warehouse only and the hub person needs to take inward and outward transfer. It is basically a transfer and whatever two-step verification. They need to scan the particular cycle, one outdoing, and scan at the inward."
> "If you are having trouble as a manager, if one cycle is missing, the person taking it should be better allocated to the manager level. We cannot validate a missing cycle if that is out by the Godown, where that cycle is missing. The manager can do it and we can process whatever cycle we had got."

### 0.2 Restated as requirements (`R1–R11`)

| # | Requirement | Part |
|---|---|---|
| **R1** | **3 Role-Tiered Outward Dashboards (`/deliveries`):** Dynamically adapt `/deliveries` by DB permissions + `Role.hierarchyLevel` (never role names):<br>• **Tier 1 (`Admin` — `deliveries.approve` & `hierarchyLevel <= 1`):** Network KPIs, `₹` outward value/balance (gated by `receivables.view` / `accounts.view`), Zoho/Zakya Fetch, Box-Piece vs Assembled tracking, Returns & E-Way compliance.<br>• **Tier 2 (`Manager` — `deliveries.approve` & `hierarchyLevel > 1`):** Operational Sign-Off queue, **Serial Swap Override approvals**, Godown-to-Floor ST triggers, BLR 10/day Slot load, and Outstation E-Way/AWB control.<br>• **Tier 3 (`Outward / Dispatch Exec` — `deliveries.view` without `deliveries.approve`):** Zero-clutter Mobile PWA execution queue (`Walk-Out Gate Scan`, `Pick & Pack`, `My Tempo Van Route`, `Outstation Pack`) with sticky bottom CTAs and zero buried forms. | A |
| **R2** | **Import & Lock Billed Serials + Bin Display:** Preserve `line_items[].serial_numbers` on Zakya/Zoho invoice import (`trigger-pull/approve`, `search-zoho` & `import-zoho`, preferring `ZakyaClient` first so POS serials are never missed), lock those exact `InventoryUnit`s (`reservedForDeliveryId = delivery.id`), and display **`📍 Bin <CODE> (Floor)` + `Serial`** on every order card, table row, and handover screen. | B |
| **R3** | **Scan-First Gate / Handover Verification (Replaces Double Manual Checklists):** Replace duplicate ephemeral checkboxes in `LineItemsCard` + `HandoverChecklist` with one **Scan-First Pick & Handover** flow (camera + handheld scanner input) across **Store Walk-Out**, **BLR Dispatch**, and **Outstation Pack**. Spares/Accessories (`trackSerials = false`) show `📍 Bin` + 1-tap `Qty Checked ✓`. | C |
| **R4** | **Strict Serial Match + Manager Swap Override:** Scanning a serial different from the Zakya-billed serial **warns & blocks floor staff** naming the true billed serial and its Bin, while letting a user with `deliveries.approve` authorize & audit-log a controlled unit swap (`POST /api/deliveries/[id]/scan-unit` with `managerOverride: true`). | C |
| **R5** | **Store Walk-Out Gate Scan:** Counter/gate staff scan the cycle's `{CAT}-{SKU}-{N}` (or `U-*`) barcode on `/deliveries/[id]/walkout` to confirm the physical cycle leaving the door matches the bill, record `BinMovementLog`, and mark that exact unit `SOLD`. | C |
| **R6** | **Durable Box-Piece (Unassembled) Delivery Tracking (Sir's Voice Note):**<br>• By default, outward handover requires serialized cycles to be `ASSEMBLED` (or `nonAssemblable`).<br>• Staff can explicitly mark a unit/line as **`📦 Box-Piece Delivery (Unassembled)`** when delivering a sealed carton.<br>• Persist **`InventoryUnit.soldAsBoxPiece = true`** and **`Delivery.hasBoxPiece = true`** (plus per-unit record on `DeliveryUnitScan`), display **`📦 Box Piece (Unassembled)`** vs **`🔧 Assembled`** badges across `/deliveries`, `/deliveries/[id]`, `/stock/[id]/serials`, and `/complaints`, and expose a **`📦 Box-Piece` filter chip** on `/deliveries`. | D |
| **R7** | **Bin-Aware `Find Stock` & Sales Returns:** Show source Godown Bin codes on `Find Stock`, and support selecting a destination Floor Bin (`syncBinStock` + `BinMovementLog`) when recording a `RESTOCK_TO_FLOOR` Sales Return. | B |
| **R8** | **Single Clean Outstation Stepper & Close Approval Bypass:**<br>• Replace Outstation's `window.prompt()` tracking input with an inline courier/AWB input.<br>• Remove the `SCHEDULED → DELIVERED` shortcut on BLR Local orders so `deliveries.approve` and `floorShortForDispatch` (including `PACKED → SHIPPED`) cannot be bypassed. | E |
| **R9** | **Fix Date Filter, Remove Dev Test Button & Unify Serials/Desktop Views:** Wire `dateFrom`/`dateTo` + `hasBoxPiece` in `GET /api/deliveries`, remove `+ Mixed-Class Lines (INV-089)` in `outward-compliance-card.tsx`, surface real `InventoryUnit` rows in `/api/serials` + `/stock/[id]/serials`, and add desktop table support on `/deliveries/{walkout,blr,outstation}`. | E |
| **R10** | **2-Tab Warehouse-Scoped Direct Scan Stock Transfer (`/transfers`):**<br>• Strip the mandatory `PENDING → APPROVED` block AND remove the mandatory `!order.docUrl` Delivery Challan / Tax Invoice PDF upload block (`dispatch/route.ts:110` & `transfers/new/page.tsx:207`).<br>• Replace the 8 status filter pills on `/transfers` with **2 primary warehouse-scoped tabs: `↗ Transfer Outward` and `↙ Transfer Inward` (`Take In`)**.<br>• **Step 1 (`↗ Transfer Outward`):** Source warehouse staff (e.g. Godown) scan each cycle barcode going out (`C26SS-7511-1`, etc.) and tap **`Send Transfer Outward`** directly (`IN_TRANSIT`) — immediately appearing in the destination warehouse's **`↙ Transfer Inward`** queue.<br>• **Step 2 (`↙ Transfer Inward` / `Take In`):** Destination staff (e.g. Hub) tap **`Take In`** → see every dispatched Cycle ID → scan each arriving cycle barcode so **each matched Cycle ID highlights bright GREEN (`MATCHED ✓`)** → tap **`Confirm Take In`** to move stock into Hub and auto-reserve any linked Customer Order (`deliveryId`). | F |
| **R11** | **Manager Escalation for Missing Cycle on `Take In`:**<br>• If all `N/N` dispatched cycles are scanned green, any destination staff (`transfers.edit`) confirms `Take In` directly.<br>• If `1+` cycles are missing (`< N` arrived), floor/hub staff **cannot** finalize the short receipt themselves — they tap **`Escalate Missing Cycle to Manager`** (`missingEscalatedAt`, `missingEscalationNote`).<br>• A **Manager (`transfers.approve`)** can validate & process the partial `Take In` so the **arrived cycles (`takeInScannedAt != null`) immediately enter Hub stock** for processing/delivery while the un-scanned missing cycle(s) are audited as `[TRANSIT SHORTFALL]` / `LOST`. | F |

---

## 1. Questions and clarifications — all resolved

| # | Question | Decision |
|---|---|---|
| Q1 | Serial mismatch at handover (`-2` scanned instead of billed `-1`)? | **Strict Match + Manager Override** (`deliveries.approve` required to swap). |
| Q2 | Store Walk-Out — scan at gate or 1-tap trust POS? | **Scan at Gate / Handover** (2s scan verifies physical cycle & deducts Bin). |
| Q3 | Role-tiered `/deliveries` dashboard? | **Yes — 3 Role Tiers** (`Admin`, `Manager`, `Outward/Dispatch Exec`). |
| Q4 | Unbuilt (Box-Piece) cycles at outward? | **Require Assembled by default + explicit `Box-Piece (Unassembled)` mode with full DB tracking & reporting** (Sir's voice note). |
| Q5 | Stock transfer workflow & missing cycle at `Take In`? | **Direct 2-Tab (`Transfer Outward` / `Transfer Inward`), no PDF Challan/Approval gate, two-step barcode scan with green Cycle ID highlight; missing cycle escalates to Manager (`transfers.approve`), who processes arrived cycles immediately.** |

---

## 2. How it works today (files read & verified)

- `src/lib/transfers/transitions.ts:32` & `src/app/api/transfer-orders/[id]/dispatch/route.ts:110-130` — forces `PENDING → APPROVED → IN_TRANSIT` and refuses dispatch without `order.docUrl`.
- `src/app/(dashboard)/transfers/new/page.tsx:207` — disables submit unless a PDF/image file is uploaded.
- `src/app/api/transfer-orders/[id]/receive/route.ts:19-30,240-250` — accepts manual `{ itemId, receivedQty }` with zero Cycle ID scan verification, guesses arrived units via `list.splice(0, received)`, and allows any `transfers.edit` clerk to write off missing cycles without Manager sign-off.
- `src/lib/deliveries/zoho-invoice.ts:114`, `search-zoho/route.ts:55`, `import-zoho/route.ts:46` — strips `serial_numbers` and queries `BooksClient` before `ZakyaClient`.
- `src/lib/units/lifecycle.ts:224-263` (`sellDeliveryUnits`) — picks arbitrary FIFO floor units instead of scanned units, tracks no `soldAsBoxPiece`, and writes no `BinMovementLog`.
- `src/app/api/deliveries/route.ts:52-86` — ignores `dateFrom`, `dateTo`, and `hasBoxPiece`.
- `src/app/api/deliveries/[id]/route.ts:229,290` — allows `SCHEDULED → DELIVERED` (skipping `deliveries.approve`) and skips `floorShortForDispatch` on `SHIPPED`.
- `src/app/api/serials/route.ts:24` — queries dormant `SerialItem` instead of `InventoryUnit`, hiding real cycle serials on `/stock/[id]/serials`.

---

## 3. The build

### 3.1 Additive Prisma Migration (`prisma/migrations/20261203175500_outward_boxpiece_and_scan_transfers/migration.sql`)
1. `InventoryUnit`: `soldAsBoxPiece Boolean @default(false) @map("sold_as_box_piece")`.
2. `Delivery`: `hasBoxPiece Boolean @default(false) @map("has_box_piece")`, `serialVerifiedAt DateTime? @map("serial_verified_at")`, `serialVerifiedById String? @map("serial_verified_by_id")`, `@@index([hasBoxPiece])`.
3. `DeliveryUnitScan` (`delivery_unit_scans`): `id`, `deliveryId`, `unitId`, `productId`, `sku`, `quantity`, `billedSerial`, `scannedSerial`, `fromBinId`, `isBoxPiece`, `swappedByManagerId`, `swapReason`, `scannedById`, `scannedAt`.
4. `TransferOrder`: `missingEscalatedAt DateTime? @map("missing_escalated_at")`, `missingEscalatedById String? @map("missing_escalated_by_id")`, `missingEscalationNote String? @map("missing_escalation_note")`.
5. `TransferOrderUnit`: `takeInScannedAt DateTime? @map("take_in_scanned_at")`, `takeInScannedById String? @map("take_in_scanned_by_id")`, `receivedBinId String? @map("received_bin_id")`, `@@index([unitId])`.

### 3.2 Stock Transfer Backend & UI (`Part F`)
1. `src/lib/transfers/transitions.ts` & `src/lib/transfers/actions.ts` — Allow `PENDING → IN_TRANSIT` directly and drop `documentSatisfied` gate.
2. `src/app/api/transfer-orders/route.ts` & `src/app/api/transfer-orders/[id]/route.ts` — Support `?direction=outward|inward` warehouse-scoped filtering, return user's active warehouse context + dispatched `units[]` (with `unitCode`, `product`, `takeInScannedAt`, `receivedAt`) + missing-cycle escalation state.
3. `src/app/api/transfer-orders/[id]/dispatch/route.ts` — Accept `PENDING` or `APPROVED`, drop `!order.docUrl` refusal, accept scanned `unitCodes: string[]` (validating each scanned barcode belongs to the source warehouse & transfer products, or picking units if uncoded), and mark them `IN_TRANSIT`.
4. `src/app/api/transfer-orders/[id]/scan-in/route.ts` *(new)* — Scans arriving Cycle IDs during Hub `Take In` (`takeInScannedAt = now()`, turning that Cycle ID bright GREEN) and supports `action: "escalate_missing"` when a cycle did not arrive on the Tempo.
5. `src/app/api/transfer-orders/[id]/receive/route.ts` — Enforces full `N/N` scan match for regular staff (`transfers.edit`), requires Manager (`transfers.approve`) + reason when `< N` arrived, moves ONLY the exact `takeInScannedAt != null` units into Hub, retires un-scanned units as `LOST`, and auto-holds linked `Delivery` stock.
6. `src/app/(dashboard)/transfers/page.tsx`, `[id]/page.tsx`, `new/page.tsx` — Rebuilt around **`↗ Transfer Outward`** & **`↙ Transfer Inward (Take In)`** with live camera + gun barcode scanning, bright GREEN Cycle ID match rows, direct creation without mandatory PDF upload, and Manager Missing-Cycle Escalation / Partial Process controls.

### 3.3 Outward Backend & UI (`Parts A–E`)
1. `src/app/api/deliveries/dashboard/route.ts` *(new)* — 3-Tier Role-Based Outward Hub payload (`admin` / `manager` / `executor`) with live Bin + Serial + Build/Box badges and `₹` gating.
2. `src/app/api/deliveries/[id]/scan-unit/route.ts` *(new)* — Strict serial match + Manager swap override (`deliveries.approve`) + Assembled-by-default / explicit `isBoxPiece` carton toggle.
3. `src/lib/deliveries/zoho-invoice.ts`, `search-zoho/route.ts`, `import-zoho/route.ts`, `pull-review/approve/route.ts` — Prefer `getZakya() ?? getBooks()`, preserve `serialNumbers: string[]` on `lineItems`, and auto-reserve billed `InventoryUnit`s on import.
4. `src/lib/units/lifecycle.ts` & `src/app/api/deliveries/[id]/route.ts` — Sell exact `DeliveryUnitScan` units (stamping `soldAsBoxPiece` + `BinMovementLog`), enforce `serialVerifiedAt` when serialized units exist on the floor, close `SCHEDULED → DELIVERED`, and check `floorShortForDispatch` on `SHIPPED`.
5. `src/app/api/deliveries/route.ts`, `find-stock/route.ts`, `outward-ops/route.ts`, `src/app/api/serials/route.ts`, `src/app/api/serials/search/route.ts`, `src/app/api/complaints/{route,lookup/route}.ts` — Wire `dateFrom`/`dateTo`/`hasBoxPiece`, include source bins on `Find Stock`, Floor bin on `RESTOCK_TO_FLOOR`, remove `add_mixed_class_lines`, and expose `InventoryUnit` + `soldAsBoxPiece`.
6. `src/app/(dashboard)/deliveries/page.tsx`, `_components/scan-handover-card.tsx` *(new)*, `_components/delivery-detail.tsx`, `[id]/walkout/page.tsx`, `[id]/_components/detail-actions.tsx`, `[id]/_components/outward-compliance-card.tsx`, `_components/delivery-list-view.tsx`, `stock/[id]/serials/page.tsx`, `complaints/page.tsx` — Role-tiered Outward Hub, Scan-First Gate/Handover card with Box-Piece toggle, mobile action-first layout, inline AWB input (no `prompt()`), and Box-Piece badges everywhere.

---

## 4. Verification

1. `npx prisma migrate deploy`, `npx next typegen`, `npx tsc --noEmit` (`0` errors), ESLint (`0` errors), and `npm run build` (`exit code 0`).
2. Codebase rule check: zero `console.log`, zero raw `fetch`, zero role-name comparisons, zero `window.prompt()`.
3. Live Browser Verification on `http://localhost:3000` across `/deliveries` and `/transfers`:
   - Verify 2-Tab Stock Transfer (`↗ Transfer Outward` scan-out → `↙ Transfer Inward / Take In` green Cycle ID highlight → missing cycle Manager escalation & partial process).
   - Verify 3 Role Tiers on `/deliveries` (`ADMIN123`, `MANAGER123`, `AUDIT123`), Store Walk-Out Gate Scan, Strict Serial Mismatch + Manager Override, and **Box-Piece (Unassembled)** tracking across `/deliveries` and `/stock/[id]/serials`.

---

## 5. Out of scope

- Pushing outbound status or internal stock transfers back to Zoho/Zakya APIs.
- Changing the customer-facing `/fill/[token]` 10/day Bangalore slot rules.
