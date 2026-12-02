export const dynamic = "force-dynamic";

import { NextRequest } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { successResponse, errorResponse } from "@/lib/api-utils";
import { requireFeature, AuthError } from "@/lib/auth-helpers";
import { userCan } from "@/lib/rbac";
import { logActivity } from "@/lib/activity-log";
import { createLogger } from "@/lib/logger";

const log = createLogger("assembly:complete");

const completeBodySchema = z.object({
  photoUrl: z.string().optional(),
  destinationBinId: z.string().optional(),
  frameNumber: z.string().max(100).optional(),
  notes: z.string().max(1000).optional(),
});

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = await requireFeature("assembly", "edit");
    const { id } = await params;
    const parsed = completeBodySchema.safeParse(await req.json().catch(() => null));
    if (!parsed.success) {
      const issue = parsed.error.issues[0];
      log.warn("complete refused", { taskId: id, field: issue?.path.join("."), code: issue?.code });
      return errorResponse(issue?.message ?? "Invalid completion", 400);
    }
    const { photoUrl, destinationBinId, frameNumber, notes } = parsed.data;

    const task = await prisma.assemblyTask.findUnique({
      where: { id },
      include: {
        unit: {
          include: {
            product: { select: { id: true, name: true, sku: true } },
          },
        },
        assignedTo: { select: { id: true, name: true } },
      },
    });

    if (!task) return errorResponse("Assembly task not found", 404);

    const isSupervisor = await userCan(user.id, "assembly", "approve");
    if (!isSupervisor && task.assignedToId !== user.id) {
      log.warn("complete refused", { taskId: id, reason: "not assignee", userId: user.id });
      return errorResponse("You can only complete tasks assigned to you", 403);
    }

    if (task.status === "COMPLETED") {
      return errorResponse("Task is already completed", 400);
    }
    if (task.status === "CANCELLED" || !["PENDING", "IN_PROGRESS", "ON_HOLD"].includes(task.status)) {
      log.warn("complete refused: task cancelled or not open", { taskId: id, status: task.status });
      return errorResponse("Cannot complete a cancelled assembly task", 400);
    }
    if (["SOLD", "LOST", "RESET", "TRANSFERRED", "ASSEMBLED"].includes(task.unit.status)) {
      log.warn("complete refused: unit no longer buildable", {
        taskId: id,
        unitId: task.unitId,
        unitStatus: task.unit.status,
      });
      return errorResponse(
        `Cannot complete assembly: cycle ${task.unit.unitCode} is already ${task.unit.status.toLowerCase()}`,
        409
      );
    }

    const finalPhotoUrl = photoUrl?.trim() || task.photoUrl?.trim() || "";
    if (!finalPhotoUrl) {
      log.warn("complete refused: photo required", { taskId: id, userId: user.id });
      return errorResponse("A build photo is required to complete assembly", 400);
    }

    // Calculate final hold seconds if it was ON_HOLD
    let finalHoldAdd = 0;
    if (task.status === "ON_HOLD" && task.holdStartedAt) {
      finalHoldAdd = Math.max(0, Math.round((Date.now() - new Date(task.holdStartedAt).getTime()) / 1000));
    }

    const completedAt = new Date();

    const result = await prisma.$transaction(async (tx) => {
      // 1. Claim AssemblyTask completion atomically so a concurrent cancel or double-submit cannot pass
      const taskClaim = await tx.assemblyTask.updateMany({
        where: { id, status: { in: ["PENDING", "IN_PROGRESS", "ON_HOLD"] } },
        data: {
          status: "COMPLETED",
          completedAt,
          photoUrl: finalPhotoUrl,
          notes: notes?.trim() || task.notes,
          holdStartedAt: null,
          totalHoldSeconds: { increment: finalHoldAdd },
        },
      });
      if (taskClaim.count !== 1) {
        throw new Error("Assembly task is no longer open for completion.");
      }

      // 2. Update InventoryUnit only if still live and unbuilt (never revive a SOLD/LOST/TRANSFERRED unit)
      const targetBinId = destinationBinId || task.unit.binId;
      const unitClaim = await tx.inventoryUnit.updateMany({
        where: {
          id: task.unitId,
          status: { in: ["RECEIVED", "PUT_AWAY", "ASSIGNED", "IN_ASSEMBLY", "RESERVED", "RETURNED", "DAMAGED"] },
        },
        data: {
          status: "ASSEMBLED",
          assembledById: task.assignedToId,
          assembledAt: completedAt,
          assemblyLevel: task.level,
          frameNumber: frameNumber?.trim() || task.unit.frameNumber || null,
          binId: targetBinId,
        },
      });
      if (unitClaim.count !== 1) {
        throw new Error(`Cycle ${task.unit.unitCode} is no longer in a buildable state.`);
      }

      const updatedTask = await tx.assemblyTask.findUniqueOrThrow({ where: { id } });

      // 3. If relocated to a destination bin, log movement
      if (destinationBinId && destinationBinId !== task.unit.binId) {
        await tx.binMovementLog.create({
          data: {
            warehouseId: task.warehouseId,
            unitId: task.unitId,
            productId: task.unit.productId,
            quantity: 1,
            fromBinId: task.unit.binId,
            toBinId: destinationBinId,
            reason: `Assembled cycle moved to destination bin by ${task.assignedTo.name}`,
            movedById: user.id,
          },
        });
      }

      // 4. Backward-compatible earn-sync: Write AssemblyLog so mechanic payroll/incentives credit automatically
      await tx.assemblyLog.create({
        data: {
          mechanicId: task.assignedToId,
          assemblyType: task.level,
          bikeModel: task.unit.product.name,
          notes: `Build completed on Assembly Line (${task.unit.unitCode})`,
          photos: [finalPhotoUrl],
          createdAt: completedAt,
        },
      });

      // 5. Defect 5 (plan 1709): the build is recorded in the activity log too.
      await logActivity(tx, {
        module: "assembly",
        action: "status_changed",
        entityType: "AssemblyTask",
        entityId: id,
        entityRef: task.unit.unitCode,
        fromValue: task.status,
        toValue: "COMPLETED",
        details: `Build completed by ${task.assignedTo.name}${destinationBinId && destinationBinId !== task.unit.binId ? " and moved to a destination bin" : ""}`,
        userId: user.id,
        userName: user.name,
      });

      return updatedTask;
    });

    log.info("build completed", { taskId: id, unitId: task.unitId, mechanicId: task.assignedToId, holdSeconds: result.totalHoldSeconds });
    return successResponse(result);
  } catch (error) {
    if (error instanceof AuthError) return errorResponse(error.message, error.status);
    log.error("complete failed", { message: error instanceof Error ? error.message : String(error) });
    return errorResponse(error instanceof Error ? error.message : "Failed to complete assembly task", 500);
  }
}
