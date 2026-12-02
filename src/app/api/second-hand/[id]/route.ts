export const dynamic = "force-dynamic";

import { NextRequest } from "next/server";
import { prisma } from "@/lib/db";
import { successResponse, errorResponse } from "@/lib/api-utils";
import { requireFeature, AuthError } from "@/lib/auth-helpers";
import { userCan } from "@/lib/rbac";
import { z } from "zod";
import {
  evaluatePublicationEligibility,
  getGaragePublicationRegistry,
  resolvePhysicalAvailability,
} from "@/lib/second-hand/garage-storefront";

const updateSchema = z.object({
  name: z.string().min(1).optional(),
  size: z.string().nullable().optional(),
  condition: z.enum(["EXCELLENT", "GOOD", "FAIR", "SCRAP"]).optional(),
  sellingPrice: z.number().min(0).nullable().optional(),
  photoUrl: z.string().min(1).optional(),
  photoUrls: z.array(z.string().min(1)).optional(),
  status: z.enum(["IN_STOCK", "RESERVED", "SOLD", "OUT_OF_STOCK"]).optional(),
  soldToName: z.string().optional(),
  soldToPhone: z.string().optional(),
  soldInvoiceNo: z.string().optional(),
  notes: z.string().nullable().optional(),
  isArchived: z.boolean().optional(),
});

// GET: Detail
export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = await requireFeature("second_hand", "view");
    const { id } = await params;

    const [cycle, registry] = await Promise.all([
      prisma.secondHandCycle.findUnique({
        where: { id },
        include: {
          bin: { select: { code: true, name: true, location: true } },
          createdBy: { select: { name: true } },
          verifiedBy: { select: { name: true } },
        },
      }),
      getGaragePublicationRegistry(),
    ]);

    if (!cycle) return errorResponse("Not found", 404);

    const pubEntry = registry[cycle.id] ?? null;
    const eligibility = evaluatePublicationEligibility(cycle, pubEntry);
    const availability = resolvePhysicalAvailability(cycle.status);

    const enriched = {
      ...cycle,
      garagePublication: {
        publicationStatus: eligibility.publicationStatus,
        isPubliclyVisible: eligibility.isPubliclyVisible,
        eligibilityReasons: eligibility.reasons,
        availabilityStatus: availability.availabilityStatus,
        publicationEntry: pubEntry,
      },
    };

    // Hide cost/price from non-admin
    if (!(await userCan(user.id, "second_hand", "approve"))) {
      const { costPrice: _costPrice, sellingPrice: _sellingPrice, ...rest } = enriched;
      return successResponse(rest);
    }
    return successResponse(enriched);
  } catch (error) {
    if (error instanceof AuthError) return errorResponse(error.message, error.status);
    return errorResponse(error instanceof Error ? error.message : "Failed", 500);
  }
}

// PUT: Update (edit fields, set selling price, mark reserved/sold)
export async function PUT(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = await requireFeature("second_hand", "edit");
    const { id } = await params;
    const body = await req.json();
    const data = updateSchema.parse(body);

    const existing = await prisma.secondHandCycle.findUnique({ where: { id } });
    if (!existing) return errorResponse("Not found", 404);

    // Only ADMIN can set selling price
    if (data.sellingPrice !== undefined && !(await userCan(user.id, "second_hand", "approve"))) {
      return errorResponse("Only admin can set selling price", 403);
    }

    // Only ADMIN can archive
    if (data.isArchived !== undefined && !(await userCan(user.id, "second_hand", "approve"))) {
      return errorResponse("Only admin can archive cycles", 403);
    }

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const updateData: any = {};

    if (data.name !== undefined) updateData.name = data.name;
    if (data.size !== undefined) updateData.size = data.size;
    if (data.condition !== undefined) updateData.condition = data.condition;
    if (data.sellingPrice !== undefined) updateData.sellingPrice = data.sellingPrice;
    if (data.photoUrl !== undefined) updateData.photoUrl = data.photoUrl;
    if (data.photoUrls !== undefined) updateData.photoUrls = data.photoUrls;
    if (data.notes !== undefined) updateData.notes = data.notes;
    if (data.isArchived !== undefined) updateData.isArchived = data.isArchived;

    // Physical availability updates
    if (data.status === "SOLD" || data.status === "OUT_OF_STOCK") {
      updateData.status = "SOLD";
      updateData.soldAt = existing.soldAt || new Date();
      if (data.soldToName !== undefined) updateData.soldToName = data.soldToName || null;
      if (data.soldToPhone !== undefined) updateData.soldToPhone = data.soldToPhone || null;
      if (data.soldInvoiceNo !== undefined) updateData.soldInvoiceNo = data.soldInvoiceNo || null;
    } else if (data.status === "RESERVED") {
      updateData.status = "RESERVED";
    } else if (data.status === "IN_STOCK") {
      updateData.status = "IN_STOCK";
      updateData.soldAt = null;
      updateData.soldToName = null;
      updateData.soldToPhone = null;
      updateData.soldInvoiceNo = null;
    }

    const updated = await prisma.secondHandCycle.update({
      where: { id },
      data: updateData,
      include: {
        bin: { select: { code: true, name: true, location: true } },
        createdBy: { select: { name: true } },
        verifiedBy: { select: { name: true } },
      },
    });

    const registry = await getGaragePublicationRegistry();
    const pubEntry = registry[updated.id] ?? null;
    const eligibility = evaluatePublicationEligibility(updated, pubEntry);
    const availability = resolvePhysicalAvailability(updated.status);

    return successResponse({
      ...updated,
      garagePublication: {
        publicationStatus: eligibility.publicationStatus,
        isPubliclyVisible: eligibility.isPubliclyVisible,
        eligibilityReasons: eligibility.reasons,
        availabilityStatus: availability.availabilityStatus,
        publicationEntry: pubEntry,
      },
    });
  } catch (error) {
    if (error instanceof AuthError) return errorResponse(error.message, error.status);
    return errorResponse(error instanceof Error ? error.message : "Failed", 400);
  }
}
