export const dynamic = "force-dynamic";

import { NextRequest } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { successResponse, errorResponse } from "@/lib/api-utils";
import { requireFeature, AuthError } from "@/lib/auth-helpers";
import { stockCountScanItemSchema } from "@/lib/validations";
import { FINAL_UNIT_STATUSES } from "@/lib/units";
import { getBinQtyMap } from "@/lib/units/bin-qty";
import {
  loadDetailedWarehouseBinRules,
  parseBinBarcode,
  summarizeBinRules,
  validateScanAgainstBinRule,
  type BinLocationRef,
} from "@/lib/bins/audit-rule-check";
import { createLogger } from "@/lib/logger";

const log = createLogger("stock-counts:scan-item");

const undoSchema = z.object({
  misplacedItemId: z.string().min(1).optional(),
  itemId: z.string().min(1).optional(),
  unitId: z.string().min(1).optional(),
  decrementBy: z.number().int().min(1).max(5000).optional(),
});

/**
 * Step 2 & Step 3 of Scan-First Stock Audit (plan 0212, R3, R4, R5):
 * - Scans a `U-*` unit barcode or `SKU` barcode inside the active locked `binId`.
 * - Validates strictly against the existing Bin Rules configured on `/bins`.
 * - If valid -> increments `countedQty` (`+1` or `quantity`), blocks duplicate `U-*` scans.
 * - If wrong bin / violates bin rule -> queues `StockCountMisplacedItem` (`QUEUED`) and returns
 *   the true `homeBin` so the worker taps `Got It — Continue Scanning` with zero interruption.
 */
export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  try {
    const user = await requireFeature("stock_audit", "edit");
    const raw = await req.json().catch(() => null);
    const parsed = stockCountScanItemSchema.safeParse(raw);
    if (!parsed.success) {
      return errorResponse(parsed.error.issues[0]?.message ?? "Scan a valid product barcode", 400);
    }

    const { binId, barcode, quantity } = parsed.data;
    const rawCode = barcode.trim();

    const sc = await prisma.stockCount.findUnique({
      where: { id },
      include: {
        warehouse: { select: { id: true, name: true } },
        stockCountBins: { select: { id: true, binId: true, status: true } },
      },
    });
    if (!sc) return errorResponse("Stock audit not found", 404);
    if (sc.assignedToId !== user.id) {
      return errorResponse("Only the team member assigned to this audit can scan items", 403);
    }
    if (sc.status !== "IN_PROGRESS") {
      return errorResponse(
        `This audit is ${sc.status.toLowerCase().replace(/_/g, " ")}; scan a bin to start counting first.`,
        409
      );
    }
    if (!sc.warehouseId || !sc.warehouse) {
      return errorResponse("This audit has no warehouse scope", 400);
    }

    const isMultiBin = sc.stockCountBins.length > 0;
    const scBin = isMultiBin ? sc.stockCountBins.find((b) => b.binId === binId) ?? null : null;
    if (isMultiBin && !scBin) {
      return errorResponse("That bin is not part of this warehouse audit", 400);
    }
    if (!isMultiBin && sc.binId !== binId) {
      return errorResponse("That bin does not match this audit's bin", 400);
    }

    // Load all active bins in this warehouse once so we can resolve rules and detect accidental bin-label scans
    const [warehouseBins, warehouseRules] = await Promise.all([
      prisma.bin.findMany({
        where: { warehouseId: sc.warehouseId, isActive: true },
        select: {
          id: true,
          code: true,
          name: true,
          floor: true,
          zone: true,
          directions: true,
          nonAssemblable: true,
          warehouseId: true,
        },
      }),
      loadDetailedWarehouseBinRules(prisma, sc.warehouseId),
    ]);

    const warehouseBinsById = new Map<string, BinLocationRef>(
      warehouseBins.map((b) => [b.id, b])
    );
    const activeBin = warehouseBinsById.get(binId);
    if (!activeBin) {
      return errorResponse("Active bin is no longer available in this warehouse", 400);
    }

    // Guard against accidentally scanning a rack `BIN:...` sticker while in item-scan mode
    if (/^bin\s*[:\-]/i.test(rawCode)) {
      const binCode = parseBinBarcode(rawCode);
      return errorResponse(
        `You scanned rack barcode "${binCode}". Tap "Save Bin & Scan Next Bin" below to switch bins.`,
        400
      );
    }

    // 1. Try matching an InventoryUnit (`U-*` code or frameNumber)
    const unit = await prisma.inventoryUnit.findFirst({
      where: {
        OR: [
          { unitCode: { equals: rawCode, mode: "insensitive" } },
          { frameNumber: { equals: rawCode, mode: "insensitive" } },
        ],
      },
      include: {
        warehouse: { select: { id: true, name: true } },
        product: {
          select: {
            id: true,
            name: true,
            sku: true,
            brandId: true,
            categoryId: true,
            binId: true,
            status: true,
            brand: { select: { name: true } },
            category: { select: { name: true } },
          },
        },
      },
    });

    if (unit && unit.status === "EXPECTED") {
      return errorResponse(
        `Barcode ${unit.unitCode} (${unit.product.name}) is pre-generated for an unreceived Inward shipment — receive it on 1 Inward first.`,
        409
      );
    }

    if (unit && (FINAL_UNIT_STATUSES as readonly string[]).includes(unit.status)) {
      log.warn("scanned retired/sold unit during audit", {
        stockCountId: id,
        unitCode: unit.unitCode,
        status: unit.status,
      });
      return errorResponse(
        `Unit ${unit.unitCode} (${unit.product.name}) is marked ${unit.status} in the system. Set it aside for supervisor verification.`,
        409
      );
    }

    // 2. Otherwise match Product by exact SKU
    const product =
      unit?.product ??
      (await prisma.product.findFirst({
        where: { sku: { equals: rawCode, mode: "insensitive" } },
        select: {
          id: true,
          name: true,
          sku: true,
          brandId: true,
          categoryId: true,
          binId: true,
          status: true,
          brand: { select: { name: true } },
          category: { select: { name: true } },
        },
      }));

    if (!product) {
      // Check if rawCode matches a bare bin code in this warehouse (without BIN: prefix)
      const matchingBin = warehouseBins.find((b) => b.code.toUpperCase() === rawCode.toUpperCase());
      if (matchingBin) {
        return errorResponse(
          `That is Bin ${matchingBin.code}'s rack code. Tap "Save Bin & Scan Next Bin" to switch bins.`,
          400
        );
      }
      return errorResponse(`No unit barcode or product SKU matched "${rawCode}".`, 404);
    }

    const activeBinRuleSummary = summarizeBinRules(
      warehouseRules,
      activeBin.id,
      activeBin.nonAssemblable
    );

    // 3. Validate against Bin Rules configured at settings level (/bins)
    const ruleCheck = validateScanAgainstBinRule({
      activeBin,
      warehouseRules,
      warehouseBinsById,
      product: {
        id: product.id,
        name: product.name,
        sku: product.sku,
        brandId: product.brandId,
        categoryId: product.categoryId,
        binId: product.binId,
      },
      unit: unit
        ? {
            id: unit.id,
            unitCode: unit.unitCode,
            warehouseId: unit.warehouseId,
            warehouseName: unit.warehouse.name,
            binId: unit.binId,
            assembledAt: unit.assembledAt,
            nonAssemblable: unit.nonAssemblable,
          }
        : null,
    });

    if (!ruleCheck.allowed) {
      const incQty = unit ? 1 : quantity ?? 1;
      const misplaced = await prisma.$transaction(async (tx) => {
        // Idempotent for unique U-* units: scanning the same misplaced bicycle twice does not create 2 move tasks
        if (unit) {
          const existingQueued = await tx.stockCountMisplacedItem.findFirst({
            where: {
              stockCountId: id,
              unitId: unit.id,
              status: { in: ["QUEUED", "MOVED"] },
            },
            include: {
              product: { select: { id: true, name: true, sku: true } },
              unit: { select: { id: true, unitCode: true } },
              foundInBin: { select: { id: true, code: true, name: true } },
              homeBin: { select: { id: true, code: true, name: true, floor: true, zone: true } },
            },
          });
          if (existingQueued) return { row: existingQueued, duplicate: true };
        }

        const created = await tx.stockCountMisplacedItem.create({
          data: {
            stockCountId: id,
            productId: product.id,
            unitId: unit?.id ?? null,
            scannedCode: unit?.unitCode ?? product.sku,
            quantity: incQty,
            foundInBinId: activeBin.id,
            homeBinId: ruleCheck.homeBin?.id ?? null,
            mismatchReason: ruleCheck.mismatchReason,
            status: "QUEUED",
            scannedById: user.id,
          },
          include: {
            product: { select: { id: true, name: true, sku: true } },
            unit: { select: { id: true, unitCode: true } },
            foundInBin: { select: { id: true, code: true, name: true } },
            homeBin: { select: { id: true, code: true, name: true, floor: true, zone: true } },
          },
        });
        return { row: created, duplicate: false };
      });

      log.info("wrong-bin / rule-mismatch item queued for post-audit move", {
        stockCountId: id,
        foundInBin: activeBin.code,
        homeBin: ruleCheck.homeBin?.code ?? null,
        scannedCode: unit?.unitCode ?? product.sku,
        duplicate: misplaced.duplicate,
      });

      return successResponse({
        outcome: "WRONG_BIN" as const,
        duplicate: misplaced.duplicate,
        misplacedItem: misplaced.row,
        activeBin: {
          id: activeBin.id,
          code: activeBin.code,
          ruleSummary: activeBinRuleSummary,
        },
        homeBin: ruleCheck.homeBin,
        homeBinRuleSummary: ruleCheck.homeBinRuleSummary,
        mismatchReason: ruleCheck.mismatchReason,
      });
    }

    // 4. Valid Match for Active Bin -> check duplicate U-* scan and increment count inside $transaction
    const inc = unit ? 1 : quantity ?? 1;

    const matchOutcome = await prisma.$transaction(async (tx) => {
      if (unit) {
        const alreadyInAudit = await tx.stockCountItem.findFirst({
          where: {
            stockCountId: id,
            scannedUnitIds: { has: unit.id },
          },
          include: {
            bin: { select: { code: true } },
          },
        });
        if (alreadyInAudit) {
          return {
            duplicate: true as const,
            inBinCode: alreadyInAudit.bin?.code ?? activeBin.code,
          };
        }
      }

      let existingLine = await tx.stockCountItem.findFirst({
        where: {
          stockCountId: id,
          productId: product.id,
          ...(isMultiBin ? { binId: activeBin.id } : {}),
        },
      });

      if (!existingLine) {
        const qtyMap = await getBinQtyMap(activeBin.id, [product.id], tx);
        const sysQty = qtyMap.get(product.id) ?? 0;
        existingLine = await tx.stockCountItem.create({
          data: {
            stockCountId: id,
            productId: product.id,
            binId: isMultiBin ? activeBin.id : null,
            systemQty: sysQty,
            countedQty: 0,
            assembledQty: 0,
            unassembledQty: 0,
            variance: -sysQty,
            scannedUnitIds: [],
          },
        });
      }

      const prevCounted = existingLine.countedQty ?? 0;
      const newCounted = prevCounted + inc;

      const addAssembled = activeBin.nonAssemblable
        ? 0
        : unit
          ? unit.assembledAt
            ? 1
            : 0
          : 0;
      const addUnassembled = inc - addAssembled;

      const prevAssembled = existingLine.assembledQty ?? 0;
      const prevUnassembled = existingLine.unassembledQty ?? 0;

      const updatedLine = await tx.stockCountItem.update({
        where: { id: existingLine.id },
        data: {
          countedQty: newCounted,
          assembledQty: prevAssembled + addAssembled,
          unassembledQty: prevUnassembled + addUnassembled,
          variance: newCounted - existingLine.systemQty,
          countedAt: new Date(),
          ...(unit
            ? { scannedUnitIds: [...existingLine.scannedUnitIds, unit.id] }
            : {}),
        },
        include: {
          product: {
            select: {
              id: true,
              name: true,
              sku: true,
              brand: { select: { name: true } },
              category: { select: { name: true } },
            },
          },
        },
      });

      if (scBin && scBin.status !== "IN_PROGRESS") {
        await tx.stockCountBin.update({
          where: { id: scBin.id },
          data: { status: "IN_PROGRESS", savedAt: null },
        });
      }

      return { duplicate: false as const, item: updatedLine };
    });

    if (matchOutcome.duplicate) {
      return successResponse({
        outcome: "ALREADY_SCANNED" as const,
        scannedCode: unit!.unitCode,
        productName: product.name,
        message: `${unit!.unitCode} was already scanned in Bin ${matchOutcome.inBinCode}.`,
      });
    }

    log.info("audit item scan matched", {
      stockCountId: id,
      binCode: activeBin.code,
      productId: product.id,
      scannedCode: unit?.unitCode ?? product.sku,
      countedQty: matchOutcome.item.countedQty,
    });

    return successResponse({
      outcome: "MATCHED" as const,
      scannedCode: unit?.unitCode ?? product.sku,
      isUnitScan: Boolean(unit),
      condition:
        activeBin.nonAssemblable || !unit?.assembledAt ? ("BOXED" as const) : ("ASSEMBLED" as const),
      addedQty: inc,
      item: matchOutcome.item,
    });
  } catch (error) {
    if (error instanceof AuthError) return errorResponse(error.message, error.status);
    log.error("scan-item failed", {
      stockCountId: id,
      message: error instanceof Error ? error.message : String(error),
    });
    return errorResponse(error instanceof Error ? error.message : "Failed to scan item", 500);
  }
}

/**
 * Undo a misplaced scan (`Undo scan` on Step 3) or decrement a matched item scan.
 */
export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  try {
    const user = await requireFeature("stock_audit", "edit");
    const raw = await req.json().catch(() => null);
    const parsed = undoSchema.safeParse(raw);
    if (!parsed.success) {
      return errorResponse("Invalid undo request", 400);
    }

    const sc = await prisma.stockCount.findUnique({
      where: { id },
      select: { assignedToId: true, status: true },
    });
    if (!sc) return errorResponse("Stock audit not found", 404);
    if (sc.assignedToId !== user.id) {
      return errorResponse("Only the assigned auditor can undo a scan", 403);
    }
    if (sc.status !== "IN_PROGRESS") {
      return errorResponse("Scans can only be undone while the audit is in progress", 409);
    }

    const { misplacedItemId, itemId, unitId, decrementBy } = parsed.data;

    if (misplacedItemId) {
      const existing = await prisma.stockCountMisplacedItem.findFirst({
        where: { id: misplacedItemId, stockCountId: id },
      });
      if (!existing) return errorResponse("Misplaced scan entry not found", 404);
      if (existing.status === "MOVED") {
        return errorResponse("This item has already been physically moved and cannot be undone", 409);
      }
      await prisma.stockCountMisplacedItem.update({
        where: { id: misplacedItemId },
        data: { status: "CANCELLED" },
      });
      log.info("undid misplaced scan", { stockCountId: id, misplacedItemId });
      return successResponse({ undone: "misplaced", misplacedItemId });
    }

    if (itemId) {
      const updated = await prisma.$transaction(async (tx) => {
        const line = await tx.stockCountItem.findFirst({
          where: { id: itemId, stockCountId: id },
        });
        if (!line || line.countedQty === null) return null;

        let dec = decrementBy ?? 1;
        let nextUnitIds = line.scannedUnitIds;
        let decAssembled = 0;

        if (unitId && line.scannedUnitIds.includes(unitId)) {
          dec = 1;
          nextUnitIds = line.scannedUnitIds.filter((u) => u !== unitId);
          const uRow = await tx.inventoryUnit.findUnique({
            where: { id: unitId },
            select: { assembledAt: true },
          });
          if (uRow?.assembledAt) decAssembled = 1;
        }

        const nextCounted = Math.max(0, line.countedQty - dec);
        const nextAssembled = Math.max(0, (line.assembledQty ?? 0) - decAssembled);
        const nextUnassembled = Math.max(0, nextCounted - nextAssembled);

        return tx.stockCountItem.update({
          where: { id: line.id },
          data: {
            countedQty: nextCounted,
            assembledQty: nextAssembled,
            unassembledQty: nextUnassembled,
            variance: nextCounted - line.systemQty,
            scannedUnitIds: nextUnitIds,
          },
          include: {
            product: {
              select: {
                id: true,
                name: true,
                sku: true,
                brand: { select: { name: true } },
                category: { select: { name: true } },
              },
            },
          },
        });
      });
      return successResponse({ undone: "item", item: updated });
    }

    return errorResponse("Specify misplacedItemId or itemId to undo", 400);
  } catch (error) {
    if (error instanceof AuthError) return errorResponse(error.message, error.status);
    log.error("undo scan failed", {
      stockCountId: id,
      message: error instanceof Error ? error.message : String(error),
    });
    return errorResponse(error instanceof Error ? error.message : "Failed to undo scan", 500);
  }
}
