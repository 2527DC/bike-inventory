export const dynamic = "force-dynamic";
export const runtime = "nodejs";
export const maxDuration = 60;

import { NextRequest } from "next/server";
import { errorResponse, successResponse } from "@/lib/api-utils";
import { AuthError, requireFeature } from "@/lib/auth-helpers";
import { pushInboundShipmentToZoho } from "@/lib/inward/zoho-push";

/**
 * POST /api/inbound/[id]/push-zoho
 *
 * Push (or retry pushing) an Inward shipment + its pre-generated `{CAT}-{SKU}-{N}` serial
 * numbers to Zoho Inventory / Zakya POS / Zoho Books and return the exact verified outcome.
 */
export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    await requireFeature("inbound", "create");
    const { id } = await params;
    const body = await req.json().catch(() => ({}));
    const taxType = body?.taxType === "IGST" || body?.taxType === "CGST_SGST" ? body.taxType : undefined;

    const pushResult = await pushInboundShipmentToZoho(id, { taxType });
    if (!pushResult.ok) {
      return successResponse({ pushResult }, 200);
    }
    return successResponse({ pushResult });
  } catch (error) {
    if (error instanceof AuthError) return errorResponse(error.message, error.status);
    return errorResponse(error instanceof Error ? error.message : "Failed to push to Zoho", 500);
  }
}
