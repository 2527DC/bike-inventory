# Zoho/Zakya Category-Prefixed SKUs (`{CAT}-{SKU}`) & End-to-End Serial Barcode Sync (`{CAT}-{SKU}-{N}`)

Status: pending approval — 3 Dec 2026
Branch: **`feat/0312-zoho-serial-barcode-sync`** (stacks cleanly on `feat/0212-scan-first-stock-audit`)

---

## 0. Requirement

### 0.1 The owner's words, verbatim (2–3 Dec 2026)

> and use zoho api check the serial number we need to create for the all stock we have now so how we can do it using that serial number we will track the so st the inward we will get the serial number from the zoho for the product
>
> Can we also change the SKU number for all the active SKUs inside the system using the API key? If yes then I want to change it along with the category so that it becomes easier for us to search a particular category along with their SKU code.
>
> 1: Test SKU 2282 now as C20-2282 with serial C20-2282-1 ({CAT}-{OLD_SKU} & {CAT}-{OLD_SKU}-{N})
> Regenerate [fresh {CAT}-{SKU}-{N} serials for all in-stock items]
> This push a Google sheet, I'll fill it with the help of ranjitha.
> check and in sheet alot unwated product was there instesad of cycle ecycele and all remove that from sheet
>
> 4 Quick Questions answer
> 1 Cycles / E-Bikes / Ride-ons
> 2 replace
> 3 stock transfer is the internal work of business not Joe [Zoho].
> 4 at billing time the user will scan the serial number of the barcode and will get automatically updated in the bill.

### 0.2 Restated as requirements (`R1–R10`)

| # | Requirement | Part |
|---|---|---|
| **R1** | Push finalized categories from the cleaned Google Sheet (`512` cycle/ride-on items) into Zoho/Zakya, and mark the `50` store-renovation/hardware/IT expense items `inactive`. | A |
| **R2** | Rename all active Zoho/Zakya SKUs to **`{CAT}-{OLD_SKU}`** (e.g., `C20-2282`, `C29MS-5068`, `SPR-8989`, `ACC-6972`) so staff can filter by category prefix (`C20-`) while still finding items by legacy number (`2282`). | A |
| **R3** | **Only Cycles, E-Bikes, Electric Scooters, and Ride-ons** (`12`–`29 MS`, `700C`–`700C MS`, `E CYCLE`, `ELECTRIC SCOOTER`, `TRI CYCLE`, `MINI CAR`, `BIKE`, `old / refurbished cycles`, ride-on `TOYS`) get serial tracking (`track_serial_number: true`). `SPARES`, `Accessories`, `GOGGLES`, `PACKING MATIRIAL`, and `service` stay quantity-only (`Serialize = NO`). | A |
| **R4** | Regenerate fresh **`{CAT}-{SKU}-{N}`** serial numbers (e.g. `C20-2282-1`, `C29MS-5068-1`) for all in-stock serialized items in Zakya/Zoho with `₹0` net inventory valuation impact, after saving a full JSON/CSV backup snapshot. | A |
| **R5** | **Replace `U-000101` completely:** `{CAT}-{SKU}-{N}` becomes the **single barcode** (`InventoryUnit.unitCode`) printed on cycle stickers and scanned everywhere in Zakya POS and BCH OPS. Spares/accessories never create `InventoryUnit` rows. | B |
| **R6** | Sync active Zoho/Zakya categories, `{CAT}-{SKU}` products, location mappings (`zohoLocationId` on `Warehouse`), and active `{CAT}-{SKU}-{N}` serial numbers into BCH OPS (`Product`, `StockLevel`, `InventoryUnit`). | B |
| **R7** | **Inward (`Zoho/Zakya Purchase Bill → BCH OPS /inbound`):** Pull `line_items[].serial_numbers` and `location_id` from Zoho/Zakya Bills (`ZakyaClient` + `BooksClient`), store them on `InboundLineItem.serialNumbers`, and create `InventoryUnit` rows using those exact Zoho serials on receive (ready for sticker printing & bin putaway scan). | C |
| **R8** | **Stock Transfer (`ST` — 100% Internal to BCH OPS):** Keep `/transfers` strictly internal inside BCH OPS (no Zoho `transferorders` calls), scanning `{CAT}-{SKU}-{N}` barcodes to move units between Godown and Showroom Floor bins. | C |
| **R9** | **Sales Outward / Billing (`Zakya POS Scan → Zoho/Zakya Invoice → BCH OPS /deliveries`):** Cashier scans `{CAT}-{SKU}-{N}` at billing in Zakya POS so Zakya attaches `serial_numbers` on the bill/invoice automatically; when BCH OPS imports the Invoice, it reads `line_items[].serial_numbers`, auto-links those exact `InventoryUnit`s + their current Bin onto the `Delivery`, and retires them as `DELIVERED` / `SOLD` on dispatch/walkout. | D |
| **R10** | **Stock Audit (`/stock-audit`):** Scan `BIN:*` rack barcode + `{CAT}-{SKU}-{N}` cycle stickers to verify counts, enforce Bin Rules, and assign/confirm each Zoho serial's physical bin. | D |

---

## 1. Questions and clarifications — all resolved

| # | Question | Decision |
|---|---|---|
| Q1 | Which products get serial numbers? | **Cycles / E-Bikes / Ride-ons only** (`SPARES` & `Accessories` stay quantity-only). |
| Q2 | Keep `U-000101` alongside Zoho serial or replace it? | **Replace `U-*`** — `{CAT}-{SKU}-{N}` is the single barcode everywhere. |
| Q3 | Stock Transfer (`ST`) in Zoho or internal to BCH OPS? | **100% internal to BCH OPS** (never pushed/pulled with Zoho). |
| Q4 | How are serials captured on Sales Bills? | **Scanned at billing in Zakya POS** (auto-populated on Zoho/Zakya Invoice, then pulled into BCH OPS `/deliveries`). |
| Q5 | Existing floor serials (`5068-11`) — keep or regenerate? | **Regenerate** fresh `{CAT}-{SKU}-{N}` serials for all in-stock serialized items and re-sticker the floor. |

---

## 2. How it works today (and why it drifts)

1. **Zakya vs Zoho Inventory API:** Live probing proved `Bharath Cycle Hub` (`60025709765`) enforces serial tracking on **`ZakyaClient` (`https://api.zakya.in/inventory/v1`)** (`ZohoBooks` / `ZohoInventory` return plan gate `9210` on serial edits, and Zakya returns `2070` when enabling serials on an item with prior non-serialized transactions — solved cleanly on test SKU **`C20-2282` / `C20-2282-1`** via atomic `OLD-{SKU}` archive + recreate).
2. **Inward (`src/app/api/zoho/pull-review/approve/route.ts` & `src/app/api/inbound/[id]/route.ts`):**
   - `approve/route.ts:202` drops `line_items[].serial_numbers` and `location_id`.
   - `inbound/[id]/route.ts:321` calls `createUnits()`, which mints `U-000087` via `nextUnitCodes()` for *every* product (including spares!).
3. **Outward (`src/lib/deliveries/zoho-invoice.ts` & `src/app/api/deliveries/`):**
   - `deliveryFieldsFromInvoiceDetail()` (`zoho-invoice.ts:114`) strips `serial_numbers` from imported Zoho/Zakya invoice lines, so dispatch cannot see which exact serial was billed at Zakya POS or which Bin holds it.
4. **Hardcoded `U-*` assumptions:**
   - `src/app/(dashboard)/deliveries/[id]/_components/flag-section.tsx:76` matches `/U-\d{6}/i` only, and scanner placeholders in `scan-first-audit-flow.tsx` say `"Scan U-* box..."`.

---

## 3. The build

### 3.1 Additive Database Migration (`prisma/schema.prisma`)
1. `Warehouse`: add optional `zohoLocationId String? @unique @map("zoho_location_id")`.
2. `Category`: add `trackSerials Boolean @default(false) @map("track_serials")` + `skuPrefix String? @map("sku_prefix")`.
3. `InboundLineItem`: add `serialNumbers String[] @default([]) @map("serial_numbers")`.

### 3.2 Files to Create / Modify
- `scripts/zoho/push-sheet-categories.mjs`
- `scripts/zoho/migrate-skus-and-serials.mjs`
- `scripts/zoho/sync-catalog-and-serials-to-db.mjs`
- `src/lib/units/create.ts` & `src/lib/sequence.ts`
- `src/lib/integrations/base.ts` & `src/lib/integrations/endpoints.ts`
- `src/app/api/zoho/pull-review/approve/route.ts`
- `src/app/api/inbound/[id]/route.ts`
- `src/lib/deliveries/zoho-invoice.ts` & `src/app/api/deliveries/import-zoho/route.ts`
- `src/lib/units/lifecycle.ts`
- `src/app/(dashboard)/deliveries/[id]/_components/flag-section.tsx` & `src/app/(dashboard)/stock-audit/[id]/_components/scan-first-audit-flow.tsx`

---

## 4. Verification

1. Dry-run & full JSON backup before running Zakya catalog batch.
2. `npx prisma migrate deploy`, `npx tsc --noEmit`, and `npm run build` (`exit code 0`).
3. Browser verification on `http://localhost:3000` across `/stock`, `/units/labels`, `/inbound`, `/transfers`, `/deliveries`, and `/stock-audit`.

---

## 5. Out of scope

- Pushing or pulling Stock Transfers (`transferorders`) with Zoho/Zakya (`R8` — Stock Transfers remain 100% internal to BCH OPS).
- Serializing `SPARES`, `Accessories`, `GOGGLES`, `PACKING MATIRIAL`, or `service` items (`R3`).
- Modifying historical closed Zoho bills/invoices.
