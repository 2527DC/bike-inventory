export const dynamic = "force-dynamic";
export const maxDuration = 60;

import { NextRequest } from "next/server";
import { prisma } from "@/lib/db";
import { successResponse, errorResponse } from "@/lib/api-utils";
import { requireAnyFeature, AuthError } from "@/lib/auth-helpers";
import { createLogger } from "@/lib/logger";
import { toAiErrorResponse, aiErrorKind } from "@/lib/ai";
import { parseVendorInvoiceWithAI } from "@/lib/invoice-extraction/parse";
import { matchLineItemsToProducts } from "@/lib/invoice-extraction/match-products";

const log = createLogger("purchase-orders:invoice-extract");

export async function POST(req: NextRequest) {
  try {
    await requireAnyFeature([
      { module: "purchase_orders", action: "create" },
      { module: "inbound", action: "create" },
    ]);

    const formData = await req.formData();
    const file = formData.get("file");

    if (!(file instanceof File) || file.size === 0) {
      return errorResponse("No invoice file uploaded", 400);
    }

    const lowerName = file.name.toLowerCase();
    const allowed = [".pdf", ".png", ".jpg", ".jpeg", ".webp"];
    if (!allowed.some((ext) => lowerName.endsWith(ext))) {
      return errorResponse("Unsupported file type. Please upload a PDF or an invoice image (.png, .jpg, .webp).", 400);
    }

    const bytes = await file.arrayBuffer();
    log.debug("starting AI invoice extraction", { fileName: file.name, bytes: bytes.byteLength });

    let extracted;
    try {
      extracted = await parseVendorInvoiceWithAI(bytes, file.name);
    } catch (e) {
      const aiRes = toAiErrorResponse(e);
      if (aiRes) return aiRes;
      log.warn("invoice extraction failed", { fileName: file.name, kind: aiErrorKind(e), message: e instanceof Error ? e.message : String(e) });
      return errorResponse(e instanceof Error ? e.message : "Could not read the invoice file with AI", 400);
    }

    // 1. Resolve matching vendor in our database
    let matchedVendor = null;
    const gstin = extracted.vendor.gstin?.trim();
    if (gstin && gstin.length >= 10) {
      matchedVendor = await prisma.vendor.findFirst({
        where: {
          OR: [
            { gstin: { equals: gstin, mode: "insensitive" } },
            // In case of slight state code variation or PAN match (first 10 chars of GSTIN)
            { gstin: { contains: gstin.slice(2, 12), mode: "insensitive" } },
          ],
        },
        select: { id: true, name: true, gstin: true, zohoVendorId: true },
      });
    }

    if (!matchedVendor && extracted.vendor.name) {
      const vName = extracted.vendor.name.trim();
      matchedVendor = await prisma.vendor.findFirst({
        where: {
          OR: [
            { name: { equals: vName, mode: "insensitive" } },
            { name: { contains: vName.slice(0, 10), mode: "insensitive" } },
          ],
        },
        select: { id: true, name: true, gstin: true, zohoVendorId: true },
      });
    }

    // 2. Match line items to existing catalog products (rules + AI semantic matching)
    const productNames = extracted.lineItems.map((li) => li.name || "");
    const matchResults = await matchLineItemsToProducts(productNames, matchedVendor?.id);

    const enrichedLineItems = extracted.lineItems.map((li, idx) => {
      const match = matchResults[idx];
      return {
        ...li,
        matchedProductId: match?.matchedProductId || null,
        matchedProductName: match?.matchedProductName || null,
        matchedProductSku: match?.matchedProductSku || null,
        matchStatus: match?.matchStatus ?? "new",
      };
    });

    // Convert bytes to base64 so client can carry it for Zoho attachment on submit
    const fileBase64 = Buffer.from(bytes).toString("base64");

    return successResponse({
      ...extracted,
      lineItems: enrichedLineItems,
      matchedVendor: matchedVendor || null,
      fileBase64,
      fileName: file.name,
    });
  } catch (error) {
    if (error instanceof AuthError) return errorResponse(error.message, error.status);
    log.error("invoice extract route error", { error: error instanceof Error ? error.message : String(error) });
    return errorResponse(error instanceof Error ? error.message : "Failed to process invoice", 500);
  }
}
