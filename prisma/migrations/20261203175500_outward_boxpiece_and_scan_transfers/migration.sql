-- Plan 0312: Scan-First Role-Tiered Outward (/deliveries) with Box-Piece Tracking
-- + Simplified 2-Tab Scan-Verified Stock Transfer (/transfers) with Manager Missing-Cycle Escalation
-- Purely additive migration (CLAUDE.md Database Rules 3 & 7)

-- 1. InventoryUnit: durable Box-Piece (unassembled) sale tracking
ALTER TABLE "inventory_units"
  ADD COLUMN IF NOT EXISTS "sold_as_box_piece" BOOLEAN NOT NULL DEFAULT false;

-- 2. Delivery: Box-Piece filter flag + outward serial scan verification timestamps
ALTER TABLE "Delivery"
  ADD COLUMN IF NOT EXISTS "has_box_piece" BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS "serial_verified_at" TIMESTAMP(3),
  ADD COLUMN IF NOT EXISTS "serial_verified_by_id" TEXT;

CREATE INDEX IF NOT EXISTS "Delivery_has_box_piece_idx" ON "Delivery"("has_box_piece");

-- 3. TransferOrder: Manager escalation fields when arriving Take-In is missing cycle(s)
ALTER TABLE "TransferOrder"
  ADD COLUMN IF NOT EXISTS "missing_escalated_at" TIMESTAMP(3),
  ADD COLUMN IF NOT EXISTS "missing_escalated_by_id" TEXT,
  ADD COLUMN IF NOT EXISTS "missing_escalation_note" TEXT;

-- 4. TransferOrderUnit: per-cycle Take-In green scan highlight & destination bin
ALTER TABLE "transfer_order_units"
  ADD COLUMN IF NOT EXISTS "take_in_scanned_at" TIMESTAMP(3),
  ADD COLUMN IF NOT EXISTS "take_in_scanned_by_id" TEXT,
  ADD COLUMN IF NOT EXISTS "received_bin_id" TEXT;

CREATE INDEX IF NOT EXISTS "transfer_order_units_unit_id_idx" ON "transfer_order_units"("unit_id");

-- 5. DeliveryUnitScan: immutable per-cycle outward scan, bin exit, Box-Piece & Manager swap audit trail
CREATE TABLE IF NOT EXISTS "delivery_unit_scans" (
    "id" TEXT NOT NULL,
    "delivery_id" TEXT NOT NULL,
    "unit_id" TEXT,
    "product_id" TEXT NOT NULL,
    "sku" TEXT NOT NULL,
    "quantity" INTEGER NOT NULL DEFAULT 1,
    "billed_serial" TEXT,
    "scanned_serial" TEXT NOT NULL,
    "from_bin_id" TEXT,
    "is_box_piece" BOOLEAN NOT NULL DEFAULT false,
    "swapped_by_manager_id" TEXT,
    "swap_reason" TEXT,
    "scanned_by_id" TEXT NOT NULL,
    "scanned_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "delivery_unit_scans_pkey" PRIMARY KEY ("id")
);

CREATE INDEX IF NOT EXISTS "delivery_unit_scans_delivery_id_idx" ON "delivery_unit_scans"("delivery_id");
CREATE INDEX IF NOT EXISTS "delivery_unit_scans_unit_id_idx" ON "delivery_unit_scans"("unit_id");
CREATE INDEX IF NOT EXISTS "delivery_unit_scans_product_id_idx" ON "delivery_unit_scans"("product_id");
CREATE INDEX IF NOT EXISTS "delivery_unit_scans_from_bin_id_idx" ON "delivery_unit_scans"("from_bin_id");
CREATE UNIQUE INDEX IF NOT EXISTS "delivery_unit_scans_delivery_id_scanned_serial_key" ON "delivery_unit_scans"("delivery_id", "scanned_serial");

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'delivery_unit_scans_delivery_id_fkey') THEN
    ALTER TABLE "delivery_unit_scans" ADD CONSTRAINT "delivery_unit_scans_delivery_id_fkey"
      FOREIGN KEY ("delivery_id") REFERENCES "Delivery"("id") ON DELETE CASCADE ON UPDATE CASCADE;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'delivery_unit_scans_unit_id_fkey') THEN
    ALTER TABLE "delivery_unit_scans" ADD CONSTRAINT "delivery_unit_scans_unit_id_fkey"
      FOREIGN KEY ("unit_id") REFERENCES "inventory_units"("id") ON DELETE SET NULL ON UPDATE CASCADE;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'delivery_unit_scans_product_id_fkey') THEN
    ALTER TABLE "delivery_unit_scans" ADD CONSTRAINT "delivery_unit_scans_product_id_fkey"
      FOREIGN KEY ("product_id") REFERENCES "Product"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'delivery_unit_scans_from_bin_id_fkey') THEN
    ALTER TABLE "delivery_unit_scans" ADD CONSTRAINT "delivery_unit_scans_from_bin_id_fkey"
      FOREIGN KEY ("from_bin_id") REFERENCES "bins"("id") ON DELETE SET NULL ON UPDATE CASCADE;
  END IF;
END $$;