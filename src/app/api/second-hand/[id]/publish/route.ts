export const dynamic = "force-dynamic";

import { NextRequest } from "next/server";
import { prisma } from "@/lib/db";
import { successResponse, errorResponse } from "@/lib/api-utils";
import { requireFeature, AuthError } from "@/lib/auth-helpers";
import { userCan } from "@/lib/rbac";
import { createLogger } from "@/lib/logger";
import {
  PUBLIC_SECOND_HAND_SELECT,
  computeCycleMediaSignature,
  computeDefectsSignature,
  computeVideoSignature,
  evaluatePublicationEligibility,
  garagePublishActionSchema,
  getGaragePublicationRegistry,
  resolvePhysicalAvailability,
  upsertGaragePublicationEntry,
  type GaragePublicationEntry,
} from "@/lib/second-hand/garage-storefront";

/**
 * Digital Garage Storefront Publication & Owner Approval Control
 * (`GET` / `POST /api/second-hand/[id]/publish`).
 *
 * Governance rules:
 * - Viewing publication status requires `second_hand.view`.
 * - Saving a draft (`SAVE_DRAFT`) or submitting for owner review (`SUBMIT_FOR_APPROVAL`)
 *   requires `second_hand.edit` and NEVER exposes the bicycle publicly.
 * - Approving & publishing (`PUBLISH`) or unpublishing (`UNPUBLISH`) strictly requires
 *   `second_hand.approve` (Owner / authorized approver grant in RBAC).
 */
const log = createLogger("second-hand:publish");

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    await requireFeature("second_hand", "view");
    const { id } = await params;

    const cycle = await prisma.secondHandCycle.findUnique({
      where: { id },
      select: PUBLIC_SECOND_HAND_SELECT,
    });

    if (!cycle) {
      return errorResponse("Cycle not found", 404);
    }

    const registry = await getGaragePublicationRegistry();
    const pubEntry = registry[cycle.id] ?? null;
    const eligibility = evaluatePublicationEligibility(cycle, pubEntry);
    const availability = resolvePhysicalAvailability(cycle.status);

    return successResponse({
      cycleId: cycle.id,
      sku: cycle.sku,
      publicationStatus: eligibility.publicationStatus,
      isPubliclyVisible: eligibility.isPubliclyVisible,
      eligibilityReasons: eligibility.reasons,
      availabilityStatus: availability.availabilityStatus,
      publicationEntry: pubEntry,
    });
  } catch (error) {
    if (error instanceof AuthError) return errorResponse(error.message, error.status);
    log.error("get publication status failed", {
      error: error instanceof Error ? error.message : String(error),
    });
    return errorResponse("Failed to load publication status", 500);
  }
}

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  let cycleId = "";
  try {
    const user = await requireFeature("second_hand", "edit");
    const { id } = await params;
    cycleId = id;

    let rawBody: unknown;
    try {
      rawBody = await req.json();
    } catch {
      return errorResponse("Invalid JSON request body", 400);
    }

    const parsed = garagePublishActionSchema.safeParse(rawBody);
    if (!parsed.success) {
      const issue = parsed.error.issues[0];
      return errorResponse(issue?.message ?? "Invalid publication payload", 400);
    }
    const input = parsed.data;

    // Owner approval check: PUBLISH and UNPUBLISH strictly require `second_hand.approve`.
    const requiresOwnerApprove =
      input.action === "PUBLISH" || input.action === "UNPUBLISH";
    if (requiresOwnerApprove) {
      const canApprove = await userCan(user.id, "second_hand", "approve");
      if (!canApprove) {
        log.warn("storefront publish refused: missing second_hand.approve", {
          userId: user.id,
          cycleId,
          action: input.action,
        });
        return errorResponse(
          "Only an owner or authorised approver can publish or unpublish Digital Garage listings",
          403
        );
      }
    }

    const cycle = await prisma.secondHandCycle.findUnique({
      where: { id: cycleId },
      select: PUBLIC_SECOND_HAND_SELECT,
    });

    if (!cycle) {
      return errorResponse("Cycle not found", 404);
    }

    const registry = await getGaragePublicationRegistry();
    const existing = registry[cycle.id] ?? null;

    const effectiveDiscount =
      input.approvedDiscountPrice !== undefined
        ? input.approvedDiscountPrice
        : (existing?.approvedDiscountPrice ?? null);

    if (
      effectiveDiscount !== null &&
      cycle.sellingPrice !== null &&
      effectiveDiscount >= cycle.sellingPrice
    ) {
      return errorResponse(
        "Approved discount price must be lower than the selling price",
        400
      );
    }

    if (input.action === "PUBLISH") {
      if (cycle.isArchived) {
        return errorResponse("Cannot publish an archived bicycle", 400);
      }
      if (!cycle.isVerified) {
        return errorResponse(
          "Bicycle must be verified in Second-Hand Inventory before publishing to Digital Garage",
          400
        );
      }
      if (cycle.sellingPrice === null || !(cycle.sellingPrice > 0)) {
        return errorResponse(
          "An approved selling price greater than zero is required before publishing",
          400
        );
      }
      if (
        cycle.condition !== "EXCELLENT" &&
        cycle.condition !== "GOOD" &&
        cycle.condition !== "FAIR"
      ) {
        return errorResponse(
          `Bicycle with condition '${cycle.condition}' cannot be published to Digital Garage`,
          400
        );
      }
    }

    const nowIso = new Date().toISOString();
    const previousStatus = existing?.publicationStatus ?? "DRAFT";

    let nextStatus: GaragePublicationEntry["publicationStatus"] = "DRAFT";
    let isOwnerApproved = false;
    let isPublished = false;
    let ownerApprovedAt: string | null = existing?.ownerApprovedAt ?? null;
    let publishedAt: string | null = existing?.publishedAt ?? null;

    if (input.action === "PUBLISH") {
      nextStatus = "PUBLISHED";
      isOwnerApproved = true;
      isPublished = true;
      ownerApprovedAt = nowIso;
      publishedAt = existing?.publishedAt ?? nowIso;
    } else if (input.action === "UNPUBLISH") {
      nextStatus = "UNPUBLISHED";
      isOwnerApproved = existing?.isOwnerApproved ?? true;
      isPublished = false;
    } else if (input.action === "SUBMIT_FOR_APPROVAL") {
      nextStatus = "PENDING_APPROVAL";
      isOwnerApproved = false;
      isPublished = false;
    } else {
      nextStatus = "DRAFT";
      isOwnerApproved = false;
      isPublished = false;
    }

    const nextConditionNotes =
      input.publicConditionNotes !== undefined
        ? input.publicConditionNotes
        : (existing?.publicConditionNotes ?? null);
    const nextVisibleDefects =
      input.visibleDefects !== undefined
        ? input.visibleDefects
        : (existing?.visibleDefects ?? []);
    const nextVideoDriveFileId =
      input.videoDriveFileId !== undefined
        ? input.videoDriveFileId
        : (existing?.videoDriveFileId ?? null);
    const nextVideoUrl =
      input.videoUrl !== undefined ? input.videoUrl : (existing?.videoUrl ?? null);

    const updatedEntry: GaragePublicationEntry = {
      cycleId: cycle.id,
      sku: cycle.sku,
      publicationStatus: nextStatus,
      isOwnerApproved,
      isPublished,
      ownerApprovedAt,
      publishedAt,
      approvedSellingPrice:
        input.action === "PUBLISH"
          ? cycle.sellingPrice
          : (existing?.approvedSellingPrice ?? null),
      approvedPhotoSignature:
        input.action === "PUBLISH"
          ? computeCycleMediaSignature(cycle.photoUrl, cycle.photoUrls)
          : (existing?.approvedPhotoSignature ?? null),
      approvedDiscountSnapshot:
        input.action === "PUBLISH"
          ? effectiveDiscount
          : (existing?.approvedDiscountSnapshot ?? undefined),
      approvedConditionNotesSnapshot:
        input.action === "PUBLISH"
          ? nextConditionNotes
          : (existing?.approvedConditionNotesSnapshot ?? undefined),
      approvedDefectsSignature:
        input.action === "PUBLISH"
          ? computeDefectsSignature(nextVisibleDefects)
          : (existing?.approvedDefectsSignature ?? null),
      approvedVideoSignature:
        input.action === "PUBLISH"
          ? computeVideoSignature(nextVideoDriveFileId, nextVideoUrl)
          : (existing?.approvedVideoSignature ?? null),
      brand: input.brand !== undefined ? input.brand : (existing?.brand ?? null),
      model: input.model !== undefined ? input.model : (existing?.model ?? null),
      category: input.category !== undefined ? input.category : (existing?.category ?? null),
      approvedDiscountPrice: effectiveDiscount,
      isFlashSale:
        input.isFlashSale !== undefined
          ? input.isFlashSale
          : (existing?.isFlashSale ?? false),
      publicConditionNotes: nextConditionNotes,
      visibleDefects: nextVisibleDefects,
      refurbishmentItems:
        input.refurbishmentItems !== undefined
          ? input.refurbishmentItems
          : (existing?.refurbishmentItems ?? []),
      checklistSummary:
        input.checklistSummary !== undefined
          ? input.checklistSummary
          : (existing?.checklistSummary ?? null),
      videoDriveFileId: nextVideoDriveFileId,
      videoUrl: nextVideoUrl,
      pkbModelSlug:
        input.pkbModelSlug !== undefined
          ? input.pkbModelSlug
          : (existing?.pkbModelSlug ?? null),
      pkbProductId:
        input.pkbProductId !== undefined
          ? input.pkbProductId
          : (existing?.pkbProductId ?? null),
      serviceJobToken:
        input.serviceJobToken !== undefined
          ? input.serviceJobToken
          : (existing?.serviceJobToken ?? null),
      serviceJobId:
        input.serviceJobId !== undefined
          ? input.serviceJobId
          : (existing?.serviceJobId ?? null),
      updatedAt: nowIso,
    };

    await upsertGaragePublicationEntry(updatedEntry);

    await prisma.activityLog.create({
      data: {
        module: "second_hand",
        action:
          input.action === "PUBLISH"
            ? "published"
            : input.action === "UNPUBLISH"
              ? "unpublished"
              : "updated",
        entityType: "SecondHandCycle",
        entityId: cycle.id,
        entityRef: cycle.sku,
        fromValue: previousStatus,
        toValue: nextStatus,
        details: `Digital Garage storefront action: ${input.action}`,
        userId: user.id,
        userName: user.name,
      },
    });

    const eligibility = evaluatePublicationEligibility(cycle, updatedEntry);

    log.info("storefront publication updated", {
      cycleId: cycle.id,
      sku: cycle.sku,
      action: input.action,
      publicationStatus: eligibility.publicationStatus,
      isPubliclyVisible: eligibility.isPubliclyVisible,
      userId: user.id,
    });

    return successResponse({
      cycleId: cycle.id,
      sku: cycle.sku,
      publicationStatus: eligibility.publicationStatus,
      isPubliclyVisible: eligibility.isPubliclyVisible,
      eligibilityReasons: eligibility.reasons,
      publicationEntry: updatedEntry,
    });
  } catch (error) {
    if (error instanceof AuthError) return errorResponse(error.message, error.status);
    log.error("storefront publication update failed", {
      cycleId,
      error: error instanceof Error ? error.message : String(error),
    });
    return errorResponse(
      error instanceof Error ? error.message : "Failed to update storefront publication",
      500
    );
  }
}

