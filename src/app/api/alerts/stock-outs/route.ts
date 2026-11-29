export const dynamic = "force-dynamic";

import { NextRequest } from "next/server";
import { prisma } from "@/lib/db";
import { successResponse, errorResponse } from "@/lib/api-utils";
import { requireFeature, AuthError } from "@/lib/auth-helpers";
import { logActivity } from "@/lib/activity-log";
import { createLogger } from "@/lib/logger";

const log = createLogger("api:alerts:stock-outs");

export interface WarehouseStockBreakdown {
  warehouseId: string;
  warehouseCode: string;
  warehouseName: string;
  storeName: string;
  quantity: number;
  reservedQuantity: number;
  availableQuantity: number;
  isZero: boolean;
}

export interface StockOutAlertItem {
  productId: string;
  sku: string;
  name: string;
  brandName: string;
  categoryName: string;
  itemKind: "MODEL" | "ACCESSORY_SPARE";
  isWatchedHighVelocity: boolean;
  currentStock: number;
  reorderLevel: number;
  minStock: number;
  outward30d: number;
  outward90d: number;
  alertSeverity: "CRITICAL_TOTAL_ZERO" | "LOCATION_STOCKOUT" | "BELOW_REORDER";
  affectedLocations: string[];
  replenishSourceLocations: string[];
  locations: WarehouseStockBreakdown[];
}

function classifyKind(categoryName: string, productName: string): "MODEL" | "ACCESSORY_SPARE" {
  const combined = `${categoryName} ${productName}`.toLowerCase();
  if (
    /helmet|lock|bell|light|pump|mudguard|bottle|cage|stand|tube|tyre|tire|chain|brake|pedal|seat|saddle|glove|carrier|basket|mirror|horn|spare|accessory|accessories/i.test(
      combined
    )
  ) {
    return "ACCESSORY_SPARE";
  }
  return "MODEL";
}

export async function GET(req: NextRequest) {
  try {
    await requireFeature("stock", "view");
    const { searchParams } = new URL(req.url);
    const minVelocity30d = Math.max(0, Number(searchParams.get("minVelocity30d") ?? 0));
    const kindFilter = searchParams.get("kind") || "ALL"; // ALL | MODEL | ACCESSORY_SPARE

    const now = new Date();
    const d30 = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
    const d90 = new Date(now.getTime() - 90 * 24 * 60 * 60 * 1000);

    const [warehouses, products, outwardTxns] = await Promise.all([
      prisma.warehouse.findMany({
        where: { isActive: true },
        include: { store: { select: { name: true } } },
        orderBy: [{ isPrimary: "desc" }, { name: "asc" }],
      }),
      prisma.product.findMany({
        where: { status: "ACTIVE" },
        select: {
          id: true,
          sku: true,
          name: true,
          currentStock: true,
          reservedStock: true,
          reorderLevel: true,
          minStock: true,
          tags: true,
          brand: { select: { name: true } },
          category: { select: { name: true } },
          stockLevels: {
            select: {
              warehouseId: true,
              quantity: true,
              reservedQuantity: true,
            },
          },
        },
        take: 400,
        orderBy: [{ currentStock: "asc" }, { reorderLevel: "desc" }],
      }),
      prisma.inventoryTransaction.findMany({
        where: {
          type: "OUTWARD",
          createdAt: { gte: d90 },
        },
        select: {
          productId: true,
          quantity: true,
          createdAt: true,
        },
      }),
    ]);

    const velocityMap = new Map<string, { out30: number; out90: number }>();
    for (const t of outwardTxns) {
      const rec = velocityMap.get(t.productId) ?? { out30: 0, out90: 0 };
      const q = Math.abs(t.quantity || 0);
      rec.out90 += q;
      if (t.createdAt >= d30) rec.out30 += q;
      velocityMap.set(t.productId, rec);
    }

    const alerts: StockOutAlertItem[] = [];

    for (const p of products) {
      const vel = velocityMap.get(p.id) ?? { out30: 0, out90: 0 };
      const isWatched = p.tags.includes("high-velocity") || p.tags.includes("leadership-watch");
      const effectiveThreshold = Math.max(p.reorderLevel, p.minStock, isWatched ? 1 : 0);

      // Qualifies if watched, has reorder threshold, or has observed sales velocity
      const isImportantOrFast = isWatched || effectiveThreshold > 0 || vel.out90 > 0;
      if (!isImportantOrFast) continue;
      if (vel.out30 < minVelocity30d && !isWatched) continue;

      const itemKind = classifyKind(p.category?.name ?? "", p.name);
      if (kindFilter !== "ALL" && itemKind !== kindFilter) continue;

      const levelByWh = new Map(p.stockLevels.map((sl) => [sl.warehouseId, sl]));
      const locations: WarehouseStockBreakdown[] = warehouses.map((wh) => {
        const sl = levelByWh.get(wh.id);
        const qty = sl?.quantity ?? 0;
        const res = sl?.reservedQuantity ?? 0;
        const avail = Math.max(0, qty - res);
        return {
          warehouseId: wh.id,
          warehouseCode: wh.code,
          warehouseName: wh.name,
          storeName: wh.store?.name ?? "Store",
          quantity: qty,
          reservedQuantity: res,
          availableQuantity: avail,
          isZero: avail <= 0,
        };
      });

      const affectedLocations = locations
        .filter((l) => l.isZero)
        .map((l) => `${l.warehouseName} (${l.warehouseCode})`);
      const replenishSourceLocations = locations
        .filter((l) => l.availableQuantity > 0)
        .map((l) => `${l.warehouseName}: ${l.availableQuantity}`);

      const isTotalZero = p.currentStock <= 0;
      const isBelowThreshold = effectiveThreshold > 0 && p.currentStock <= effectiveThreshold;
      const hasLocationOut = affectedLocations.length > 0 && (isWatched || effectiveThreshold > 0 || vel.out30 >= 1);

      if (!isTotalZero && !isBelowThreshold && !hasLocationOut) continue;

      const alertSeverity: StockOutAlertItem["alertSeverity"] = isTotalZero
        ? "CRITICAL_TOTAL_ZERO"
        : affectedLocations.length > 0 && replenishSourceLocations.length > 0
        ? "LOCATION_STOCKOUT"
        : "BELOW_REORDER";

      alerts.push({
        productId: p.id,
        sku: p.sku,
        name: p.name,
        brandName: p.brand?.name ?? "Unbranded",
        categoryName: p.category?.name ?? "Uncategorized",
        itemKind,
        isWatchedHighVelocity: isWatched,
        currentStock: p.currentStock,
        reorderLevel: p.reorderLevel,
        minStock: p.minStock,
        outward30d: vel.out30,
        outward90d: vel.out90,
        alertSeverity,
        affectedLocations,
        replenishSourceLocations,
        locations,
      });
    }

    // Sort: Watched High-Velocity first, then CRITICAL_TOTAL_ZERO, then velocity descending
    alerts.sort((a, b) => {
      if (a.isWatchedHighVelocity !== b.isWatchedHighVelocity) {
        return a.isWatchedHighVelocity ? -1 : 1;
      }
      const rank = { CRITICAL_TOTAL_ZERO: 0, LOCATION_STOCKOUT: 1, BELOW_REORDER: 2 };
      if (rank[a.alertSeverity] !== rank[b.alertSeverity]) {
        return rank[a.alertSeverity] - rank[b.alertSeverity];
      }
      return b.outward90d - a.outward90d;
    });

    return successResponse({
      summary: {
        totalAlerts: alerts.length,
        criticalZeroCount: alerts.filter((a) => a.alertSeverity === "CRITICAL_TOTAL_ZERO").length,
        locationStockoutCount: alerts.filter((a) => a.alertSeverity === "LOCATION_STOCKOUT").length,
        watchedCount: alerts.filter((a) => a.isWatchedHighVelocity).length,
        modelsCount: alerts.filter((a) => a.itemKind === "MODEL").length,
        accessoriesCount: alerts.filter((a) => a.itemKind === "ACCESSORY_SPARE").length,
      },
      warehouses: warehouses.map((w) => ({ id: w.id, code: w.code, name: w.name })),
      alerts: alerts.slice(0, 100),
    });
  } catch (error) {
    if (error instanceof AuthError) return errorResponse(error.message, error.status);
    log.error("stock-out alerts failed", {
      message: error instanceof Error ? error.message : String(error),
    });
    return errorResponse("Failed to load stock-out alerts", 500);
  }
}

export async function PUT(req: NextRequest) {
  try {
    const user = await requireFeature("stock", "edit");
    const body = (await req.json()) as {
      productId?: string;
      watched?: boolean;
      reorderLevel?: number;
      minStock?: number;
    };

    if (!body.productId) {
      return errorResponse("productId is required", 400);
    }

    const product = await prisma.product.findUnique({
      where: { id: body.productId },
      select: { id: true, sku: true, name: true, tags: true, reorderLevel: true, minStock: true },
    });
    if (!product) {
      return errorResponse("Product not found", 404);
    }

    const tagSet = new Set(product.tags);
    if (body.watched === true) {
      tagSet.add("high-velocity");
    } else if (body.watched === false) {
      tagSet.delete("high-velocity");
      tagSet.delete("leadership-watch");
    }

    const nextReorderLevel =
      body.reorderLevel !== undefined
        ? Math.max(0, Math.floor(Number(body.reorderLevel)))
        : body.watched && product.reorderLevel === 0
        ? 2
        : product.reorderLevel;

    const nextMinStock =
      body.minStock !== undefined
        ? Math.max(0, Math.floor(Number(body.minStock)))
        : product.minStock;

    const updated = await prisma.product.update({
      where: { id: product.id },
      data: {
        tags: Array.from(tagSet),
        reorderLevel: nextReorderLevel,
        minStock: nextMinStock,
      },
      select: {
        id: true,
        sku: true,
        name: true,
        tags: true,
        reorderLevel: true,
        minStock: true,
        currentStock: true,
      },
    });

    await logActivity(prisma, {
      module: "stock",
      action: "updated",
      entityType: "Product",
      entityId: product.id,
      entityRef: product.sku,
      fromValue: `watched:${product.tags.includes("high-velocity")} | reorder:${product.reorderLevel}`,
      toValue: `watched:${updated.tags.includes("high-velocity")} | reorder:${updated.reorderLevel}`,
      details: `Leadership stock-out watch threshold updated for ${product.name}`,
      userId: user.id,
      userName: user.name,
    });

    return successResponse(updated);
  } catch (error) {
    if (error instanceof AuthError) return errorResponse(error.message, error.status);
    return errorResponse(
      error instanceof Error ? error.message : "Failed to update stock-out alert config",
      400
    );
  }
}
