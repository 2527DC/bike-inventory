-- Additive migration for 1 Inward:
-- 1) Add EXPECTED status to UnitStatus enum (pre-generated Zoho serial units before physical arrival)
-- 2) Link InventoryUnit rows to their source InboundLineItem
-- 3) Store vendor link, Zoho bill push verification fields, and arrival vehicle photo on InboundShipment
-- 4) Store isSerialized flag and pre-generated Zoho serial numbers on InboundLineItem

ALTER TYPE "UnitStatus" ADD VALUE IF NOT EXISTS 'EXPECTED';

ALTER TABLE "InboundLineItem"
  ADD COLUMN IF NOT EXISTS "isSerialized" BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS "serialNumbers" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[];

ALTER TABLE "InboundShipment"
  ADD COLUMN IF NOT EXISTS "vehiclePhotoUrl" TEXT,
  ADD COLUMN IF NOT EXISTS "vendorId" TEXT,
  ADD COLUMN IF NOT EXISTS "zohoBillNumber" TEXT,
  ADD COLUMN IF NOT EXISTS "zohoPushError" TEXT,
  ADD COLUMN IF NOT EXISTS "zohoPushProvider" TEXT,
  ADD COLUMN IF NOT EXISTS "zohoPushStatus" TEXT,
  ADD COLUMN IF NOT EXISTS "zohoPushedAt" TIMESTAMP(3);

ALTER TABLE "inventory_units"
  ADD COLUMN IF NOT EXISTS "inbound_line_item_id" TEXT;

CREATE INDEX IF NOT EXISTS "InboundShipment_vendorId_idx" ON "InboundShipment"("vendorId");
CREATE INDEX IF NOT EXISTS "inventory_units_inbound_line_item_id_idx" ON "inventory_units"("inbound_line_item_id");

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'inventory_units_inbound_line_item_id_fkey'
  ) THEN
    ALTER TABLE "inventory_units"
      ADD CONSTRAINT "inventory_units_inbound_line_item_id_fkey"
      FOREIGN KEY ("inbound_line_item_id") REFERENCES "InboundLineItem"("id")
      ON DELETE SET NULL ON UPDATE CASCADE;
  END IF;
END $$;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'InboundShipment_vendorId_fkey'
  ) THEN
    ALTER TABLE "InboundShipment"
      ADD CONSTRAINT "InboundShipment_vendorId_fkey"
      FOREIGN KEY ("vendorId") REFERENCES "Vendor"("id")
      ON DELETE SET NULL ON UPDATE CASCADE;
  END IF;
END $$;
