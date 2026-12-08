-- CreateEnum
CREATE TYPE "StockCountBinStatus" AS ENUM ('PENDING', 'IN_PROGRESS', 'SAVED');

-- CreateEnum
CREATE TYPE "MisplacedItemStatus" AS ENUM ('QUEUED', 'MOVED', 'CANCELLED');

-- AlterTable
ALTER TABLE "StockCountItem" ADD COLUMN     "bin_id" TEXT,
ADD COLUMN     "scanned_unit_ids" TEXT[] DEFAULT ARRAY[]::TEXT[];

-- CreateTable
CREATE TABLE "stock_count_bins" (
    "id" TEXT NOT NULL,
    "stock_count_id" TEXT NOT NULL,
    "bin_id" TEXT NOT NULL,
    "status" "StockCountBinStatus" NOT NULL DEFAULT 'PENDING',
    "rule_summary" TEXT,
    "started_at" TIMESTAMP(3),
    "saved_at" TIMESTAMP(3),
    "saved_by_id" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "stock_count_bins_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "stock_count_misplaced_items" (
    "id" TEXT NOT NULL,
    "stock_count_id" TEXT NOT NULL,
    "product_id" TEXT NOT NULL,
    "unit_id" TEXT,
    "scanned_code" TEXT NOT NULL,
    "quantity" INTEGER NOT NULL DEFAULT 1,
    "found_in_bin_id" TEXT NOT NULL,
    "home_bin_id" TEXT,
    "mismatch_reason" TEXT NOT NULL,
    "status" "MisplacedItemStatus" NOT NULL DEFAULT 'QUEUED',
    "scanned_by_id" TEXT NOT NULL,
    "moved_at" TIMESTAMP(3),
    "moved_by_id" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "stock_count_misplaced_items_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "stock_count_bins_bin_id_idx" ON "stock_count_bins"("bin_id");

-- CreateIndex
CREATE UNIQUE INDEX "stock_count_bins_stock_count_id_bin_id_key" ON "stock_count_bins"("stock_count_id", "bin_id");

-- CreateIndex
CREATE INDEX "stock_count_misplaced_items_stock_count_id_status_idx" ON "stock_count_misplaced_items"("stock_count_id", "status");

-- CreateIndex
CREATE INDEX "stock_count_misplaced_items_found_in_bin_id_idx" ON "stock_count_misplaced_items"("found_in_bin_id");

-- CreateIndex
CREATE INDEX "stock_count_misplaced_items_home_bin_id_idx" ON "stock_count_misplaced_items"("home_bin_id");

-- CreateIndex
CREATE INDEX "stock_count_misplaced_items_unit_id_idx" ON "stock_count_misplaced_items"("unit_id");

-- CreateIndex
CREATE INDEX "StockCountItem_stockCountId_bin_id_idx" ON "StockCountItem"("stockCountId", "bin_id");

-- CreateIndex
CREATE INDEX "StockCountItem_bin_id_idx" ON "StockCountItem"("bin_id");

-- AddForeignKey
ALTER TABLE "StockCountItem" ADD CONSTRAINT "StockCountItem_bin_id_fkey" FOREIGN KEY ("bin_id") REFERENCES "bins"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "stock_count_bins" ADD CONSTRAINT "stock_count_bins_stock_count_id_fkey" FOREIGN KEY ("stock_count_id") REFERENCES "StockCount"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "stock_count_bins" ADD CONSTRAINT "stock_count_bins_bin_id_fkey" FOREIGN KEY ("bin_id") REFERENCES "bins"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "stock_count_bins" ADD CONSTRAINT "stock_count_bins_saved_by_id_fkey" FOREIGN KEY ("saved_by_id") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "stock_count_misplaced_items" ADD CONSTRAINT "stock_count_misplaced_items_stock_count_id_fkey" FOREIGN KEY ("stock_count_id") REFERENCES "StockCount"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "stock_count_misplaced_items" ADD CONSTRAINT "stock_count_misplaced_items_product_id_fkey" FOREIGN KEY ("product_id") REFERENCES "Product"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "stock_count_misplaced_items" ADD CONSTRAINT "stock_count_misplaced_items_unit_id_fkey" FOREIGN KEY ("unit_id") REFERENCES "inventory_units"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "stock_count_misplaced_items" ADD CONSTRAINT "stock_count_misplaced_items_found_in_bin_id_fkey" FOREIGN KEY ("found_in_bin_id") REFERENCES "bins"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "stock_count_misplaced_items" ADD CONSTRAINT "stock_count_misplaced_items_home_bin_id_fkey" FOREIGN KEY ("home_bin_id") REFERENCES "bins"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "stock_count_misplaced_items" ADD CONSTRAINT "stock_count_misplaced_items_scanned_by_id_fkey" FOREIGN KEY ("scanned_by_id") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "stock_count_misplaced_items" ADD CONSTRAINT "stock_count_misplaced_items_moved_by_id_fkey" FOREIGN KEY ("moved_by_id") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;
