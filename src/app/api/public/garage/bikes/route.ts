export const dynamic = "force-dynamic";

import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { successResponse, errorResponse } from "@/lib/api-utils";
import { createLogger } from "@/lib/logger";
import {
  PUBLIC_SECOND_HAND_SELECT,
  garagePublicListQuerySchema,
  getGaragePublicationRegistry,
  toPublicGarageBikeSummary,
  filterAndSortPublicBikes,
  verifyOptionalGarageKey,
  withGarageCorsHeaders,
  type PublicGarageBikeSummary,
} from "@/lib/second-hand/garage-storefront";

/**
 * Public Digital Garage Storefront — List Pre-Owned Bicycles (`GET /api/public/garage/bikes`).
 *
 * PUBLIC BY DESIGN (under `/api/public/*`, excluded from session redirect in `src/middleware.ts`).
 *
 * Strictly exposes ONLY bicycles that simultaneously satisfy:
 * 1. `isArchived === false`
 * 2. `isVerified === true` (verified by BCH staff holding `second_hand.approve`)
 * 3. `isOwnerApproved === true` and `isPublished === true` (`publicationStatus === "PUBLISHED"`)
 * 4. `sellingPrice !== null && sellingPrice > 0`
 * 5. `condition` is one of `EXCELLENT`, `GOOD`, `FAIR` (never `SCRAP`)
 *
 * Forbidden fields (`costPrice`, `customerName`, `customerPhone`, `zohoInvoiceNo`,
 * `soldToName`, `soldToPhone`, `notes`, `binId`, etc.) are omitted at both the Prisma
 * `select` boundary and the allowlist serializer.
 */
const log = createLogger("public:garage-list");

export async function OPTIONS(req: NextRequest) {
  return withGarageCorsHeaders(req, new NextResponse(null, { status: 204 }));
}

export async function GET(req: NextRequest) {
  try {
    const keyCheck = verifyOptionalGarageKey(req);
    if (!keyCheck.ok) {
      log.warn("public garage list refused: invalid API key", { status: keyCheck.status });
      return withGarageCorsHeaders(req, errorResponse(keyCheck.message, keyCheck.status));
    }

    const rawParams = Object.fromEntries(new URL(req.url).searchParams.entries());
    const parsedQuery = garagePublicListQuerySchema.safeParse(rawParams);
    if (!parsedQuery.success) {
      const issue = parsedQuery.error.issues[0];
      log.info("public garage list refused: invalid query param", {
        field: issue?.path.join("."),
        code: issue?.code,
      });
      return withGarageCorsHeaders(
        req,
        errorResponse(issue?.message ?? "Invalid filter parameters", 400)
      );
    }
    const query = parsedQuery.data;

    // 1. Read the owner-approved storefront publication registry from AppSetting.
    const registry = await getGaragePublicationRegistry();
    const publishedCycleIds = Object.values(registry)
      .filter(
        (entry) =>
          entry.isOwnerApproved &&
          entry.isPublished &&
          entry.publicationStatus === "PUBLISHED"
      )
      .map((entry) => entry.cycleId);

    // Fail-closed: if no bicycles have been explicitly approved and published by the owner,
    // return an empty list without touching unapproved inventory rows.
    if (publishedCycleIds.length === 0) {
      const emptyResult = filterAndSortPublicBikes([], query);
      log.debug("public garage list served (no published units)", { total: 0 });
      return withGarageCorsHeaders(req, successResponse(emptyResult));
    }

    // 2. Query authoritative `SecondHandCycle` records using the strict public select list.
    const candidateCycles = await prisma.secondHandCycle.findMany({
      where: {
        id: { in: publishedCycleIds },
        isArchived: false,
        isVerified: true,
        sellingPrice: { not: null, gt: 0 },
        condition: { in: ["EXCELLENT", "GOOD", "FAIR"] },
        status: { in: ["IN_STOCK", "RESERVED", "SOLD"] },
      },
      select: PUBLIC_SECOND_HAND_SELECT,
      orderBy: { createdAt: "desc" },
    });

    // 3. Transform through the explicit allowlist serializer & re-verify all 6 gates.
    const eligibleBikes: PublicGarageBikeSummary[] = [];
    for (const cycle of candidateCycles) {
      const pubEntry = registry[cycle.id];
      const summary = toPublicGarageBikeSummary(cycle, pubEntry);
      if (summary) {
        eligibleBikes.push(summary);
      }
    }

    // 4. Apply storefront filters, sorting, and pagination.
    const payload = filterAndSortPublicBikes(eligibleBikes, query);

    log.debug("public garage list served", {
      returned: payload.items.length,
      totalMatched: payload.pagination.total,
      availableCount: payload.summary.availableCount,
    });

    return withGarageCorsHeaders(req, successResponse(payload));
  } catch (error) {
    log.error("public garage list failed", {
      name: error instanceof Error ? error.name : "non-Error thrown",
      error: error instanceof Error ? error.message : undefined,
    });
    return withGarageCorsHeaders(
      req,
      errorResponse("Unable to load pre-owned bicycle inventory right now.", 500)
    );
  }
}

