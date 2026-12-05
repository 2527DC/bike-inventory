export const dynamic = "force-dynamic";

import { NextRequest } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { successResponse, errorResponse } from "@/lib/api-utils";
import { requireFeature, AuthError } from "@/lib/auth-helpers";
import { listWarehouses } from "@/lib/warehouses";
import { modeForKinds, docTypeForLane } from "@/lib/transfers/mode";
import { nextSequence } from "@/lib/sequence";
import { trfSeedSql, trfSequenceKey, currentTransferYm, TRF_SEQUENCE_PAD } from "@/lib/transfers/sequence";
import { logActivity } from "@/lib/activity-log";
import { notifyStockRequested } from "@/lib/approvals/actions/transfer";
import { createLogger } from "@/lib/logger";

const log = createLogger("transfer-orders:request");

const requestSchema = z.object({
  fromWarehouseId: z.string({ error: "Choose where to bring the stock from" }).min(1, "Choose where to bring the stock from"),
  // Only read for users with no fixed location (e.g. Admin). Pinned staff always request FOR
  // their own location — whatever arrives here is ignored for them.
  toWarehouseId: z.string().min(1).optional(),
  items: z
    .array(
      z.object({
        productId: z.string().min(1),
        quantity: z.number().int().min(1, "Quantity must be at least 1").max(999),
      })
    )
    .min(1, "Add at least one product"),
  notes: z.string().max(500).optional(),
});

/**
 * POST /api/transfer-orders/request — raise a STOCK REQUEST (request-only transfer flow).
 *
 * The person asks for stock FOR their own location (taken from login, `user.warehouseId`) and
 * names only where it should come from plus products and quantities. No direction, no bins, no
 * document. Nothing moves here: the source location scans and sends it (dispatch), and the
 * requester scans it in (receive).
 *
 * The order is written straight as APPROVED — there is no approval step for a request — which
 * also keeps it out of the approvals queue (`lib/approvals/pending.ts` lists PENDING only).
 * Managers and the source staff are notified instead (`notifyStockRequested`).
 */
export async function POST(req: NextRequest) {
  try {
    const user = await requireFeature("transfers", "create");
    const data = requestSchema.parse(await req.json());

    const destinationId = user.warehouseId ?? data.toWarehouseId ?? null;
    if (!destinationId) {
      return errorResponse("Choose which location this request is for.", 400);
    }

    const warehouses = await listWarehouses();
    const fromWh = warehouses.find((w) => w.id === data.fromWarehouseId);
    const toWh = warehouses.find((w) => w.id === destinationId);
    if (!fromWh) return errorResponse("The location to bring from is not active.", 400);
    if (!toWh) return errorResponse("Your location is not an active warehouse.", 400);
    if (fromWh.id === toWh.id) {
      return errorResponse("You cannot request stock from your own location.", 400);
    }

    // One line per product: the same product added twice is one request for the total.
    const qtyByProduct = new Map<string, number>();
    for (const item of data.items) {
      qtyByProduct.set(item.productId, (qtyByProduct.get(item.productId) ?? 0) + item.quantity);
    }
    const products = await prisma.product.findMany({
      where: { id: { in: [...qtyByProduct.keys()] } },
      select: { id: true, name: true },
    });
    if (products.length !== qtyByProduct.size) {
      return errorResponse("One of the products was not found.", 404);
    }
    const totalUnits = [...qtyByProduct.values()].reduce((s, q) => s + q, 0);

    const mode = modeForKinds(fromWh.kind, toWh.kind);
    const requiredDocType = docTypeForLane(fromWh, toWh);

    const order = await prisma.$transaction(async (tx) => {
      const ym = currentTransferYm();
      const prefix = `TRF-${ym}`;
      const seq = await nextSequence(tx, trfSequenceKey(ym), TRF_SEQUENCE_PAD, trfSeedSql(prefix));
      const orderNo = `${prefix}-${seq}`;

      const created = await tx.transferOrder.create({
        data: {
          orderNo,
          status: "APPROVED",
          notes: data.notes?.trim() || null,
          createdById: user.id,
          mode,
          fromStoreId: fromWh.storeId,
          toStoreId: toWh.storeId,
          fromWarehouseId: fromWh.id,
          toWarehouseId: toWh.id,
          requiredDocType,
          items: {
            create: [...qtyByProduct.entries()].map(([productId, quantity]) => ({
              productId,
              quantity,
              fromWarehouseId: fromWh.id,
              toWarehouseId: toWh.id,
            })),
          },
        },
        select: { id: true, orderNo: true },
      });

      await logActivity(tx, {
        module: "transfers",
        action: "requested",
        entityType: "TransferOrder",
        entityId: created.id,
        entityRef: created.orderNo,
        toValue: "APPROVED",
        details: `${toWh.name} requested ${totalUnits} unit(s) from ${fromWh.name}`,
        userId: user.id,
        userName: user.name,
      });

      return created;
    });

    log.info("stock request raised", {
      orderId: order.id,
      orderNo: order.orderNo,
      fromWarehouseId: fromWh.id,
      toWarehouseId: toWh.id,
      lines: qtyByProduct.size,
      units: totalUnits,
    });

    notifyStockRequested({
      orderId: order.id,
      orderNo: order.orderNo,
      actorId: user.id,
      actorName: user.name,
      fromWarehouseId: fromWh.id,
      fromName: fromWh.name,
      toName: toWh.name,
      units: totalUnits,
    });

    return successResponse(
      { id: order.id, orderNo: order.orderNo, fromName: fromWh.name, toName: toWh.name, units: totalUnits },
      201
    );
  } catch (error) {
    if (error instanceof AuthError) return errorResponse(error.message, error.status);
    if (error instanceof z.ZodError) {
      return errorResponse(error.issues[0]?.message ?? "Invalid stock request", 400);
    }
    const message = error instanceof Error ? error.message : "Failed to raise stock request";
    log.error("stock request failed", { message });
    return errorResponse(message, 400);
  }
}
