# Rebuild Stock Audit — Scan-First Multi-Bin Flow, Bin-Rule Validation & Post-Audit Move Queue

Status: in-progress
Branch: **`feat/0212-scan-first-stock-audit`** — created off `feat/part-b-batch-1-core-guards` (`f376d7c`); never committed or pushed to `main`.

---

## 0. Requirement

### 0.1 Owner's words, verbatim (2 Dec 2026)

> now i want to rebuild the stock audit the flow im planning is like the user will go and he will start to stock audit so he scan the bin scanner scanning that the bin is set which he will do the audit in backend after scanning the bin scanner info of what is bin number which product will belong in that audit will get match with the database and after then he will just scan all the product keep in that bin and move if any product form some another bin is there it should show it doesnt belong here and show where this belong
>
> image should be PWB or moblie level
>
> the flow is correct but improve the UI UX for step and and for step if he find the wrong prodcut how he move forward for work because at time he wont make the chnages after the stock audit he will do
>
> and i think the submit should of whole audit not single bin correct
> and this bin it should be fix like the bin is of all box with bin rule the barcode of the product should vaild the rule of the bin also

Owner's 4 clarifications (2 Dec 2026):
- **Q1 (Bin rule validation):** *"it should just vailded the bin rule which is set at setting level the box barcode should vaild the bin rule simple dont added anything what ever is rule for bin the box should vaild it"*
- **Q2 (Whole-audit scope):** *"Strictly every active bin in the Warehouse every time"*
- **Q3 (Post-audit moves):** *"Right after the worker submits the Whole Audit so they can physically put misplaced items back in their Home Bins"*
- **Q4 (SKU barcodes & rack labels):** *"1 SKU scan = +1 count (with quick qty input for bulk spares) + add Print Bin Barcode labels"*

### 0.2 Restated as requirements

1. **R1 — Whole-Warehouse Audit Scope:** Creating a Stock Audit for a Warehouse automatically includes every active bin in that Warehouse (`StockCountBin` rows). Submitting the audit is blocked until every bin in that Warehouse has been scanned and saved.
2. **R2 — Step 1: Scan Bin Barcode to Lock Active Bin:** On the Mobile PWA (`/stock-audit/[id]`), the worker scans a physical rack barcode (`BIN:<CODE>` or `<CODE>`). The backend verifies the bin belongs to the audit's Warehouse, loads the bin's configured `HomeBinRule`(s) + `nonAssemblable` flag and expected items, and locks that bin as the active scanning bin.
3. **R3 — Step 2: Continuous Product Barcode Scanning:** With live camera scanning (plus torch & manual code fallback), scanning a `U-*` unit code verifies that exact unit (`+1`, preventing duplicate `U-*` scans); scanning a product `SKU` barcode increments `+1` (with an optional quick quantity input for bulk spares/accessories).
4. **R4 — Step 3: Validate Existing Bin Rule on Every Scan:** Every scanned barcode is checked against the existing Bin Rules configured in Settings (`/bins`) (`src/lib/bins/rule-match.ts` `HomeBinRule` + `Bin.nonAssemblable`). Do not add new condition columns to `Bin`.
5. **R5 — Zero-Friction Wrong-Bin Deferral:** When a scanned item violates the active bin's rule or belongs to another bin, show an alert naming where it was found and its true Home Bin, automatically queue it into `StockCountMisplacedItem`, and let the worker tap `Got It — Continue Scanning →` (plus `Undo scan`) without stopping to move the item during the audit.
6. **R6 — Save Per Bin → Submit Whole Audit:** Completing a bin (`Save Bin & Scan Next Bin →`, after confirming zero on any remaining uncounted lines in that bin) marks that bin `SAVED`. Once all `N / N` bins are `SAVED`, `Submit Whole Audit for Supervisor Review` unlocks.
7. **R7 — Step 4: Post-Audit Move Tasks:** Immediately upon submitting the Whole Audit (`COMPLETED`), the Post-Audit Move Tasks queue unlocks so the worker picks up each queued misplaced item and scans its Home Bin barcode to confirm physical relocation (`BinMovementLog` + `syncBinStock`).
8. **R8 — Supervisor Whole-Audit Review & Stock Apply:** `/stock-audit/[id]/review` displays per-bin variances alongside Misplaced Items (`QUEUED` vs `MOVED`), enforces self-approval & `assertApprovalHierarchy`, and applies bin-by-bin stock corrections via `applyBinCountLine` without falsely writing off units tracked as misplaced/relocated.
9. **R9 — Print Bin Barcode Labels:** Add printable Bin Barcode labels (`BIN:<CODE>`, Warehouse, Floor/Zone, and Rule summary) on `/bins` and `/stock-audit`.

---

## 1. Questions and clarifications

| # | Question | Confirmed Answer | Date |
|---|---|---|---|
| **Q1** | Add new Boxed/Assembled rule column on `Bin` or validate existing settings rule? | Validate **only** the existing Bin Rule configured at settings level (`HomeBinRule` + `Bin.nonAssemblable`). | 2 Dec 2026 |
| **Q2** | Which bins belong to one Whole Audit? | **Strictly every active bin in the Warehouse every time.** | 2 Dec 2026 |
| **Q3** | When do Post-Audit Move Tasks unlock? | **Immediately after the worker submits the Whole Audit (`COMPLETED`).** | 2 Dec 2026 |
| **Q4** | How do non-`U-*` SKU scans & rack stickers work? | **1 SKU scan = `+1` count** (with quick qty input for bulk spares) **+ Print Bin Barcode labels**. | 2 Dec 2026 |

---

## 2. How it works today

- `src/app/(dashboard)/stock-audit/new/page.tsx:137-158` and `src/app/api/stock-counts/route.ts:151-166` require picking one `binId` per `StockCount`.
- `src/app/(dashboard)/stock-audit/[id]/page.tsx:94-135` renders manual `+/-` steppers (`SplitStepper`) with no barcode scanner, no `U-*` duplicate guard, and no wrong-bin detection.
- `src/lib/bins/rule-match.ts:89-179` (`loadHomeBinRules`, `pickHomeBin`, `matchHomeBin`) and `src/lib/bins/rule-products.ts:22-57` (`productIdsForBinRules`) resolve which rule and bin any product belongs to in a warehouse.
- `src/app/api/stock-counts/[id]/route.ts:122` sets `canCorrectStock = Boolean(stockCount.binId && stockCount.warehouseId)` and applies one bin via `src/app/api/stock-counts/_lib/apply-bin-line.ts:41-78`.

---

## 3. Implementation plan

- Additive Prisma migration (`StockCountBin`, `StockCountMisplacedItem`, plus nullable `StockCountItem.binId` and `scannedUnitIds`).
- Shared Bin-Rule audit helper (`src/lib/bins/audit-rule-check.ts`) + updated bin delete blocker check (`src/lib/bins/delete-check.ts`).
- Printable Bin Barcode Labels API (`src/app/api/bins/labels/route.ts`) & UI (`src/components/bins/bin-label-sheet.tsx`).
- Whole-warehouse `StockCount` create/get/complete/approve updates + scan endpoints (`scan-bin`, `scan-item`, `save-bin`, `misplaced/[itemId]/move`).
- Mobile PWA V3 4-step Stock Audit UI (`src/app/(dashboard)/stock-audit/[id]/page.tsx` + `_components/*`) and multi-bin Supervisor Review (`src/app/(dashboard)/stock-audit/[id]/review/page.tsx`).

---

## 4. Verification

- `npx prisma validate` and `npm run build` exit `0`.
- Live browser check at `390px` (Mobile PWA) and `1440px` (Desktop) across `/bins`, `/stock-audit`, `/stock-audit/new`, `/stock-audit/[id]`, and `/stock-audit/[id]/review`.

---

## 5. Out of scope

- Adding new condition columns (`BOXED_ONLY` / `ASSEMBLED_ONLY`) to `Bin` or `HomeBinRule`.
- Opening stock, Inbound count-first, Transfers, or Outbound changes from the general handoff one-pager.
