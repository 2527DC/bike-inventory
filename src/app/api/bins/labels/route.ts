export const dynamic = "force-dynamic";
export const runtime = "nodejs";
// nodejs, explicitly: bwip-js renders Code128 PNG barcodes into a Node Buffer.

import { NextRequest } from "next/server";
import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/db";
import { successResponse, errorResponse } from "@/lib/api-utils";
import { requireAuth, AuthError } from "@/lib/auth-helpers";
import { userCan } from "@/lib/rbac";
import { generateBarcodePng } from "@/lib/barcode";
import {
  formatBinBarcode,
  loadDetailedWarehouseBinRules,
  summarizeBinRules,
} from "@/lib/bins/audit-rule-check";
import { createLogger } from "@/lib/logger";

const log = createLogger("bins:labels");

const MAX_BIN_LABELS = 300;

export async function GET(req: NextRequest) {
  try {
    const user = await requireAuth();
    const [canBins, canAudit, canBarcode] = await Promise.all([
      userCan(user.id, "bins", "view"),
      userCan(user.id, "stock_audit", "view"),
      userCan(user.id, "barcode", "view"),
    ]);
    if (!canBins && !canAudit && !canBarcode) {
      return errorResponse("You do not have permission to print bin barcode labels", 403);
    }

    const { searchParams } = new URL(req.url);
    const warehouseId = searchParams.get("warehouseId")?.trim() || undefined;
    const binIdsParam = searchParams.get("binIds")?.trim() || undefined;

    const binIds = binIdsParam
      ? [...new Set(binIdsParam.split(",").map((s) => s.trim()).filter(Boolean))]
      : [];

    if (!warehouseId && binIds.length === 0) {
      return errorResponse("Choose a warehouse or select bins to print labels", 400);
    }

    const where: Prisma.BinWhereInput = {
      isActive: true,
      ...(warehouseId ? { warehouseId } : {}),
      ...(binIds.length > 0 ? { id: { in: binIds } } : {}),
    };

    const total = await prisma.bin.count({ where });
    if (total === 0) {
      return successResponse({ labels: [], total: 0 });
    }
    if (total > MAX_BIN_LABELS) {
      return errorResponse(
        `That is ${total} bins. Print at most ${MAX_BIN_LABELS} bin labels at a time.`,
        400
      );
    }

    const bins = await prisma.bin.findMany({
      where,
      select: {
        id: true,
        code: true,
        name: true,
        floor: true,
        zone: true,
        directions: true,
        nonAssemblable: true,
        warehouseId: true,
        warehouse: { select: { id: true, name: true, code: true, kind: true } },
      },
      orderBy: [{ warehouse: { name: "asc" } }, { code: "asc" }],
    });

    const uniqueWarehouses = [...new Set(bins.map((b) => b.warehouseId))];
    const rulesByWh = new Map<string, Awaited<ReturnType<typeof loadDetailedWarehouseBinRules>>>();
    for (const whId of uniqueWarehouses) {
      rulesByWh.set(whId, await loadDetailedWarehouseBinRules(prisma, whId));
    }

    const labels = await Promise.all(
      bins.map(async (bin) => {
        const barcodeText = formatBinBarcode(bin.code);
        let barcodePng: string | null = null;
        try {
          barcodePng = await generateBarcodePng({
            text: barcodeText,
            type: "code128",
            scale: 3,
            height: 12,
          });
        } catch (err) {
          log.warn("bin barcode render failed", {
            binId: bin.id,
            code: bin.code,
            message: err instanceof Error ? err.message : String(err),
          });
        }
        const whRules = rulesByWh.get(bin.warehouseId) ?? [];
        return {
          id: bin.id,
          code: bin.code,
          barcodeText,
          name: bin.name,
          warehouseName: bin.warehouse.name,
          floor: bin.floor,
          zone: bin.zone,
          directions: bin.directions,
          nonAssemblable: bin.nonAssemblable,
          ruleSummary: summarizeBinRules(whRules, bin.id, bin.nonAssemblable),
          barcode: barcodePng,
        };
      })
    );

    log.info("bin barcode labels prepared", {
      count: labels.length,
      warehouseId: warehouseId ?? null,
    });
    return successResponse({ labels, total: labels.length });
  } catch (error) {
    if (error instanceof AuthError) return errorResponse(error.message, error.status);
    log.error("bin labels failed", {
      message: error instanceof Error ? error.message : String(error),
    });
    return errorResponse(error instanceof Error ? error.message : "Failed to prepare bin labels", 500);
  }
}
