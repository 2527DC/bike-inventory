import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { createLogger } from "@/lib/logger";

const log = createLogger("public:garage-storefront");

/**
 * AppSetting key storing owner-approved Digital Garage storefront publication records.
 *
 * Stored in `AppSetting` (pattern from `src/lib/settings/approval-rules.ts`) so that:
 * 1. `SecondHandCycle` remains the single authoritative stock table for physical status,
 *    selling price, verification, photos, condition, and archive state.
 * 2. No unapplied schema migration can break existing deployments (CLAUDE.md Database Rule 4).
 * 3. Every bicycle defaults to `DRAFT` (unexposed) until a user holding `second_hand.approve`
 *    explicitly approves and publishes it for the Digital Garage storefront.
 */
export const GARAGE_PUBLICATION_SETTING_KEY = "digital_garage_publication_registry";

export const GARAGE_PUBLICATION_STATUSES = [
  "DRAFT",
  "PENDING_APPROVAL",
  "PUBLISHED",
  "UNPUBLISHED",
  "ARCHIVED",
] as const;

export type GaragePublicationStatus = (typeof GARAGE_PUBLICATION_STATUSES)[number];

export const GARAGE_AVAILABILITY_STATUSES = [
  "AVAILABLE",
  "RESERVED",
  "SOLD",
] as const;

export type GarageAvailabilityStatus = (typeof GARAGE_AVAILABILITY_STATUSES)[number];

/**
 * Forbidden keys that must NEVER appear at any depth in a public Digital Garage response.
 */
export const FORBIDDEN_PUBLIC_KEYS = new Set([
  "costPrice",
  "margin",
  "profit",
  "customerName",
  "customerPhone",
  "zohoInvoiceNo",
  "zohoItemId",
  "soldToName",
  "soldToPhone",
  "soldInvoiceNo",
  "notes",
  "binId",
  "bin",
  "createdById",
  "createdBy",
  "verifiedById",
  "verifiedBy",
  "ownerApprovedById",
  "holdReason",
  "customerId",
  "customer",
  "zohoInvoiceId",
  "paymentStatus",
  "talkingPoints",
  "commonObjections",
  "buyerPsychology",
  "competitors",
]);

/**
 * Prisma `select` clause for reading `SecondHandCycle` in public routes.
 * Deliberately omits `costPrice`, `customerName`, `customerPhone`, `zohoInvoiceNo`,
 * `zohoItemId`, `soldToName`, `soldToPhone`, `soldInvoiceNo`, `notes`, `binId`,
 * `createdById`, and `verifiedById` at the SQL query boundary.
 */
export const PUBLIC_SECOND_HAND_SELECT = {
  id: true,
  sku: true,
  name: true,
  size: true,
  condition: true,
  status: true,
  sellingPrice: true,
  photoUrl: true,
  photoUrls: true,
  soldAt: true,
  isArchived: true,
  isVerified: true,
  verifiedAt: true,
  createdAt: true,
  updatedAt: true,
} as const;

export interface PublicSelectedSecondHandCycle {
  id: string;
  sku: string;
  name: string;
  size: string | null;
  condition: string;
  status: string;
  sellingPrice: number | null;
  photoUrl: string;
  photoUrls: string[];
  soldAt: Date | null;
  isArchived: boolean;
  isVerified: boolean;
  verifiedAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

export const checklistSummarySchema = z.object({
  passedCount: z.number().int().min(0),
  totalCount: z.number().int().min(1),
  frameAndFork: z.string().max(120).optional(),
  drivetrainAndGears: z.string().max(120).optional(),
  brakesAndWheels: z.string().max(120).optional(),
  suspensionAndCockpit: z.string().max(120).optional(),
});

export const garagePublicationEntrySchema = z.object({
  cycleId: z.string().min(1),
  sku: z.string().min(1),
  publicationStatus: z.enum(["DRAFT", "PENDING_APPROVAL", "PUBLISHED", "UNPUBLISHED"]),
  isOwnerApproved: z.boolean(),
  isPublished: z.boolean(),
  ownerApprovedAt: z.string().datetime().nullable().optional(),
  publishedAt: z.string().datetime().nullable().optional(),
  approvedSellingPrice: z.number().positive().nullable().optional(),
  approvedPhotoSignature: z.string().max(4000).nullable().optional(),
  approvedDiscountSnapshot: z.number().positive().nullable().optional(),
  approvedConditionNotesSnapshot: z.string().max(1000).nullable().optional(),
  approvedDefectsSignature: z.string().max(5000).nullable().optional(),
  approvedVideoSignature: z.string().max(1000).nullable().optional(),
  brand: z.string().trim().max(80).nullable().optional(),
  model: z.string().trim().max(160).nullable().optional(),
  category: z.string().trim().max(60).nullable().optional(),
  approvedDiscountPrice: z.number().positive().nullable().optional(),
  isFlashSale: z.boolean().optional().default(false),
  publicConditionNotes: z.string().trim().max(1000).nullable().optional(),
  visibleDefects: z.array(z.string().trim().max(240)).max(20).optional().default([]),
  refurbishmentItems: z.array(z.string().trim().max(240)).max(30).optional().default([]),
  checklistSummary: checklistSummarySchema.nullable().optional(),
  videoDriveFileId: z.string().trim().max(160).nullable().optional(),
  videoUrl: z.string().url().max(500).nullable().optional(),
  pkbModelSlug: z.string().trim().max(160).nullable().optional(),
  pkbProductId: z.string().trim().max(80).nullable().optional(),
  serviceJobToken: z.string().trim().max(40).nullable().optional(),
  serviceJobId: z.string().trim().max(80).nullable().optional(),
  updatedAt: z.string().datetime(),
});

export type GaragePublicationEntry = z.infer<typeof garagePublicationEntrySchema>;

export type GaragePublicationRegistry = Record<string, GaragePublicationEntry>;

/**
 * Request body schema for `POST /api/second-hand/[id]/publish`.
 * Guarded by `requireFeature("second_hand", "approve")`.
 */
export const garagePublishActionSchema = z
  .object({
    action: z.enum(["PUBLISH", "UNPUBLISH", "SUBMIT_FOR_APPROVAL", "SAVE_DRAFT"]),
    brand: z.string().trim().max(80).nullable().optional(),
    model: z.string().trim().max(160).nullable().optional(),
    category: z.string().trim().max(60).nullable().optional(),
    approvedDiscountPrice: z.number().positive("Discount price must be positive").nullable().optional(),
    isFlashSale: z.boolean().optional(),
    publicConditionNotes: z.string().trim().max(1000).nullable().optional(),
    visibleDefects: z.array(z.string().trim().max(240)).max(20).optional(),
    refurbishmentItems: z.array(z.string().trim().max(240)).max(30).optional(),
    checklistSummary: checklistSummarySchema.nullable().optional(),
    videoDriveFileId: z.string().trim().max(160).nullable().optional(),
    videoUrl: z.string().url("Must be a valid video URL").max(500).nullable().optional(),
    pkbModelSlug: z.string().trim().max(160).nullable().optional(),
    pkbProductId: z.string().trim().max(80).nullable().optional(),
    serviceJobToken: z.string().trim().max(40).nullable().optional(),
    serviceJobId: z.string().trim().max(80).nullable().optional(),
  })
  .strict();

export type GaragePublishActionInput = z.infer<typeof garagePublishActionSchema>;

/**
 * Query parameter schema for `GET /api/public/garage/bikes`.
 */
export const garagePublicListQuerySchema = z.object({
  availability: z
    .enum(["AVAILABLE", "RESERVED", "SOLD", "ALL"])
    .optional()
    .default("AVAILABLE"),
  category: z.string().trim().max(60).optional(),
  wheelSize: z.string().trim().max(20).optional(),
  size: z.string().trim().max(20).optional(),
  brand: z.string().trim().max(80).optional(),
  condition: z.enum(["EXCELLENT", "GOOD", "FAIR"]).optional(),
  minPrice: z.coerce.number().min(0).optional(),
  maxPrice: z.coerce.number().min(0).optional(),
  search: z.string().trim().max(100).optional(),
  sort: z.enum(["newest", "price_asc", "price_desc"]).optional().default("newest"),
  page: z.coerce.number().int().min(1).optional().default(1),
  limit: z.coerce.number().int().min(1).max(50).optional().default(12),
});

export type GaragePublicListQuery = z.infer<typeof garagePublicListQuerySchema>;

export interface PublicWorkshopInspection {
  jobToken: string;
  jobType: string;
  status: string;
  completedAt: string | null;
  mechanicFirstName: string | null;
  bikeType: string;
  bikeColor: string | null;
  isEcycle: boolean;
  diagnosisSummary: string | null;
  workDoneSummary: string | null;
  partsReplaced: string[];
  refurbishmentItems: string[];
  checklistSummary: z.infer<typeof checklistSummarySchema> | null;
  photosBefore: string[];
  photosAfter: string[];
}

export interface PublicPkbSpecs {
  modelId: string;
  brand: string;
  modelName: string;
  category: string;
  features: string[];
  usps: string[];
  specifications: Record<string, string>;
}

export interface PublicGarageBikeSummary {
  id: string;
  sku: string;
  name: string;
  brand: string;
  model: string;
  category: string;
  size: string | null;
  wheelSizeLabel: string | null;
  condition: "EXCELLENT" | "GOOD" | "FAIR";
  conditionLabel: string;
  status: "IN_STOCK" | "RESERVED" | "SOLD";
  availabilityStatus: GarageAvailabilityStatus;
  publicationStatus: GaragePublicationStatus;
  isBuyableOnline: boolean;
  isReservable: boolean;
  sellingPrice: number;
  approvedDiscountPrice: number | null;
  effectivePrice: number;
  isFlashSale: boolean;
  photoUrl: string;
  photoUrls: string[];
  hasVideo: boolean;
  isVerified: true;
  verifiedAt: string | null;
  publishedAt: string | null;
}

export interface PublicGarageBikeDetail extends PublicGarageBikeSummary {
  publicConditionNotes: string | null;
  visibleDefects: string[];
  videoDriveFileId: string | null;
  videoUrl: string | null;
  soldAt: string | null;
  workshopInspection: PublicWorkshopInspection | null;
  pkbModelSlug: string | null;
  pkbSpecs: PublicPkbSpecs | null;
}

const KNOWN_BICYCLE_BRANDS = [
  "Firefox",
  "Hero Lectro",
  "Hero",
  "EMotorad",
  "Trek",
  "Giant",
  "Scott",
  "Merida",
  "Polygon",
  "Montra",
  "Btwin",
  "Decathlon",
  "Rockrider",
  "Triban",
  "Riverside",
  "Schnell",
  "Keysto",
  "Cradiac",
  "Ninety One",
  "91",
  "Hercules",
  "BSA",
  "Raleigh",
  "Suncross",
  "Cosmic",
  "United",
  "Java",
  "Mach City",
  "Roadeo",
  "WaltX",
  "Hornback",
  "Lucifer",
  "Cult",
  "avalanche",
  "Cannondale",
  "Specialized",
  "Bianchi",
  "Fuji",
];

/**
 * Derive brand and model cleanly from `SecondHandCycle.name` when explicit `brand`/`model`
 * overrides have not been set on the publication entry.
 */
export function deriveBrandAndModel(
  rawName: string,
  explicitBrand?: string | null,
  explicitModel?: string | null
): { brand: string; model: string } {
  const trimmedName = rawName.trim();
  if (explicitBrand && explicitBrand.trim() && explicitModel && explicitModel.trim()) {
    return { brand: explicitBrand.trim(), model: explicitModel.trim() };
  }

  let detectedBrand = explicitBrand?.trim() || "";
  if (!detectedBrand) {
    const lower = trimmedName.toLowerCase();
    for (const candidate of KNOWN_BICYCLE_BRANDS) {
      if (
        lower === candidate.toLowerCase() ||
        lower.startsWith(`${candidate.toLowerCase()} `)
      ) {
        detectedBrand = candidate === "91" ? "Ninety One" : candidate;
        break;
      }
    }
  }

  if (!detectedBrand) {
    const firstWord = trimmedName.split(/\s+/)[0] || "BCH Certified";
    detectedBrand = firstWord;
  }

  let detectedModel = explicitModel?.trim() || "";
  if (!detectedModel) {
    if (trimmedName.toLowerCase().startsWith(detectedBrand.toLowerCase())) {
      const remainder = trimmedName.slice(detectedBrand.length).trim();
      detectedModel = remainder || trimmedName;
    } else {
      detectedModel = trimmedName;
    }
  }

  return { brand: detectedBrand, model: detectedModel };
}

/**
 * Derive bicycle category from explicit override, wheel size, or model name keywords.
 */
export function deriveCategory(
  rawName: string,
  size: string | null,
  explicitCategory?: string | null
): string {
  if (explicitCategory && explicitCategory.trim()) {
    return explicitCategory.trim();
  }
  const lower = rawName.toLowerCase();
  if (
    lower.includes("e-cycle") ||
    lower.includes("electric") ||
    lower.includes("emotorad") ||
    lower.includes("lectro")
  ) {
    return "E-Cycle";
  }
  const numericSize = size ? parseFloat(size.replace(/[^0-9.]/g, "")) : NaN;
  if (!Number.isNaN(numericSize) && numericSize > 0 && numericSize <= 20) {
    return "Kids";
  }
  if (lower.includes("road") || lower.includes("triban") || lower.includes("700c")) {
    return "Road";
  }
  if (
    lower.includes("hybrid") ||
    lower.includes("riverside") ||
    lower.includes("mach city") ||
    lower.includes("bad attitude")
  ) {
    return "Hybrid";
  }
  if (
    lower.includes("mtb") ||
    lower.includes("rockrider") ||
    lower.includes("roadeo") ||
    lower.includes("29") ||
    lower.includes("27.5")
  ) {
    return "MTB";
  }
  return "MTB";
}

export function formatWheelSizeLabel(size: string | null): string | null {
  if (!size || !size.trim()) return null;
  const cleaned = size.trim().replace(/["”]/g, "");
  if (cleaned.toUpperCase() === "700C" || cleaned.toUpperCase() === "ECYCLE") {
    return cleaned.toUpperCase();
  }
  return `${cleaned}"`;
}

export function formatConditionLabel(condition: string): string {
  switch (condition) {
    case "EXCELLENT":
      return "Excellent — Like New";
    case "GOOD":
      return "Good — Certified Refurbished";
    case "FAIR":
      return "Fair — Mechanically Sound";
    default:
      return condition;
  }
}

/**
 * Maps `SecondHandCycle.status` to physical storefront availability.
 *
 * Strictly separate from `publicationStatus`: a bicycle is NEVER marked `AVAILABLE`
 * merely because it is `PUBLISHED`.
 */
export function resolvePhysicalAvailability(cycleStatus: string): {
  valid: boolean;
  status: "IN_STOCK" | "RESERVED" | "SOLD";
  availabilityStatus: GarageAvailabilityStatus;
  isBuyableOnline: boolean;
  isReservable: boolean;
} {
  switch (cycleStatus) {
    case "IN_STOCK":
      return {
        valid: true,
        status: "IN_STOCK",
        availabilityStatus: "AVAILABLE",
        isBuyableOnline: true,
        isReservable: true,
      };
    case "RESERVED":
      return {
        valid: true,
        status: "RESERVED",
        availabilityStatus: "RESERVED",
        isBuyableOnline: false,
        isReservable: false,
      };
    case "SOLD":
      return {
        valid: true,
        status: "SOLD",
        availabilityStatus: "SOLD",
        isBuyableOnline: false,
        isReservable: false,
      };
    default:
      return {
        valid: false,
        status: "SOLD",
        availabilityStatus: "SOLD",
        isBuyableOnline: false,
        isReservable: false,
      };
  }
}

/**
 * Computes a deterministic signature for a bicycle's primary and gallery photographs.
 * Used to detect post-approval media changes that require owner re-approval.
 */
export function computeCycleMediaSignature(
  photoUrl?: string | null,
  photoUrls?: string[] | null
): string {
  const primary = (photoUrl ?? "").trim();
  const gallery = Array.isArray(photoUrls)
    ? photoUrls.map((u) => (u ?? "").trim()).filter(Boolean)
    : [];
  return JSON.stringify({ primary, gallery });
}

/**
 * Computes a deterministic signature for a bicycle's visible defects list.
 * Used to detect post-approval defect changes that require owner re-approval.
 */
export function computeDefectsSignature(defects?: string[] | null): string {
  const normalized = Array.isArray(defects)
    ? defects.map((d) => (d ?? "").trim()).filter(Boolean)
    : [];
  return JSON.stringify(normalized);
}

/**
 * Computes a deterministic signature for a bicycle's product video fields.
 * Used to detect post-approval video changes that require owner re-approval.
 */
export function computeVideoSignature(
  videoDriveFileId?: string | null,
  videoUrl?: string | null
): string {
  return JSON.stringify({
    driveId: (videoDriveFileId ?? "").trim(),
    url: (videoUrl ?? "").trim(),
  });
}

/**
 * Evaluates both the `publicationStatus` and whether a `SecondHandCycle` is eligible
 * to appear on the public Digital Garage storefront.
 *
 * Required conditions for public exposure:
 * 1. `isArchived === false`
 * 2. `isVerified === true` (verified by BCH staff with `second_hand.approve`)
 * 3. `pubEntry?.isOwnerApproved === true` (approved by owner)
 * 4. `pubEntry?.isPublished === true && pubEntry?.publicationStatus === "PUBLISHED"`
 * 5. `sellingPrice !== null && sellingPrice > 0`
 * 6. `condition` is one of `EXCELLENT`, `GOOD`, `FAIR` (never `SCRAP`)
 * 7. `status` is a valid physical availability state (`IN_STOCK`, `RESERVED`, `SOLD`)
 * 8. `sellingPrice` and photographs (`photoUrl`/`photoUrls`) match the owner-approved snapshot
 *    (any price or media change after approval invalidates prior approval -> `PENDING_APPROVAL`).
 */
export function evaluatePublicationEligibility(
  cycle: Pick<
    PublicSelectedSecondHandCycle,
    "isArchived" | "isVerified" | "sellingPrice" | "condition" | "status"
  > &
    Partial<Pick<PublicSelectedSecondHandCycle, "photoUrl" | "photoUrls">>,
  pubEntry?: GaragePublicationEntry | null
): {
  isPubliclyVisible: boolean;
  publicationStatus: GaragePublicationStatus;
  reasons: string[];
} {
  const reasons: string[] = [];

  if (cycle.isArchived) {
    reasons.push("Bicycle is archived in inventory");
    return {
      isPubliclyVisible: false,
      publicationStatus: "ARCHIVED",
      reasons,
    };
  }

  if (!cycle.isVerified) {
    reasons.push("Bicycle is not verified by BCH");
  }

  if (cycle.sellingPrice === null || !(cycle.sellingPrice > 0)) {
    reasons.push("Bicycle does not have a valid approved selling price");
  }

  if (
    cycle.condition !== "EXCELLENT" &&
    cycle.condition !== "GOOD" &&
    cycle.condition !== "FAIR"
  ) {
    reasons.push(`Bicycle condition '${cycle.condition}' is not eligible for public sale`);
  }

  const availability = resolvePhysicalAvailability(cycle.status);
  if (!availability.valid) {
    reasons.push(`Unrecognized physical stock status '${cycle.status}'`);
  }

  if (!pubEntry) {
    reasons.push("Bicycle has not been submitted or approved for storefront publication");
    return {
      isPubliclyVisible: false,
      publicationStatus: "DRAFT",
      reasons,
    };
  }

  if (!pubEntry.isOwnerApproved) {
    reasons.push("Bicycle has not been approved by the owner for storefront publication");
  }

  if (!pubEntry.isPublished || pubEntry.publicationStatus !== "PUBLISHED") {
    reasons.push(`Bicycle publication status is '${pubEntry.publicationStatus}'`);
  }

  let invalidatedByPriceOrMediaChange = false;

  if (
    pubEntry.isOwnerApproved &&
    pubEntry.approvedSellingPrice !== undefined &&
    pubEntry.approvedSellingPrice !== null &&
    cycle.sellingPrice !== pubEntry.approvedSellingPrice
  ) {
    invalidatedByPriceOrMediaChange = true;
    reasons.push(
      `Selling price changed after owner approval (approved: ₹${pubEntry.approvedSellingPrice}, current: ₹${cycle.sellingPrice ?? 0}); owner re-approval is required`
    );
  }

  if (
    pubEntry.isOwnerApproved &&
    pubEntry.approvedPhotoSignature !== undefined &&
    pubEntry.approvedPhotoSignature !== null &&
    (cycle.photoUrl !== undefined || cycle.photoUrls !== undefined)
  ) {
    const currentSignature = computeCycleMediaSignature(cycle.photoUrl, cycle.photoUrls);
    if (currentSignature !== pubEntry.approvedPhotoSignature) {
      invalidatedByPriceOrMediaChange = true;
      reasons.push(
        "Bicycle photographs changed after owner approval; owner re-approval is required"
      );
    }
  }

  if (
    pubEntry.isOwnerApproved &&
    pubEntry.approvedDiscountSnapshot !== undefined &&
    (pubEntry.approvedDiscountPrice ?? null) !== (pubEntry.approvedDiscountSnapshot ?? null)
  ) {
    invalidatedByPriceOrMediaChange = true;
    reasons.push(
      "Approved discount price changed after owner approval; owner re-approval is required"
    );
  }

  if (
    pubEntry.isOwnerApproved &&
    pubEntry.approvedConditionNotesSnapshot !== undefined
  ) {
    const currentNotes = (pubEntry.publicConditionNotes ?? "").trim() || null;
    const approvedNotes = (pubEntry.approvedConditionNotesSnapshot ?? "").trim() || null;
    if (currentNotes !== approvedNotes) {
      invalidatedByPriceOrMediaChange = true;
      reasons.push(
        "Public condition notes changed after owner approval; owner re-approval is required"
      );
    }
  }

  if (
    pubEntry.isOwnerApproved &&
    pubEntry.approvedDefectsSignature !== undefined &&
    pubEntry.approvedDefectsSignature !== null
  ) {
    const currentDefectsSig = computeDefectsSignature(pubEntry.visibleDefects);
    if (currentDefectsSig !== pubEntry.approvedDefectsSignature) {
      invalidatedByPriceOrMediaChange = true;
      reasons.push(
        "Visible defects changed after owner approval; owner re-approval is required"
      );
    }
  }

  if (
    pubEntry.isOwnerApproved &&
    pubEntry.approvedVideoSignature !== undefined &&
    pubEntry.approvedVideoSignature !== null
  ) {
    const currentVideoSig = computeVideoSignature(
      pubEntry.videoDriveFileId,
      pubEntry.videoUrl
    );
    if (currentVideoSig !== pubEntry.approvedVideoSignature) {
      invalidatedByPriceOrMediaChange = true;
      reasons.push(
        "Product video changed after owner approval; owner re-approval is required"
      );
    }
  }

  if (reasons.length > 0) {
    const derivedStatus: GaragePublicationStatus = invalidatedByPriceOrMediaChange
      ? "PENDING_APPROVAL"
      : pubEntry.publicationStatus === "UNPUBLISHED"
        ? "UNPUBLISHED"
        : pubEntry.publicationStatus === "PENDING_APPROVAL"
          ? "PENDING_APPROVAL"
          : "DRAFT";
    return {
      isPubliclyVisible: false,
      publicationStatus: derivedStatus,
      reasons,
    };
  }

  return {
    isPubliclyVisible: true,
    publicationStatus: "PUBLISHED",
    reasons: [],
  };
}

/**
 * Recursively asserts that no forbidden private keys exist in a public payload.
 */
export function assertNoForbiddenKeys<T>(payload: T): T {
  function inspect(value: unknown, path: string): void {
    if (value === null || value === undefined || typeof value !== "object") {
      return;
    }
    if (Array.isArray(value)) {
      value.forEach((item, index) => inspect(item, `${path}[${index}]`));
      return;
    }
    for (const [key, nested] of Object.entries(value as Record<string, unknown>)) {
      if (FORBIDDEN_PUBLIC_KEYS.has(key)) {
        throw new Error(`Security violation: forbidden key '${key}' detected at ${path}.${key}`);
      }
      inspect(nested, `${path}.${key}`);
    }
  }

  inspect(payload, "root");
  return payload;
}

/**
 * Converts an eligible `SecondHandCycle` + `GaragePublicationEntry` into a public list summary.
 * Returns `null` if the bicycle fails any publication gate.
 */
export function toPublicGarageBikeSummary(
  cycle: PublicSelectedSecondHandCycle,
  pubEntry?: GaragePublicationEntry | null
): PublicGarageBikeSummary | null {
  const eligibility = evaluatePublicationEligibility(cycle, pubEntry);
  if (!eligibility.isPubliclyVisible || !pubEntry || cycle.sellingPrice === null) {
    return null;
  }

  const availability = resolvePhysicalAvailability(cycle.status);
  if (!availability.valid) {
    return null;
  }

  const { brand, model } = deriveBrandAndModel(cycle.name, pubEntry.brand, pubEntry.model);
  const category = deriveCategory(cycle.name, cycle.size, pubEntry.category);

  const rawPhotos = Array.isArray(cycle.photoUrls) ? cycle.photoUrls.filter(Boolean) : [];
  const primaryPhoto = cycle.photoUrl || rawPhotos[0] || "";
  const photoUrls =
    primaryPhoto && !rawPhotos.includes(primaryPhoto)
      ? [primaryPhoto, ...rawPhotos]
      : rawPhotos.length > 0
        ? rawPhotos
        : primaryPhoto
          ? [primaryPhoto]
          : [];

  const sellingPrice = cycle.sellingPrice;
  const approvedDiscountPrice =
    pubEntry.approvedDiscountPrice !== null &&
    pubEntry.approvedDiscountPrice !== undefined &&
    pubEntry.approvedDiscountPrice > 0 &&
    pubEntry.approvedDiscountPrice < sellingPrice
      ? pubEntry.approvedDiscountPrice
      : null;

  const effectivePrice = approvedDiscountPrice ?? sellingPrice;
  const isFlashSale = Boolean(pubEntry.isFlashSale && approvedDiscountPrice !== null);

  const summary: PublicGarageBikeSummary = {
    id: cycle.id,
    sku: cycle.sku,
    name: cycle.name,
    brand,
    model,
    category,
    size: cycle.size ?? null,
    wheelSizeLabel: formatWheelSizeLabel(cycle.size ?? null),
    condition: cycle.condition as "EXCELLENT" | "GOOD" | "FAIR",
    conditionLabel: formatConditionLabel(cycle.condition),
    status: availability.status,
    availabilityStatus: availability.availabilityStatus,
    publicationStatus: "PUBLISHED",
    isBuyableOnline: availability.isBuyableOnline,
    isReservable: availability.isReservable,
    sellingPrice,
    approvedDiscountPrice,
    effectivePrice,
    isFlashSale,
    photoUrl: primaryPhoto,
    photoUrls,
    hasVideo: Boolean(pubEntry.videoDriveFileId || pubEntry.videoUrl),
    isVerified: true,
    verifiedAt: cycle.verifiedAt ? cycle.verifiedAt.toISOString() : null,
    publishedAt: pubEntry.publishedAt ?? (cycle.verifiedAt ? cycle.verifiedAt.toISOString() : null),
  };

  return assertNoForbiddenKeys(summary);
}

/**
 * Converts an eligible `SecondHandCycle` + `GaragePublicationEntry` + optional workshop/PKB
 * records into a sanitized unique-bicycle detail payload.
 */
export function toPublicGarageBikeDetail(
  cycle: PublicSelectedSecondHandCycle,
  pubEntry?: GaragePublicationEntry | null,
  workshopInspection: PublicWorkshopInspection | null = null,
  pkbSpecs: PublicPkbSpecs | null = null
): PublicGarageBikeDetail | null {
  const summary = toPublicGarageBikeSummary(cycle, pubEntry);
  if (!summary || !pubEntry) {
    return null;
  }

  const videoDriveFileId = pubEntry.videoDriveFileId ?? null;
  const videoUrl =
    pubEntry.videoUrl ??
    (videoDriveFileId
      ? `https://drive.google.com/file/d/${encodeURIComponent(videoDriveFileId)}/preview`
      : null);

  const detail: PublicGarageBikeDetail = {
    ...summary,
    publicConditionNotes: pubEntry.publicConditionNotes ?? null,
    visibleDefects: Array.isArray(pubEntry.visibleDefects) ? pubEntry.visibleDefects : [],
    videoDriveFileId,
    videoUrl,
    soldAt: cycle.soldAt ? cycle.soldAt.toISOString() : null,
    workshopInspection,
    pkbModelSlug: pubEntry.pkbModelSlug ?? null,
    pkbSpecs,
  };

  return assertNoForbiddenKeys(detail);
}

/**
 * Sanitizes a linked `ServiceJob` (`jobType = SND`, `status IN ('READY', 'DELIVERED')`)
 * into a public `workshopInspection` object. Returns `null` if the job is not an approved
 * completed second-hand refurbishment job.
 */
export function sanitizeServiceJobForPublic(
  job: {
    tokenNumber: string;
    jobType: string;
    status: string;
    bikeType: string;
    bikeColor: string | null;
    isEcycle: boolean;
    diagnosis: string | null;
    partsNeeded: string | null;
    workDone: string | null;
    readyAt: Date | null;
    deliveredAt: Date | null;
    photos: string[];
    afterPhotos: string[];
    mechanic?: { name: string } | null;
  } | null,
  pubEntry?: GaragePublicationEntry | null
): PublicWorkshopInspection | null {
  if (!job) return null;
  if (job.jobType !== "SND") return null;
  if (job.status !== "READY" && job.status !== "DELIVERED") return null;

  const mechanicFirstName = job.mechanic?.name
    ? job.mechanic.name.trim().split(/\s+/)[0] || null
    : null;

  const partsReplaced = job.partsNeeded
    ? job.partsNeeded
        .split(/[,;\n]+/)
        .map((s) => s.trim())
        .filter(Boolean)
    : [];

  const derivedRefurbishment =
    pubEntry?.refurbishmentItems && pubEntry.refurbishmentItems.length > 0
      ? pubEntry.refurbishmentItems
      : job.workDone
        ? job.workDone
            .split(/[,;\n]+/)
            .map((s) => s.trim())
            .filter(Boolean)
        : [];

  const completedAtDate = job.readyAt ?? job.deliveredAt;

  return assertNoForbiddenKeys({
    jobToken: job.tokenNumber,
    jobType: job.jobType,
    status: job.status,
    completedAt: completedAtDate ? completedAtDate.toISOString() : null,
    mechanicFirstName,
    bikeType: job.bikeType,
    bikeColor: job.bikeColor ?? null,
    isEcycle: Boolean(job.isEcycle),
    diagnosisSummary: job.diagnosis ?? null,
    workDoneSummary: job.workDone ?? null,
    partsReplaced,
    refurbishmentItems: derivedRefurbishment,
    checklistSummary: pubEntry?.checklistSummary ?? null,
    photosBefore: Array.isArray(job.photos) ? job.photos : [],
    photosAfter: Array.isArray(job.afterPhotos) ? job.afterPhotos : [],
  });
}

/**
 * Sanitizes an active `LmsProduct` (Product Knowledge Base) record for public specification display.
 * Never exposes internal sales training fields (`talkingPoints`, `commonObjections`,
 * `buyerPsychology`, `competitors`).
 */
export function sanitizeLmsProductForPublic(
  lmsProduct: {
    id: string;
    name: string;
    brand: string;
    category: string;
    isActive: boolean;
    features: string[];
    usps: string[];
    specs: unknown;
  } | null
): PublicPkbSpecs | null {
  if (!lmsProduct || !lmsProduct.isActive) return null;

  const specifications: Record<string, string> = {};
  if (
    lmsProduct.specs &&
    typeof lmsProduct.specs === "object" &&
    !Array.isArray(lmsProduct.specs)
  ) {
    for (const [k, v] of Object.entries(lmsProduct.specs as Record<string, unknown>)) {
      if (v !== null && v !== undefined && String(v).trim() !== "") {
        specifications[k] = String(v).trim();
      }
    }
  }

  return assertNoForbiddenKeys({
    modelId: lmsProduct.id,
    brand: lmsProduct.brand,
    modelName: lmsProduct.name,
    category: lmsProduct.category,
    features: Array.isArray(lmsProduct.features) ? lmsProduct.features : [],
    usps: Array.isArray(lmsProduct.usps) ? lmsProduct.usps : [],
    specifications,
  });
}

// ─── Storefront Publication Registry (AppSetting storage) ────────────────────

let cachedRegistry: GaragePublicationRegistry | null = null;
let registryCacheExpiry = 0;
const REGISTRY_CACHE_TTL_MS = 2000;

export function clearGaragePublicationRegistryCache(): void {
  cachedRegistry = null;
  registryCacheExpiry = 0;
}

export function parseGaragePublicationRegistry(raw: string): GaragePublicationRegistry {
  let json: unknown;
  try {
    json = JSON.parse(raw);
  } catch (err) {
    log.warn("stored garage publication registry is not valid JSON, using empty registry", {
      key: GARAGE_PUBLICATION_SETTING_KEY,
      error: err instanceof Error ? err.message : String(err),
    });
    return {};
  }

  if (!json || typeof json !== "object" || Array.isArray(json)) {
    return {};
  }

  const out: GaragePublicationRegistry = {};
  for (const [cycleId, entry] of Object.entries(json as Record<string, unknown>)) {
    const parsed = garagePublicationEntrySchema.safeParse(entry);
    if (parsed.success) {
      out[cycleId] = parsed.data;
    } else {
      log.warn("skipping invalid garage publication entry", {
        cycleId,
        issues: parsed.error.issues.length,
      });
    }
  }
  return out;
}

export async function getGaragePublicationRegistry(): Promise<GaragePublicationRegistry> {
  const now = Date.now();
  if (cachedRegistry !== null && now < registryCacheExpiry) {
    return cachedRegistry;
  }

  try {
    const setting = await prisma.appSetting.findUnique({
      where: { key: GARAGE_PUBLICATION_SETTING_KEY },
    });
    const registry = setting ? parseGaragePublicationRegistry(setting.value) : {};
    cachedRegistry = registry;
    registryCacheExpiry = now + REGISTRY_CACHE_TTL_MS;
    return registry;
  } catch (err) {
    log.error("failed to read garage publication registry from AppSetting", {
      key: GARAGE_PUBLICATION_SETTING_KEY,
      error: err instanceof Error ? err.message : String(err),
    });
    throw err;
  }
}

export async function upsertGaragePublicationEntry(
  entry: GaragePublicationEntry
): Promise<GaragePublicationEntry> {
  const validated = garagePublicationEntrySchema.parse(entry);
  const current = await getGaragePublicationRegistry();
  const nextRegistry: GaragePublicationRegistry = {
    ...current,
    [validated.cycleId]: validated,
  };
  const serialized = JSON.stringify(nextRegistry);

  await prisma.appSetting.upsert({
    where: { key: GARAGE_PUBLICATION_SETTING_KEY },
    create: { key: GARAGE_PUBLICATION_SETTING_KEY, value: serialized },
    update: { value: serialized },
  });

  cachedRegistry = nextRegistry;
  registryCacheExpiry = Date.now() + REGISTRY_CACHE_TTL_MS;
  return validated;
}

// ─── Filtering, Sorting, and Pagination Over Eligible Units ──────────────────

export function filterAndSortPublicBikes(
  bikes: PublicGarageBikeSummary[],
  query: GaragePublicListQuery
): {
  items: PublicGarageBikeSummary[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
    hasMore: boolean;
  };
  filters: {
    categories: string[];
    wheelSizes: string[];
    brands: string[];
    conditions: ("EXCELLENT" | "GOOD" | "FAIR")[];
  };
  summary: {
    availableCount: number;
    reservedCount: number;
    soldCount: number;
    totalPublishedCount: number;
  };
} {
  const availableCount = bikes.filter((b) => b.availabilityStatus === "AVAILABLE").length;
  const reservedCount = bikes.filter((b) => b.availabilityStatus === "RESERVED").length;
  const soldCount = bikes.filter((b) => b.availabilityStatus === "SOLD").length;

  const categories = Array.from(new Set(bikes.map((b) => b.category))).sort();
  const wheelSizes = Array.from(
    new Set(bikes.map((b) => b.size).filter((s): s is string => Boolean(s)))
  ).sort();
  const brands = Array.from(new Set(bikes.map((b) => b.brand))).sort();
  const conditions = Array.from(new Set(bikes.map((b) => b.condition)));

  const wheelFilter = (query.wheelSize || query.size || "").trim().toLowerCase();
  const categoryFilter = (query.category || "").trim().toLowerCase();
  const brandFilter = (query.brand || "").trim().toLowerCase();
  const searchFilter = (query.search || "").trim().toLowerCase();

  const filtered = bikes.filter((bike) => {
    if (query.availability && query.availability !== "ALL") {
      if (bike.availabilityStatus !== query.availability) return false;
    }

    if (categoryFilter && bike.category.toLowerCase() !== categoryFilter) {
      return false;
    }

    if (wheelFilter) {
      const normalizedBikeSize = (bike.size || "").trim().replace(/["”]/g, "").toLowerCase();
      const normalizedFilterSize = wheelFilter.replace(/["”]/g, "");
      if (normalizedBikeSize !== normalizedFilterSize) return false;
    }

    if (brandFilter && bike.brand.toLowerCase() !== brandFilter) {
      return false;
    }

    if (query.condition && bike.condition !== query.condition) {
      return false;
    }

    if (query.minPrice !== undefined && bike.effectivePrice < query.minPrice) {
      return false;
    }

    if (query.maxPrice !== undefined && bike.effectivePrice > query.maxPrice) {
      return false;
    }

    if (searchFilter) {
      const haystack = `${bike.sku} ${bike.name} ${bike.brand} ${bike.model} ${bike.category}`.toLowerCase();
      if (!haystack.includes(searchFilter)) return false;
    }

    return true;
  });

  const sorted = [...filtered].sort((a, b) => {
    // Available units always sort ahead of Reserved/Sold when availability=ALL
    const availabilityRank = (status: GarageAvailabilityStatus) =>
      status === "AVAILABLE" ? 0 : status === "RESERVED" ? 1 : 2;
    const rankDiff =
      availabilityRank(a.availabilityStatus) - availabilityRank(b.availabilityStatus);
    if (rankDiff !== 0) return rankDiff;

    if (query.sort === "price_asc") {
      return a.effectivePrice - b.effectivePrice;
    }
    if (query.sort === "price_desc") {
      return b.effectivePrice - a.effectivePrice;
    }
    // newest (by publishedAt desc, then sku desc)
    const timeA = a.publishedAt ? Date.parse(a.publishedAt) : 0;
    const timeB = b.publishedAt ? Date.parse(b.publishedAt) : 0;
    if (timeB !== timeA) return timeB - timeA;
    return b.sku.localeCompare(a.sku);
  });

  const total = sorted.length;
  const totalPages = Math.max(1, Math.ceil(total / query.limit));
  const skip = (query.page - 1) * query.limit;
  const items = sorted.slice(skip, skip + query.limit);

  return {
    items,
    pagination: {
      page: query.page,
      limit: query.limit,
      total,
      totalPages,
      hasMore: query.page < totalPages,
    },
    filters: {
      categories,
      wheelSizes,
      brands,
      conditions,
    },
    summary: {
      availableCount,
      reservedCount,
      soldCount,
      totalPublishedCount: bikes.length,
    },
  };
}

// ─── Public Endpoint Security & CORS Helpers ─────────────────────────────────

const DEFAULT_ALLOWED_ORIGINS = [
  "https://bharathcyclehub.store",
  "https://www.bharathcyclehub.store",
  "http://localhost:5173",
  "http://localhost:4173",
  "http://localhost:4176",
];

export function verifyOptionalGarageKey(req: NextRequest): { ok: true } | { ok: false; status: number; message: string } {
  const configuredKey = process.env.GARAGE_PUBLIC_API_KEY?.trim();
  if (!configuredKey) {
    return { ok: true };
  }
  const providedKey = req.headers.get("x-bch-garage-key")?.trim();
  if (!providedKey || providedKey !== configuredKey) {
    return {
      ok: false,
      status: 401,
      message: "Invalid or missing storefront API key",
    };
  }
  return { ok: true };
}

export function withGarageCorsHeaders(req: NextRequest, response: NextResponse): NextResponse {
  const origin = req.headers.get("origin") || "";
  const extraOrigins = (process.env.GARAGE_ALLOWED_ORIGINS || "")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
  const allowedOrigins = new Set([...DEFAULT_ALLOWED_ORIGINS, ...extraOrigins]);

  if (origin && allowedOrigins.has(origin)) {
    response.headers.set("Access-Control-Allow-Origin", origin);
    response.headers.set("Vary", "Origin");
  } else if (!origin) {
    response.headers.set("Access-Control-Allow-Origin", "https://bharathcyclehub.store");
  }

  response.headers.set("Access-Control-Allow-Methods", "GET, OPTIONS");
  response.headers.set("Access-Control-Allow-Headers", "Content-Type, X-BCH-Garage-Key");
  response.headers.set("Cache-Control", "no-store, max-age=0");
  return response;
}

