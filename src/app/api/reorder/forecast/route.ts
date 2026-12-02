export const dynamic = "force-dynamic";

import { NextRequest } from "next/server";
import { prisma } from "@/lib/db";
import { successResponse, errorResponse } from "@/lib/api-utils";
import { requireFeature, AuthError } from "@/lib/auth-helpers";
import { createLogger } from "@/lib/logger";

const log = createLogger("api:reorder:forecast");

export interface ProductDemandForecast {
  productId: string;
  sku: string;
  name: string;
  brandName: string;
  categoryName: string;
  currentStock: number;
  reservedStock: number;
  availableStock: number;
  reorderLevel: number;
  reorderQty: number;
  leadDays: number;
  sourceWindow: {
    from30d: string;
    from90d: string;
    asOf: string;
    earliestObservedAt: string | null;
    observedSpanDays: number;
  };
  observed: {
    outwardUnits30d: number;
    outwardUnits90d: number;
    inwardUnits90d: number;
    waitingPreBookings: number;
    dailyVelocity30d: number;
    dailyVelocity90d: number;
  };
  forecast: {
    horizonDays: number;
    blendedDailyRate: number;
    leadTimeDemandUnits: number;
    projected30dDemandUnits: number;
    daysOfCover: number | null;
    suggestedOrderQty: number;
    confidence: "HIGH_90D" | "MODERATE_30D" | "LIMITED_HISTORY" | "NO_RECENT_SALES";
    missingHistoryNote: string | null;
    advisoryNote: string;
  };
}

export async function GET(req: NextRequest) {
  try {
    await requireFeature("reorder", "view");
    const { searchParams } = new URL(req.url);
    const productId = searchParams.get("productId") || undefined;
    const brandId = searchParams.get("brandId") || undefined;

    const now = new Date();
    const d30 = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
    const d90 = new Date(now.getTime() - 90 * 24 * 60 * 60 * 1000);

    const products = await prisma.product.findMany({
      where: {
        status: "ACTIVE",
        ...(productId && { id: productId }),
        ...(brandId && { brandId }),
      },
      select: {
        id: true,
        sku: true,
        name: true,
        currentStock: true,
        reservedStock: true,
        reorderLevel: true,
        reorderQty: true,
        createdAt: true,
        brand: { select: { id: true, name: true, leadDays: true } },
        category: { select: { id: true, name: true } },
      },
      take: productId ? 1 : 250,
      orderBy: [{ currentStock: "asc" }, { name: "asc" }],
    });

    if (products.length === 0) {
      return successResponse({
        asOf: now.toISOString(),
        window30dStart: d30.toISOString(),
        window90dStart: d90.toISOString(),
        items: [],
      });
    }

    const productIds = products.map((p) => p.id);

    const [txns90d, earliestTxns, preBookings, recentDeliveries] = await Promise.all([
      prisma.inventoryTransaction.findMany({
        where: {
          productId: { in: productIds },
          createdAt: { gte: d90 },
        },
        select: {
          productId: true,
          type: true,
          quantity: true,
          createdAt: true,
        },
      }),
      prisma.inventoryTransaction.groupBy({
        by: ["productId"],
        where: { productId: { in: productIds } },
        _min: { createdAt: true },
      }),
      prisma.preBooking.findMany({
        where: { status: { in: ["WAITING", "MATCHED"] } },
        select: { productName: true, brandId: true },
      }),
      prisma.delivery.findMany({
        where: {
          createdAt: { gte: d90 },
        },
        select: {
          createdAt: true,
          lineItems: true,
        },
        take: 500,
      }),
    ]);

    const earliestMap = new Map<string, Date>();
    for (const row of earliestTxns) {
      if (row._min.createdAt) earliestMap.set(row.productId, row._min.createdAt);
    }

    // Aggregate outward & inward transactions per product
    const statsMap = new Map<
      string,
      { out30: number; out90: number; in90: number }
    >();
    for (const pid of productIds) {
      statsMap.set(pid, { out30: 0, out90: 0, in90: 0 });
    }

    for (const t of txns90d) {
      const st = statsMap.get(t.productId);
      if (!st) continue;
      const qty = Math.abs(t.quantity || 0);
      if (t.type === "OUTWARD") {
        st.out90 += qty;
        if (t.createdAt >= d30) st.out30 += qty;
      } else if (t.type === "INWARD") {
        st.in90 += qty;
      }
    }

    // Also inspect Delivery lineItems SKU matches in case an invoice was imported before stock transaction
    const skuToProductId = new Map<string, string>();
    for (const p of products) {
      skuToProductId.set(p.sku.toUpperCase(), p.id);
    }

    const deliveryOutMap = new Map<string, { d30: number; d90: number }>();
    for (const pid of productIds) {
      deliveryOutMap.set(pid, { d30: 0, d90: 0 });
    }

    for (const del of recentDeliveries) {
      if (!Array.isArray(del.lineItems)) continue;
      for (const rawLine of del.lineItems as Array<{ sku?: string; quantity?: number }>) {
        const sku = (rawLine?.sku || "").toUpperCase();
        const pid = skuToProductId.get(sku);
        if (!pid) continue;
        const qty = Math.max(0, Number(rawLine?.quantity) || 0);
        const rec = deliveryOutMap.get(pid);
        if (!rec) continue;
        rec.d90 += qty;
        if (del.createdAt >= d30) rec.d30 += qty;
      }
    }

    const items: ProductDemandForecast[] = products.map((p) => {
      const txnStats = statsMap.get(p.id) ?? { out30: 0, out90: 0, in90: 0 };
      const delStats = deliveryOutMap.get(p.id) ?? { d30: 0, d90: 0 };

      // Use max of recorded outward transactions vs delivery invoice lines to avoid double counting
      const outwardUnits30d = Math.max(txnStats.out30, delStats.d30);
      const outwardUnits90d = Math.max(txnStats.out90, delStats.d90);
      const inwardUnits90d = txnStats.in90;

      const nameUpper = p.name.toUpperCase();
      const skuUpper = p.sku.toUpperCase();
      const waitingPreBookings = preBookings.filter((pb) => {
        const pbName = pb.productName.toUpperCase();
        return pbName.includes(skuUpper) || pbName.includes(nameUpper) || nameUpper.includes(pbName);
      }).length;

      const earliestDate = earliestMap.get(p.id) ?? p.createdAt;
      const observedSpanDays = Math.max(
        1,
        Math.floor((now.getTime() - earliestDate.getTime()) / (24 * 60 * 60 * 1000))
      );

      const dailyVelocity30d = Number((outwardUnits30d / 30).toFixed(2));
      const dailyVelocity90d = Number((outwardUnits90d / 90).toFixed(2));

      // Blended rate weights recent 30d (60%) + 90d baseline (40%)
      const blendedDailyRate = Number(
        (dailyVelocity30d * 0.6 + dailyVelocity90d * 0.4).toFixed(2)
      );

      const leadDays = p.brand?.leadDays ?? 7;
      const leadTimeDemandUnits = Math.ceil(blendedDailyRate * leadDays) + waitingPreBookings;
      const projected30dDemandUnits = Math.ceil(blendedDailyRate * 30) + waitingPreBookings;

      const availableStock = Math.max(0, p.currentStock - p.reservedStock);
      const daysOfCover =
        blendedDailyRate > 0 ? Math.round(availableStock / blendedDailyRate) : null;

      // Suggested order covers 30d projected demand + lead time buffer minus available stock
      const targetCoverUnits = Math.max(
        p.reorderLevel + p.reorderQty,
        projected30dDemandUnits + Math.ceil(blendedDailyRate * leadDays)
      );
      const suggestedOrderQty = Math.max(0, targetCoverUnits - availableStock);

      let confidence: ProductDemandForecast["forecast"]["confidence"] = "HIGH_90D";
      let missingHistoryNote: string | null = null;

      if (outwardUnits90d === 0 && waitingPreBookings === 0) {
        confidence = "NO_RECENT_SALES";
        missingHistoryNote =
          observedSpanDays < 30
            ? `Catalog item added ${observedSpanDays}d ago (< 30d history) with 0 recorded outward movements.`
            : "0 outward sales observed in the last 90 days; forecast relies on static reorder thresholds.";
      } else if (observedSpanDays < 30) {
        confidence = "LIMITED_HISTORY";
        missingHistoryNote = `Only ${observedSpanDays} days of transaction history available (< 30d window).`;
      } else if (observedSpanDays < 90) {
        confidence = "MODERATE_30D";
        missingHistoryNote = `Partial 90-day history (${observedSpanDays}d observed since ${earliestDate.toISOString().slice(0, 10)}).`;
      }

      return {
        productId: p.id,
        sku: p.sku,
        name: p.name,
        brandName: p.brand?.name ?? "Unbranded",
        categoryName: p.category?.name ?? "Uncategorized",
        currentStock: p.currentStock,
        reservedStock: p.reservedStock,
        availableStock,
        reorderLevel: p.reorderLevel,
        reorderQty: p.reorderQty,
        leadDays,
        sourceWindow: {
          from30d: d30.toISOString().slice(0, 10),
          from90d: d90.toISOString().slice(0, 10),
          asOf: now.toISOString().slice(0, 10),
          earliestObservedAt: earliestDate.toISOString().slice(0, 10),
          observedSpanDays,
        },
        observed: {
          outwardUnits30d,
          outwardUnits90d,
          inwardUnits90d,
          waitingPreBookings,
          dailyVelocity30d,
          dailyVelocity90d,
        },
        forecast: {
          horizonDays: 30,
          blendedDailyRate,
          leadTimeDemandUnits,
          projected30dDemandUnits,
          daysOfCover,
          suggestedOrderQty,
          confidence,
          missingHistoryNote,
          advisoryNote:
            "Advisory demand forecast derived from observed outward movements and open pre-bookings — not guaranteed demand.",
        },
      };
    });

    log.debug("demand forecast generated", { count: items.length, productId });

    return successResponse({
      asOf: now.toISOString().slice(0, 10),
      window30dStart: d30.toISOString().slice(0, 10),
      window90dStart: d90.toISOString().slice(0, 10),
      disclaimer:
        "Observed sales reflect recorded outward transactions & invoices. Forecast values are advisory projections and never guaranteed demand.",
      items,
    });
  } catch (error) {
    if (error instanceof AuthError) return errorResponse(error.message, error.status);
    log.error("demand forecast failed", {
      message: error instanceof Error ? error.message : String(error),
    });
    return errorResponse(
      error instanceof Error ? error.message : "Failed to compute demand forecast",
      500
    );
  }
}
