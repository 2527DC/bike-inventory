export const dynamic = "force-dynamic";
export const maxDuration = 60;

import { NextRequest } from "next/server";
import { prisma } from "@/lib/db";
import { successResponse, errorResponse } from "@/lib/api-utils";
import { requireFeature, AuthError } from "@/lib/auth-helpers";
import { getBooks, getZakya, type IntegrationClient } from "@/lib/integrations";
import {
  floorWarehouseForInvoice,
  listFloorWarehousesWithPrefix,
  deliveryFieldsFromInvoiceDetail,
} from "@/lib/deliveries/zoho-invoice";
import { toPlus91 } from "@/lib/phone";
import { getTodayIST } from "@/lib/services/timezone";
import { createLogger } from "@/lib/logger";

const log = createLogger("zoho:sync-sales");
const SALES_AUTOSYNC_KEY = "zoho_sales_autosync_v1";

/**
 * Idempotent Zoho sales-invoice sync for Outbound Deliveries (Q7 — 30-min external trigger).
 *
 * Accepts either:
 * - An authenticated operator holding `deliveries.fetch`
 * - A shared poller secret in `x-sync-key` matching `process.env.ZOHO_SYNC_SECRET`
 *   (so an external VPS systemd timer every 30 min needs no in-app cron or setInterval).
 */
export async function POST(req: NextRequest) {
  try {
    const syncSecret = process.env.ZOHO_SYNC_SECRET?.trim();
    const providedSecret = req.headers.get("x-sync-key")?.trim();
    const validKeyAuth = Boolean(syncSecret && providedSecret && providedSecret === syncSecret);

    if (!validKeyAuth) {
      await requireFeature("deliveries", "fetch");
    }

    const [zoho, zakya] = await Promise.all([getBooks(), getZakya()]);
    const client: IntegrationClient | null = zoho ?? zakya;
    if (!client) {
      return errorResponse("Zoho is not connected", 400);
    }

    const todayIst = getTodayIST();
    const yesterday = new Date(`${todayIst}T00:00:00+05:30`);
    yesterday.setUTCDate(yesterday.getUTCDate() - 1);
    const dateStart = yesterday.toISOString().slice(0, 10);

    const [floors, listRes] = await Promise.all([
      listFloorWarehousesWithPrefix(prisma),
      client.listInvoices(1, undefined, dateStart, todayIst),
    ]);

    const invoices = (listRes.invoices || []).filter(
      (inv) => inv.invoice_number && inv.status?.toLowerCase() !== "void"
    );

    const invoiceNos = invoices
      .map((i) => i.invoice_number)
      .filter((n): n is string => Boolean(n));

    const existingDeliveries = invoiceNos.length
      ? await prisma.delivery.findMany({
          where: { invoiceNo: { in: invoiceNos } },
          select: { invoiceNo: true },
        })
      : [];
    const alreadySet = new Set(existingDeliveries.map((d) => d.invoiceNo));

    let imported = 0;
    let skipped = 0;
    const errors: string[] = [];

    for (const summaryInv of invoices) {
      if (alreadySet.has(summaryInv.invoice_number)) {
        skipped++;
        continue;
      }

      try {
        const detail = await client.getInvoice(summaryInv.invoice_id);
        const inv = detail.invoice;
        if (!inv?.invoice_number) continue;

        const fields = deliveryFieldsFromInvoiceDetail(inv);
        const attribution = floorWarehouseForInvoice(fields.invoiceNo, floors);

        const rawPhone =
          fields.customerPhone ?? (summaryInv.phone?.trim() ? summaryInv.phone.trim() : null);

        await prisma.delivery.create({
          data: {
            ...fields,
            customerPhone: toPlus91(rawPhone),
            storeId: attribution?.storeId ?? null,
            warehouseId: attribution?.warehouseId ?? null,
            status: "PENDING",
          },
        });
        alreadySet.add(fields.invoiceNo);
        imported++;
      } catch (err) {
        errors.push(`${summaryInv.invoice_number}: ${err instanceof Error ? err.message : String(err)}`);
      }
    }

    const syncedAt = new Date().toISOString();
    await prisma.appSetting.upsert({
      where: { key: SALES_AUTOSYNC_KEY },
      update: {
        value: JSON.stringify({ lastSyncAt: syncedAt, imported, skipped, errors: errors.slice(0, 10) }),
      },
      create: {
        key: SALES_AUTOSYNC_KEY,
        value: JSON.stringify({ lastSyncAt: syncedAt, imported, skipped, errors: errors.slice(0, 10) }),
      },
    });

    log.info("zoho sales sync completed", { dateStart, dateEnd: todayIst, imported, skipped, errors: errors.length });
    return successResponse({ syncedAt, dateStart, dateEnd: todayIst, imported, skipped, errors });
  } catch (error) {
    if (error instanceof AuthError) return errorResponse(error.message, error.status);
    log.error("zoho sales sync failed", { message: error instanceof Error ? error.message : String(error) });
    return errorResponse(error instanceof Error ? error.message : "Failed to sync Zoho sales", 500);
  }
}
