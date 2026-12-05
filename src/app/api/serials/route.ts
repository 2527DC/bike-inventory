export const dynamic = "force-dynamic";

import { NextRequest } from "next/server";
import { prisma } from "@/lib/db";
import { successResponse, errorResponse, parseSearchParams } from "@/lib/api-utils";
import { requireFeature, AuthError } from "@/lib/auth-helpers";
import { LIVE_UNIT_STATUSES } from "@/lib/units";
import { createLogger } from "@/lib/logger";

const log = createLogger("api:serials");

/**
 * GET /api/serials?productId=<id>&search=<q>
 *
 * Plan 0312 (R6, R9): Surfaces real `InventoryUnit` rows (with `soldAsBoxPiece`, `assembledAt`,
 * `warehouse`, `bin`, `saleInvoiceNo`, `customerName`) alongside any legacy `SerialItem` rows so
 * `/stock/[id]/serials` displays every live & sold cycle serial and its Box-Piece vs Assembled state.
 */
export async function GET(req: NextRequest) {
  try {
    await requireFeature("stock", "view");
    const { searchParams } = parseSearchParams(req.url);
    const productId = searchParams.get("productId") || undefined;
    const search = searchParams.get("search")?.trim() || undefined;

    const [units, legacySerials] = await Promise.all([
      prisma.inventoryUnit.findMany({
        where: {
          ...(productId ? { productId } : {}),
          ...(search ? { unitCode: { contains: search, mode: "insensitive" as const } } : {}),
        },
        include: {
          product: { select: { name: true, sku: true } },
          bin: { select: { code: true, location: true } },
          warehouse: { select: { name: true } },
        },
        orderBy: [{ status: "asc" }, { unitCode: "asc" }],
        take: 200,
      }),
      prisma.serialItem.findMany({
        where: {
          ...(productId ? { productId } : {}),
          ...(search ? { serialCode: { contains: search, mode: "insensitive" as const } } : {}),
        },
        include: {
          product: { select: { name: true, sku: true } },
          bin: { select: { code: true, location: true } },
        },
        orderBy: { serialCode: "asc" },
        take: 100,
      }),
    ]);

    const mappedUnits = units.map((u) => {
      const normalizedStatus = (LIVE_UNIT_STATUSES as readonly string[]).includes(u.status)
        ? "IN_STOCK"
        : u.status;
      const buildState = u.soldAsBoxPiece
        ? "BOX_PIECE"
        : u.assembledAt || u.nonAssemblable
          ? "ASSEMBLED"
          : "UNASSEMBLED";

      return {
        id: u.id,
        serialCode: u.unitCode,
        status: normalizedStatus,
        rawStatus: u.status,
        condition: buildState,
        soldAsBoxPiece: u.soldAsBoxPiece,
        assembled: Boolean(u.assembledAt) || u.nonAssemblable,
        receivedAt: u.createdAt,
        soldAt: u.soldAt,
        customerName: u.customerName,
        saleInvoiceNo: u.saleInvoiceNo,
        warehouseName: u.warehouse.name,
        product: u.product,
        bin: u.bin,
      };
    });

    const unitCodeSet = new Set(mappedUnits.map((u) => u.serialCode.toUpperCase()));
    const extraLegacy = legacySerials
      .filter((s) => !unitCodeSet.has(s.serialCode.toUpperCase()))
      .map((s) => ({
        ...s,
        rawStatus: s.status,
        soldAsBoxPiece: false,
        assembled: true,
        warehouseName: null,
      }));

    return successResponse([...mappedUnits, ...extraLegacy]);
  } catch (error) {
    if (error instanceof AuthError) return errorResponse(error.message, error.status);
    const message = error instanceof Error ? error.message : "Failed to fetch serials";
    log.error("serials GET failed", { message });
    return errorResponse(message, 500);
  }
}
