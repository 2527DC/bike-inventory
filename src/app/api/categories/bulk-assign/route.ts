export const dynamic = "force-dynamic";

import { NextRequest } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { errorResponse, successResponse } from "@/lib/api-utils";
import { AuthError, requireFeature } from "@/lib/auth-helpers";
import { logActivity } from "@/lib/activity-log";
import { createLogger } from "@/lib/logger";

const log = createLogger("categories:bulk-assign");

const bulkAssignSchema = z.object({
  items: z
    .array(
      z.object({
        productId: z.string().min(1),
        action: z.enum(["MOVE", "DEACTIVATE", "ACTIVATE"]),
        targetCategoryId: z.string().nullable().optional(),
      })
    )
    .min(1, "Select at least one product")
    .max(250),
});

/**
 * POST /api/categories/bulk-assign
 * Applies user-approved product category moves or active/inactive status changes in one transaction.
 */
export async function POST(req: NextRequest) {
  try {
    const user = await requireFeature("categories", "edit");
    const parsed = bulkAssignSchema.safeParse(await req.json().catch(() => null));
    if (!parsed.success) {
      return errorResponse(parsed.error.issues[0]?.message ?? "Invalid bulk assignment", 400);
    }

    const { items } = parsed.data;
    const targetIds = [
      ...new Set(
        items
          .filter((i) => i.action === "MOVE" && i.targetCategoryId)
          .map((i) => i.targetCategoryId!)
      ),
    ];

    if (targetIds.length > 0) {
      const validTargets = await prisma.category.findMany({
        where: { id: { in: targetIds }, isActive: true },
        select: { id: true },
      });
      if (validTargets.length !== targetIds.length) {
        return errorResponse("One or more target categories do not exist or are inactive", 400);
      }
    }

    const summary = await prisma.$transaction(async (tx) => {
      let moved = 0;
      let deactivated = 0;
      let activated = 0;

      for (const item of items) {
        if (item.action === "MOVE" && item.targetCategoryId) {
          await tx.product.update({
            where: { id: item.productId },
            data: { categoryId: item.targetCategoryId },
          });
          moved += 1;
        } else if (item.action === "DEACTIVATE") {
          await tx.product.update({
            where: { id: item.productId },
            data: { status: "INACTIVE" },
          });
          deactivated += 1;
        } else if (item.action === "ACTIVATE") {
          await tx.product.update({
            where: { id: item.productId },
            data: { status: "ACTIVE" },
          });
          activated += 1;
        }
      }

      await logActivity(tx, {
        module: "categories",
        action: "bulk_reclassified",
        entityType: "Category",
        entityId: targetIds[0] ?? items[0].productId,
        details: `Moved ${moved}, deactivated ${deactivated}, activated ${activated} product(s)`,
        userId: user.id,
        userName: user.name,
      });

      return { moved, deactivated, activated };
    });

    log.info("bulk category assignment completed", summary);
    return successResponse(summary);
  } catch (error) {
    if (error instanceof AuthError) return errorResponse(error.message, error.status);
    return errorResponse(error instanceof Error ? error.message : "Bulk update failed", 500);
  }
}
