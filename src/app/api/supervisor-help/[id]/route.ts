export const dynamic = "force-dynamic";

import { NextRequest } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { successResponse, errorResponse } from "@/lib/api-utils";
import { requireAuth, AuthError } from "@/lib/auth-helpers";
import { userCan, assertApprovalHierarchy } from "@/lib/rbac";
import { logActivity } from "@/lib/activity-log";
import { createLogger } from "@/lib/logger";

const log = createLogger("api:supervisor-help:id");

const resolveHelpSchema = z.object({
  action: z.enum(["OVERRIDE", "RESOLVE", "DISMISS"]),
  resolutionNote: z.string().trim().max(1000).optional(),
});

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = await requireAuth();
    const { id } = await params;

    const parsed = resolveHelpSchema.safeParse(await req.json());
    if (!parsed.success) {
      return errorResponse(parsed.error.issues[0]?.message ?? "Invalid action", 400);
    }
    const { action, resolutionNote } = parsed.data;

    const existing = await prisma.supervisorHelpRequest.findUnique({
      where: { id },
      select: {
        id: true,
        moduleKey: true,
        recordId: true,
        recordRef: true,
        requesterId: true,
        status: true,
      },
    });
    if (!existing) return errorResponse("Help request not found", 404);
    if (existing.status !== "OPEN") {
      return errorResponse(`This request is already ${existing.status.toLowerCase()}.`, 409);
    }

    const canApprove = await userCan(user.id, existing.moduleKey, "approve");
    if (!canApprove) {
      return errorResponse(`You do not have permission to resolve ${existing.moduleKey} help requests`, 403);
    }

    if (action !== "DISMISS" && existing.requesterId === user.id) {
      return errorResponse("Self-override is blocked: another supervisor must approve or resolve this.", 403);
    }

    if (action !== "DISMISS") {
      const tierCheck = await assertApprovalHierarchy(user.id, existing.requesterId);
      if (!tierCheck.ok) return errorResponse(tierCheck.error, 403);
    }

    const nextStatus =
      action === "OVERRIDE" ? "OVERRIDDEN" : action === "RESOLVE" ? "RESOLVED" : "DISMISSED";

    const updated = await prisma.$transaction(async (tx) => {
      const row = await tx.supervisorHelpRequest.update({
        where: { id },
        data: {
          status: nextStatus,
          resolvedById: user.id,
          resolutionNote: resolutionNote || null,
          resolvedAt: new Date(),
        },
        include: {
          requester: { select: { id: true, name: true } },
          resolvedBy: { select: { id: true, name: true } },
        },
      });

      await logActivity(tx, {
        module: existing.moduleKey,
        action: nextStatus.toLowerCase(),
        entityType: "SupervisorHelpRequest",
        entityId: row.id,
        entityRef: existing.recordRef || existing.recordId,
        fromValue: "OPEN",
        toValue: nextStatus,
        details: resolutionNote || null,
        userId: user.id,
        userName: user.name,
      });

      return row;
    });

    log.info("supervisor help resolved", {
      helpId: id,
      moduleKey: existing.moduleKey,
      status: nextStatus,
      resolvedById: user.id,
    });
    return successResponse(updated);
  } catch (error) {
    if (error instanceof AuthError) return errorResponse(error.message, error.status);
    log.error("resolve supervisor help failed", {
      error: error instanceof Error ? error.message : String(error),
    });
    return errorResponse("Failed to update help request", 500);
  }
}
