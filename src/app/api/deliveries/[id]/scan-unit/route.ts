export const dynamic = "force-dynamic";

import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { successResponse, errorResponse } from "@/lib/api-utils";
import { requireFeature, AuthError } from "@/lib/auth-helpers";
import { userCan } from "@/lib/rbac";
import { classifyInvoiceLine } from "@/lib/deliveries/item-class";
import { LIVE_UNIT_STATUSES } from "@/lib/units";
import { logActivity } from "@/lib/activity-log";
import { createLogger } from "@/lib/logger";

const log = createLogger("deliveries:scan-unit");

interface RawInvoiceLine {
  name?: string;
  sku?: string;
  quantity?: number;
  rate?: number;
  serialNumbers?: string[];
}

async function computeManifest(deliveryId: string, userId: string) {
  const [delivery, canApprove] = await Promise.all([
    prisma.delivery.findUnique({
      where: { id: deliveryId },
      select: {
        id: true,
        invoiceNo: true,
        status: true,
        warehouseId: true,
        hasBoxPiece: true,
        serialVerifiedAt: true,
        lineItems: true,
        warehouse: { select: { id: true, name: true, storeId: true } },
        unitScans: {
          include: {
            fromBin: { select: { code: true } },
            product: { select: { name: true, sku: true } },
          },
          orderBy: { scannedAt: "asc" },
        },
        reservedUnits: {
          where: { status: { in: LIVE_UNIT_STATUSES } },
          select: {
            id: true,
            unitCode: true,
            productId: true,
            warehouseId: true,
            assembledAt: true,
            nonAssemblable: true,
            bin: { select: { code: true } },
          },
        },
      },
    }),
    userCan(userId, "deliveries", "approve"),
  ]);

  if (!delivery) return null;

  const rawLines = Array.isArray(delivery.lineItems) ? (delivery.lineItems as RawInvoiceLine[]) : [];
  const skus = [...new Set(rawLines.map((l) => (l.sku ?? "").trim()).filter(Boolean))];
  const products = skus.length
    ? await prisma.product.findMany({
        where: { sku: { in: skus } },
        select: { id: true, sku: true, name: true, bin: { select: { code: true } } },
      })
    : [];
  const productBySku = new Map(products.map((p) => [p.sku, p]));

  const productIds = products.map((p) => p.id);
  const floorUnits =
    delivery.warehouseId && productIds.length > 0
      ? await prisma.inventoryUnit.findMany({
          where: {
            warehouseId: delivery.warehouseId,
            productId: { in: productIds },
            status: { in: LIVE_UNIT_STATUSES },
            OR: [{ reservedForDeliveryId: null }, { reservedForDeliveryId: delivery.id }],
          },
          select: {
            id: true,
            unitCode: true,
            productId: true,
            status: true,
            assembledAt: true,
            nonAssemblable: true,
            reservedForDeliveryId: true,
            bin: { select: { id: true, code: true } },
          },
          orderBy: [{ reservedForDeliveryId: "asc" }, { assembledAt: "desc" }, { unitCode: "asc" }],
        })
      : [];

  // Also check if any short product sits in a Godown of the same store so UI shows "Available in Godown"
  const godownCounts =
    delivery.warehouse?.storeId && productIds.length > 0
      ? await prisma.stockLevel.findMany({
          where: {
            productId: { in: productIds },
            warehouseId: { not: delivery.warehouseId ?? undefined },
            warehouse: { isActive: true, storeId: delivery.warehouse.storeId, kind: "GODOWN" },
            quantity: { gt: 0 },
          },
          select: {
            productId: true,
            quantity: true,
            reservedQuantity: true,
            warehouse: { select: { id: true, name: true } },
          },
        })
      : [];

  const lines = rawLines.map((raw, idx) => {
    const sku = (raw.sku ?? "").trim();
    const qty = Math.max(1, Number(raw.quantity ?? 1));
    const cls = classifyInvoiceLine({ name: raw.name, sku });
    const prod = sku ? productBySku.get(sku) ?? null : null;
    const unitsForProd = prod ? floorUnits.filter((u) => u.productId === prod.id) : [];
    const reservedForProd = prod ? delivery.reservedUnits.filter((u) => u.productId === prod.id) : [];
    const billedSerials = [
      ...new Set([
        ...(raw.serialNumbers ?? []),
        ...reservedForProd.map((u) => u.unitCode),
      ]),
    ];

    const lineScans = prod
      ? delivery.unitScans.filter((s) => s.productId === prod.id)
      : [];
    const verifiedQty = lineScans.reduce((sum, s) => sum + s.quantity, 0);

    // Requires serial barcode scan when classified as CYCLE (or has live floor units / billed serials)
    const requiresBarcodeScan =
      cls.requiresFloorStockHold &&
      Boolean(prod) &&
      (unitsForProd.length > 0 || billedSerials.length > 0);

    const godowns = prod
      ? godownCounts
          .filter((g) => g.productId === prod.id && g.quantity - g.reservedQuantity > 0)
          .map((g) => ({
            warehouseId: g.warehouse.id,
            warehouseName: g.warehouse.name,
            usable: g.quantity - g.reservedQuantity,
          }))
      : [];

    return {
      index: idx,
      name: raw.name || sku || "Item",
      sku,
      quantity: qty,
      itemClass: cls.itemClass,
      requiresFloorStockHold: cls.requiresFloorStockHold,
      requiresBarcodeScan,
      productId: prod?.id ?? null,
      defaultBinCode: prod?.bin?.code ?? null,
      billedSerials,
      floorUnits: unitsForProd.map((u) => ({
        id: u.id,
        unitCode: u.unitCode,
        binCode: u.bin?.code ?? null,
        assembled: Boolean(u.assembledAt) || u.nonAssemblable,
        nonAssemblable: u.nonAssemblable,
        isReservedForThis: u.reservedForDeliveryId === delivery.id,
      })),
      godowns,
      scans: lineScans.map((s) => ({
        id: s.id,
        scannedSerial: s.scannedSerial,
        billedSerial: s.billedSerial,
        quantity: s.quantity,
        fromBinCode: s.fromBin?.code ?? null,
        isBoxPiece: s.isBoxPiece,
        swapped: Boolean(s.swappedByManagerId),
        swapReason: s.swapReason,
      })),
      verifiedQty: Math.min(qty, verifiedQty),
      isComplete: !cls.requiresFloorStockHold || !prod || verifiedQty >= qty,
    };
  });

  const holdableLines = lines.filter((l) => l.requiresFloorStockHold && l.productId);
  const allVerified = holdableLines.length === 0 || holdableLines.every((l) => l.isComplete);

  return {
    deliveryId: delivery.id,
    invoiceNo: delivery.invoiceNo,
    status: delivery.status,
    warehouseName: delivery.warehouse?.name ?? null,
    hasBoxPiece: delivery.hasBoxPiece,
    serialVerifiedAt: delivery.serialVerifiedAt,
    canApprove,
    allVerified,
    lines,
  };
}

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = await requireFeature("deliveries", "view");
    const { id } = await params;
    const manifest = await computeManifest(id, user.id);
    if (!manifest) return errorResponse("Delivery not found", 404);
    return successResponse(manifest);
  } catch (error) {
    if (error instanceof AuthError) return errorResponse(error.message, error.status);
    const message = error instanceof Error ? error.message : "Failed to load scan manifest";
    log.error("scan-unit GET failed", { message });
    return errorResponse(message, 500);
  }
}

const postSchema = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("scan").default("scan"),
    barcode: z.string().trim().min(1, "Scan or enter a cycle barcode"),
    isBoxPiece: z.boolean().default(false),
    managerOverride: z.boolean().default(false),
    swapReason: z.string().trim().max(300).optional(),
  }),
  z.object({
    action: z.literal("check_non_serial"),
    sku: z.string().trim().min(1),
    quantity: z.number().int().positive().default(1),
  }),
  z.object({
    action: z.literal("remove_scan"),
    scanId: z.string().trim().min(1),
  }),
]);

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = await requireFeature("deliveries", "edit");
    const { id } = await params;
    const rawBody = (await req.json().catch(() => ({}))) as Record<string, unknown>;
    const normalized = rawBody.action ? rawBody : { ...rawBody, action: "scan" };
    const input = postSchema.parse(normalized);

    const delivery = await prisma.delivery.findUnique({
      where: { id },
      select: {
        id: true,
        invoiceNo: true,
        status: true,
        warehouseId: true,
        lineItems: true,
        warehouse: { select: { id: true, name: true } },
        reservedUnits: {
          where: { status: { in: LIVE_UNIT_STATUSES } },
          select: { id: true, unitCode: true, productId: true, bin: { select: { code: true } } },
        },
      },
    });
    if (!delivery) return errorResponse("Delivery not found", 404);
    if (["DELIVERED", "WALK_OUT"].includes(delivery.status)) {
      return errorResponse("This outward is already completed.", 409);
    }

    if (input.action === "remove_scan") {
      await prisma.$transaction(async (tx) => {
        await tx.deliveryUnitScan.deleteMany({
          where: { id: input.scanId, deliveryId: id },
        });
        const remainingBox = await tx.deliveryUnitScan.count({
          where: { deliveryId: id, isBoxPiece: true },
        });
        await tx.delivery.update({
          where: { id },
          data: {
            serialVerifiedAt: null,
            serialVerifiedById: null,
            hasBoxPiece: remainingBox > 0,
          },
        });
      });
      const updated = await computeManifest(id, user.id);
      return successResponse(updated);
    }

    if (input.action === "check_non_serial") {
      const prod = await prisma.product.findUnique({
        where: { sku: input.sku },
        select: { id: true, sku: true, name: true, binId: true },
      });
      if (!prod) return errorResponse(`SKU "${input.sku}" not found in Stock.`, 404);

      const scanKey = `QTY:${prod.sku}`;
      await prisma.deliveryUnitScan.upsert({
        where: { deliveryId_scannedSerial: { deliveryId: id, scannedSerial: scanKey } },
        update: { quantity: input.quantity, scannedById: user.id, scannedAt: new Date() },
        create: {
          deliveryId: id,
          productId: prod.id,
          sku: prod.sku,
          quantity: input.quantity,
          scannedSerial: scanKey,
          fromBinId: prod.binId,
          isBoxPiece: false,
          scannedById: user.id,
        },
      });

      const updated = await computeManifest(id, user.id);
      if (updated?.allVerified) {
        await prisma.delivery.update({
          where: { id },
          data: { serialVerifiedAt: new Date(), serialVerifiedById: user.id },
        });
        updated.serialVerifiedAt = new Date();
      }
      return successResponse(updated);
    }

    // `action === "scan"`: verify exact Cycle ID barcode
    let cleanCode = input.barcode.trim();
    if (cleanCode.toUpperCase().startsWith("UNIT:")) {
      cleanCode = cleanCode.slice(5).trim();
    }

    const unit = await prisma.inventoryUnit.findFirst({
      where: { unitCode: { equals: cleanCode, mode: "insensitive" } },
      select: {
        id: true,
        unitCode: true,
        productId: true,
        warehouseId: true,
        binId: true,
        status: true,
        assembledAt: true,
        nonAssemblable: true,
        reservedForDeliveryId: true,
        warehouse: { select: { name: true, kind: true } },
        bin: { select: { code: true } },
        product: { select: { id: true, name: true, sku: true } },
      },
    });

    if (!unit) {
      return errorResponse(
        `Cycle barcode "${cleanCode}" not found in Inventory. Check the frame barcode sticker.`,
        404
      );
    }

    if (unit.status === "EXPECTED") {
      return errorResponse(
        `Cycle ${unit.unitCode} has not arrived into stock yet — scan and receive it on 1 Inward first.`,
        409
      );
    }

    if (!(LIVE_UNIT_STATUSES as readonly string[]).includes(unit.status)) {
      return errorResponse(
        `Cycle ${unit.unitCode} is already ${unit.status.toLowerCase()} and cannot be handed over.`,
        409
      );
    }

    if (delivery.warehouseId && unit.warehouseId !== delivery.warehouseId) {
      return errorResponse(
        `Cycle ${unit.unitCode} is currently in ${unit.warehouse.name} (${unit.warehouse.kind === "GODOWN" ? "Godown" : "other store"}), not ${delivery.warehouse?.name ?? "this Showroom"}. Use Stock Transfer first!`,
        409
      );
    }

    if (unit.reservedForDeliveryId && unit.reservedForDeliveryId !== delivery.id) {
      return errorResponse(
        `Cycle ${unit.unitCode} is reserved for another customer order and cannot be picked here.`,
        409
      );
    }

    const rawLines = Array.isArray(delivery.lineItems) ? (delivery.lineItems as RawInvoiceLine[]) : [];
    const matchingLines = rawLines.filter(
      (l) => (l.sku ?? "").trim().toUpperCase() === unit.product.sku.toUpperCase()
    );
    if (matchingLines.length === 0) {
      return errorResponse(
        `Wrong model scanned! ${unit.unitCode} is ${unit.product.name} (${unit.product.sku}), which is NOT on invoice ${delivery.invoiceNo}.`,
        409
      );
    }

    const totalNeededForSku = matchingLines.reduce((s, l) => s + Math.max(1, Number(l.quantity ?? 1)), 0);
    const existingScansForProduct = await prisma.deliveryUnitScan.findMany({
      where: { deliveryId: id, productId: unit.productId },
      select: { id: true, scannedSerial: true, quantity: true },
    });

    // Idempotent if same unit re-scanned (unless toggling Box-Piece!)
    const alreadyThisUnit = existingScansForProduct.find(
      (s) => s.scannedSerial.toUpperCase() === unit.unitCode.toUpperCase()
    );
    const otherScannedQty = existingScansForProduct
      .filter((s) => s.scannedSerial.toUpperCase() !== unit.unitCode.toUpperCase())
      .reduce((sum, s) => sum + s.quantity, 0);

    if (!alreadyThisUnit && otherScannedQty >= totalNeededForSku) {
      return errorResponse(
        `All ${totalNeededForSku} unit(s) for ${unit.product.name} are already scanned.`,
        409
      );
    }

    // Strict Serial Match + Manager Swap Override (R4)
    const billedSerialsForSku = [
      ...new Set([
        ...matchingLines.flatMap((l) => l.serialNumbers ?? []),
        ...delivery.reservedUnits
          .filter((ru) => ru.productId === unit.productId)
          .map((ru) => ru.unitCode),
      ]),
    ];

    let billedSerialMatched: string | null = null;
    let swappedByManagerId: string | null = null;
    let swapReason: string | null = null;

    if (billedSerialsForSku.length > 0) {
      const exactHit = billedSerialsForSku.find(
        (sn) => sn.toUpperCase() === unit.unitCode.toUpperCase()
      );
      if (exactHit) {
        billedSerialMatched = exactHit;
      } else {
        const expectedCode = billedSerialsForSku[0];
        const expectedUnit = await prisma.inventoryUnit.findFirst({
          where: { unitCode: { equals: expectedCode, mode: "insensitive" } },
          select: { unitCode: true, bin: { select: { code: true } } },
        });
        const canApprove = await userCan(user.id, "deliveries", "approve");

        if (!input.managerOverride) {
          log.warn("strict serial mismatch blocked", {
            deliveryId: id,
            invoiceNo: delivery.invoiceNo,
            billedSerial: expectedCode,
            scannedSerial: unit.unitCode,
          });
          return NextResponse.json(
            {
              success: false,
              error: `Serial Mismatch! Invoice ${delivery.invoiceNo} billed ${expectedCode}${
                expectedUnit?.bin?.code ? ` (in Bin ${expectedUnit.bin.code})` : ""
              }, but you scanned ${unit.unitCode}${unit.bin?.code ? ` (Bin ${unit.bin.code})` : ""}.`,
              data: {
                code: "SERIAL_MISMATCH",
                mismatch: {
                  billedSerial: expectedCode,
                  billedBin: expectedUnit?.bin?.code ?? null,
                  scannedSerial: unit.unitCode,
                  scannedBin: unit.bin?.code ?? null,
                  canApprove,
                },
              },
            },
            { status: 409 }
          );
        }

        if (!canApprove) {
          return errorResponse("Only a Manager can approve a serial number swap.", 403);
        }
        if (!input.swapReason || input.swapReason.trim().length < 3) {
          return errorResponse("Enter a reason for swapping the billed serial number.", 400);
        }
        billedSerialMatched = expectedCode;
        swappedByManagerId = user.id;
        swapReason = input.swapReason.trim();
      }
    }

    // Box-Piece (Unassembled) vs Assembled Verification (R6 — Sir's Voice Note)
    const isBuiltOrExempt = Boolean(unit.assembledAt) || unit.nonAssemblable;
    if (!isBuiltOrExempt && !input.isBoxPiece) {
      return NextResponse.json(
        {
          success: false,
          error: `Cycle ${unit.unitCode} (${unit.product.name}) is Unassembled (in Box). Assemble it first, OR turn ON "📦 Deliver as Box Piece (Unassembled)" to track this as a Box-Piece delivery.`,
          data: {
            code: "UNASSEMBLED_NEEDS_BOX_PIECE",
            unitCode: unit.unitCode,
            productName: unit.product.name,
          },
        },
        { status: 409 }
      );
    }

    const effectiveBoxPiece = !isBuiltOrExempt ? true : Boolean(input.isBoxPiece);

    await prisma.$transaction(async (tx) => {
      if (swappedByManagerId && billedSerialMatched) {
        // Release old reserved unit & reserve the swapped unit
        await tx.inventoryUnit.updateMany({
          where: {
            reservedForDeliveryId: id,
            unitCode: { equals: billedSerialMatched, mode: "insensitive" },
          },
          data: { reservedForDeliveryId: null, reservedAt: null },
        });
        await tx.inventoryUnit.update({
          where: { id: unit.id },
          data: { reservedForDeliveryId: id, reservedAt: new Date() },
        });
        await logActivity(tx, {
          module: "deliveries",
          action: "serial_swap_approved",
          entityType: "Delivery",
          entityId: id,
          entityRef: delivery.invoiceNo,
          fromValue: billedSerialMatched,
          toValue: unit.unitCode,
          details: `Manager swap approved: ${swapReason}`,
          userId: user.id,
          userName: user.name,
        });
      }

      await tx.deliveryUnitScan.upsert({
        where: { deliveryId_scannedSerial: { deliveryId: id, scannedSerial: unit.unitCode } },
        update: {
          isBoxPiece: effectiveBoxPiece,
          fromBinId: unit.binId,
          swappedByManagerId: swappedByManagerId ?? undefined,
          swapReason: swapReason ?? undefined,
          scannedById: user.id,
          scannedAt: new Date(),
        },
        create: {
          deliveryId: id,
          unitId: unit.id,
          productId: unit.productId,
          sku: unit.product.sku,
          quantity: 1,
          billedSerial: billedSerialMatched,
          scannedSerial: unit.unitCode,
          fromBinId: unit.binId,
          isBoxPiece: effectiveBoxPiece,
          swappedByManagerId,
          swapReason,
          scannedById: user.id,
        },
      });

      const boxCount = await tx.deliveryUnitScan.count({
        where: { deliveryId: id, isBoxPiece: true },
      });
      await tx.delivery.update({
        where: { id },
        data: { hasBoxPiece: boxCount > 0 },
      });
    });

    const manifest = await computeManifest(id, user.id);
    if (manifest?.allVerified && !manifest.serialVerifiedAt) {
      const now = new Date();
      await prisma.delivery.update({
        where: { id },
        data: { serialVerifiedAt: now, serialVerifiedById: user.id },
      });
      manifest.serialVerifiedAt = now;
    }

    log.info("outward unit scanned", {
      deliveryId: id,
      invoiceNo: delivery.invoiceNo,
      unitCode: unit.unitCode,
      isBoxPiece: effectiveBoxPiece,
      swapped: Boolean(swappedByManagerId),
      allVerified: manifest?.allVerified ?? false,
    });

    return successResponse(manifest);
  } catch (error) {
    if (error instanceof AuthError) return errorResponse(error.message, error.status);
    if (error instanceof z.ZodError) {
      return errorResponse(error.issues[0]?.message ?? "Invalid scan input", 400);
    }
    const message = error instanceof Error ? error.message : "Failed to verify cycle barcode";
    log.error("scan-unit POST failed", { message });
    return errorResponse(message, 400);
  }
}
