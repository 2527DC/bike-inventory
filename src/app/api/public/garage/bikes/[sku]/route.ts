export const dynamic = "force-dynamic";

import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { successResponse, errorResponse } from "@/lib/api-utils";
import { createLogger } from "@/lib/logger";
import {
  PUBLIC_SECOND_HAND_SELECT,
  evaluatePublicationEligibility,
  getGaragePublicationRegistry,
  sanitizeLmsProductForPublic,
  sanitizeServiceJobForPublic,
  toPublicGarageBikeDetail,
  verifyOptionalGarageKey,
  withGarageCorsHeaders,
} from "@/lib/second-hand/garage-storefront";

/**
 * Public Digital Garage Storefront — Unique Physical Bicycle Detail (`GET /api/public/garage/bikes/[sku]`).
 *
 * Resolves a single physical `SecondHandCycle` by its unique `sku` (e.g., `SH-0014`) or `id`.
 *
 * Returns `404` if the bicycle does not exist OR fails any publication condition
 * (unverified, unapproved, unpublished, unpriced, scrap, or archived).
 *
 * When published, returns accurate physical availability (`AVAILABLE`, `RESERVED`, or `SOLD`),
 * actual photographs, condition/defects, approved selling price, optional Google Drive video
 * reference, sanitized workshop inspection (`ServiceJob`), and sanitized PKB specifications
 * (`LmsProduct`).
 */
const log = createLogger("public:garage-detail");

const NOT_FOUND_MESSAGE = "Bicycle unit not found or not available for public viewing";

export async function OPTIONS(req: NextRequest) {
  return withGarageCorsHeaders(req, new NextResponse(null, { status: 204 }));
}

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ sku: string }> }
) {
  let requestedIdentifier = "";
  try {
    const keyCheck = verifyOptionalGarageKey(req);
    if (!keyCheck.ok) {
      log.warn("public garage detail refused: invalid API key", { status: keyCheck.status });
      return withGarageCorsHeaders(req, errorResponse(keyCheck.message, keyCheck.status));
    }

    const { sku } = await params;
    requestedIdentifier = decodeURIComponent(sku || "").trim();
    if (!requestedIdentifier || requestedIdentifier.length > 80) {
      return withGarageCorsHeaders(req, errorResponse(NOT_FOUND_MESSAGE, 404));
    }

    const normalizedSku = requestedIdentifier.toUpperCase();

    // 1. Lookup by unique `sku` first, falling back to `id` if a CUID was passed.
    const cycle = await prisma.secondHandCycle.findFirst({
      where: {
        OR: [{ sku: normalizedSku }, { sku: requestedIdentifier }, { id: requestedIdentifier }],
      },
      select: PUBLIC_SECOND_HAND_SELECT,
    });

    if (!cycle) {
      log.info("public garage detail: unit not found", { sku: normalizedSku });
      return withGarageCorsHeaders(req, errorResponse(NOT_FOUND_MESSAGE, 404));
    }

    // 2. Enforce all owner-approval and storefront publication conditions.
    const registry = await getGaragePublicationRegistry();
    const pubEntry = registry[cycle.id] ?? null;
    const eligibility = evaluatePublicationEligibility(cycle, pubEntry);

    if (!eligibility.isPubliclyVisible || !pubEntry) {
      log.info("public garage detail: unit excluded by publication gate", {
        sku: cycle.sku,
        publicationStatus: eligibility.publicationStatus,
      });
      return withGarageCorsHeaders(req, errorResponse(NOT_FOUND_MESSAGE, 404));
    }

    // 3. Optionally load linked completed SND ServiceJob (never selecting private notes/PII).
    let workshopInspection = null;
    if (pubEntry.serviceJobId || pubEntry.serviceJobToken) {
      const job = await prisma.serviceJob.findFirst({
        where: {
          jobType: "SND",
          status: { in: ["READY", "DELIVERED"] },
          ...(pubEntry.serviceJobId
            ? { id: pubEntry.serviceJobId }
            : { tokenNumber: pubEntry.serviceJobToken! }),
        },
        select: {
          tokenNumber: true,
          jobType: true,
          status: true,
          bikeType: true,
          bikeColor: true,
          isEcycle: true,
          diagnosis: true,
          partsNeeded: true,
          workDone: true,
          readyAt: true,
          deliveredAt: true,
          photos: true,
          afterPhotos: true,
          mechanic: {
            select: {
              name: true,
            },
          },
        },
      });
      workshopInspection = sanitizeServiceJobForPublic(job, pubEntry);
    }

    // 4. Optionally load linked Product Knowledge Base (`LmsProduct`) specifications.
    let pkbSpecs = null;
    if (pubEntry.pkbProductId || pubEntry.pkbModelSlug) {
      const slugSearch = (pubEntry.pkbModelSlug || "").replace(/-/g, " ").trim();
      const lmsProduct = await prisma.lmsProduct.findFirst({
        where: {
          isActive: true,
          ...(pubEntry.pkbProductId
            ? { id: pubEntry.pkbProductId }
            : {
                name: {
                  contains: slugSearch,
                  mode: "insensitive",
                },
              }),
        },
        select: {
          id: true,
          name: true,
          brand: true,
          category: true,
          isActive: true,
          features: true,
          usps: true,
          specs: true,
        },
      });
      pkbSpecs = sanitizeLmsProductForPublic(lmsProduct);
    }

    // 5. Build and verify the allowlisted detail payload.
    const detail = toPublicGarageBikeDetail(cycle, pubEntry, workshopInspection, pkbSpecs);
    if (!detail) {
      return withGarageCorsHeaders(req, errorResponse(NOT_FOUND_MESSAGE, 404));
    }

    log.debug("public garage detail served", {
      sku: detail.sku,
      availabilityStatus: detail.availabilityStatus,
      hasInspection: Boolean(detail.workshopInspection),
      hasPkbSpecs: Boolean(detail.pkbSpecs),
    });

    return withGarageCorsHeaders(req, successResponse(detail));
  } catch (error) {
    log.error("public garage detail failed", {
      sku: requestedIdentifier,
      name: error instanceof Error ? error.name : "non-Error thrown",
      error: error instanceof Error ? error.message : undefined,
    });
    return withGarageCorsHeaders(
      req,
      errorResponse("Unable to load bicycle details right now.", 500)
    );
  }
}

