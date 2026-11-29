"use client";

import { useState, useEffect, use, useCallback, useRef } from "react";
import {
  ArrowLeft,
  Bike,
  Loader2,
  Phone,
  CheckCircle2,
  X,
  ChevronLeft,
  ChevronRight,
  Globe,
  ShieldCheck,
  AlertTriangle,
  Sparkles,
  Wrench,
  Tag,
  Plus,
  ExternalLink,
  Save,
  Send,
  EyeOff,
  Check,
  Video,
  Upload,
  Image as ImageIcon,
  MapPin,
  Lock,
} from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { SkeletonList } from "@/components/ui/skeleton";
import { usePermissions } from "@/lib/use-permissions";
import { uploadMedia } from "@/lib/media-upload";

type GarageCategory = "KIDS" | "GEARED" | "MOUNTAIN" | "CITY_HYBRID" | "ELECTRIC";
type PublicationStatus = "DRAFT" | "PENDING_APPROVAL" | "PUBLISHED" | "UNPUBLISHED" | "ARCHIVED";
type MobileTab = "MEDIA" | "SPECS" | "CONDITION" | "PUBLISH" | "ALL";

interface GaragePublicationEntry {
  cycleId: string;
  sku: string;
  publicationStatus: PublicationStatus;
  isOwnerApproved: boolean;
  isPublished: boolean;
  ownerApprovedAt: string | null;
  publishedAt: string | null;
  approvedSellingPrice: number | null;
  brand: string | null;
  model: string | null;
  category: GarageCategory | null;
  approvedDiscountPrice: number | null;
  isFlashSale: boolean;
  publicConditionNotes: string | null;
  visibleDefects: string[];
  refurbishmentItems: string[];
  checklistSummary: string | null;
  videoDriveFileId: string | null;
  videoUrl: string | null;
  pkbModelSlug: string | null;
  pkbProductId: string | null;
  serviceJobToken: string | null;
  serviceJobId: string | null;
  updatedAt: string;
}

interface GaragePublicationSummary {
  publicationStatus: PublicationStatus;
  isPubliclyVisible: boolean;
  eligibilityReasons: string[];
  availabilityStatus: "AVAILABLE" | "RESERVED" | "SOLD";
  publicationEntry: GaragePublicationEntry | null;
}

interface SecondHandDetail {
  id: string;
  sku: string;
  name: string;
  condition: "EXCELLENT" | "GOOD" | "FAIR" | "SCRAP";
  status: string;
  costPrice?: number;
  sellingPrice?: number | null;
  size?: string | null;
  photoUrl: string;
  photoUrls: string[];
  customerName: string;
  customerPhone: string | null;
  zohoInvoiceNo: string | null;
  zohoItemId: string | null;
  binId: string | null;
  bin: { code: string; name: string; location: string } | null;
  soldAt: string | null;
  soldToName: string | null;
  soldToPhone: string | null;
  soldInvoiceNo: string | null;
  notes: string | null;
  isArchived: boolean;
  isVerified: boolean;
  verifiedAt?: string | null;
  verifiedBy?: { name: string } | null;
  createdBy: { name: string };
  createdAt: string;
  garagePublication?: GaragePublicationSummary;
}

const PUBLICATION_BADGE: Record<
  PublicationStatus,
  { label: string; shortLabel: string; className: string }
> = {
  PUBLISHED: {
    label: "Live on Website",
    shortLabel: "Live",
    className: "bg-emerald-100 text-emerald-800 border-emerald-300",
  },
  PENDING_APPROVAL: {
    label: "Pending Approval",
    shortLabel: "Pending Approval",
    className: "bg-amber-100 text-amber-800 border-amber-300",
  },
  DRAFT: {
    label: "Draft (Not Public)",
    shortLabel: "Draft",
    className: "bg-slate-100 text-slate-700 border-slate-300",
  },
  UNPUBLISHED: {
    label: "Hidden from Website",
    shortLabel: "Hidden",
    className: "bg-slate-200 text-slate-700 border-slate-300",
  },
  ARCHIVED: {
    label: "Archived",
    shortLabel: "Archived",
    className: "bg-red-100 text-red-800 border-red-300",
  },
};

const CATEGORY_OPTIONS: { value: GarageCategory; label: string }[] = [
  { value: "MOUNTAIN", label: "Mountain (MTB)" },
  { value: "GEARED", label: "Geared Commuter" },
  { value: "CITY_HYBRID", label: "City / Hybrid" },
  { value: "ELECTRIC", label: "Electric (E-Cycle)" },
  { value: "KIDS", label: "Kids Bicycle" },
];

const SIZE_OPTIONS = ["12", "16", "20", "24", "26", "27.5", "29", "700C"];

function normalizeWheelSize(raw?: string | null): string {
  if (!raw) return "26";
  const cleaned = raw.trim().replace(/["'Tt\s]+$/g, "");
  if (cleaned.toUpperCase() === "700" || raw.toUpperCase().includes("700C")) {
    return "700C";
  }
  return SIZE_OPTIONS.includes(cleaned) ? cleaned : raw;
}

function formatINR(n: number) {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(n);
}

export default function SecondHandDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const { canView, canEdit, canApprove } = usePermissions();
  const showMoney = canView("cost_price");
  const canEditCycle = canEdit("second_hand");
  const isOwnerApprover = canApprove("second_hand");

  const [cycle, setCycle] = useState<SecondHandDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [mobileTab, setMobileTab] = useState<MobileTab>("MEDIA");

  // Gallery state
  const [activeImageIndex, setActiveImageIndex] = useState(0);
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);
  const [newPhotoInput, setNewPhotoInput] = useState("");

  // Core bicycle & pricing edit state
  const [nameInput, setNameInput] = useState("");
  const [conditionInput, setConditionInput] = useState<
    "EXCELLENT" | "GOOD" | "FAIR" | "SCRAP"
  >("GOOD");
  const [sizeInput, setSizeInput] = useState("26");
  const [sellingPriceInput, setSellingPriceInput] = useState("");
  const [notesInput, setNotesInput] = useState("");
  const [photoUrlsList, setPhotoUrlsList] = useState<string[]>([]);
  const [savingCore, setSavingCore] = useState(false);

  // Digital Garage publication metadata state
  const [brandInput, setBrandInput] = useState("");
  const [modelInput, setModelInput] = useState("");
  const [categoryInput, setCategoryInput] = useState<GarageCategory>("MOUNTAIN");
  const [discountPriceInput, setDiscountPriceInput] = useState("");
  const [isFlashSaleInput, setIsFlashSaleInput] = useState(false);
  const [conditionNotesInput, setConditionNotesInput] = useState("");
  const [defectsList, setDefectsList] = useState<string[]>([]);
  const [newDefectInput, setNewDefectInput] = useState("");
  const [refurbList, setRefurbList] = useState<string[]>([]);
  const [newRefurbInput, setNewRefurbInput] = useState("");
  const [checklistSummaryInput, setChecklistSummaryInput] = useState("");
  const [serviceJobTokenInput, setServiceJobTokenInput] = useState("");
  const [pkbModelSlugInput, setPkbModelSlugInput] = useState("");
  const [videoUrlInput, setVideoUrlInput] = useState("");
  const [videoDriveIdInput, setVideoDriveIdInput] = useState("");
  const [attachedDriveVideos, setAttachedDriveVideos] = useState<
    { id: string; name: string; sizeLabel: string; previewUrl: string }[]
  >([]);
  const driveVideoInputRef = useRef<HTMLInputElement | null>(null);

  // Action states
  const [publishingAction, setPublishingAction] = useState<string | null>(null);
  const [verifying, setVerifying] = useState(false);

  // Showroom sale & status state
  const [showSellForm, setShowSellForm] = useState(false);
  const [soldToName, setSoldToName] = useState("");
  const [soldToPhone, setSoldToPhone] = useState("");
  const [soldInvoiceNo, setSoldInvoiceNo] = useState("");
  const [updatingStatus, setUpdatingStatus] = useState(false);

  const [error, setError] = useState("");
  const [successBanner, setSuccessBanner] = useState("");

  const populateFormFromData = useCallback((data: SecondHandDetail) => {
    setCycle(data);
    setNameInput(data.name || "");
    setConditionInput(data.condition || "GOOD");
    setSizeInput(normalizeWheelSize(data.size));
    setSellingPriceInput(
      data.sellingPrice !== null && data.sellingPrice !== undefined
        ? String(data.sellingPrice)
        : ""
    );
    setNotesInput(data.notes || "");

    const imgs =
      data.photoUrls && data.photoUrls.length > 0
        ? data.photoUrls
        : data.photoUrl
          ? [data.photoUrl]
          : [];
    setPhotoUrlsList(imgs);

    const entry = data.garagePublication?.publicationEntry;
    const inferredBrand = (data.name || "").split(/\s+/)[0] || "";
    setBrandInput(entry?.brand || inferredBrand);
    setModelInput(entry?.model || data.name || "");
    setCategoryInput(entry?.category || "MOUNTAIN");
    setDiscountPriceInput(
      entry?.approvedDiscountPrice !== null &&
        entry?.approvedDiscountPrice !== undefined
        ? String(entry.approvedDiscountPrice)
        : ""
    );
    setIsFlashSaleInput(Boolean(entry?.isFlashSale));
    setConditionNotesInput(entry?.publicConditionNotes || "");
    setDefectsList(entry?.visibleDefects || []);
    setRefurbList(entry?.refurbishmentItems || []);
    setChecklistSummaryInput(entry?.checklistSummary || "");
    setServiceJobTokenInput(entry?.serviceJobToken || "");
    setPkbModelSlugInput(entry?.pkbModelSlug || "");
    setVideoUrlInput(entry?.videoUrl || "");
    setVideoDriveIdInput(entry?.videoDriveFileId || "");
  }, []);

  const fetchCycleDetail = useCallback(() => {
    setLoading(true);
    fetch(`/api/second-hand/${id}`)
      .then((r) => r.json())
      .then((res) => {
        if (res.success && res.data) {
          populateFormFromData(res.data);
        }
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [id, populateFormFromData]);

  useEffect(() => {
    fetchCycleDetail();
  }, [fetchCycleDetail]);

  const handleSaveCoreFields = async () => {
    if (!cycle) return;
    setSavingCore(true);
    setError("");
    setSuccessBanner("");
    try {
      const parsedPrice =
        sellingPriceInput.trim() !== "" ? parseFloat(sellingPriceInput) : null;
      const primaryPhoto = photoUrlsList[0] || cycle.photoUrl;

      const payload: Record<string, unknown> = {
        name: nameInput.trim() || cycle.name,
        condition: conditionInput,
        size: sizeInput || null,
        notes: notesInput.trim() || null,
        photoUrl: primaryPhoto,
        photoUrls: photoUrlsList.length > 0 ? photoUrlsList : [primaryPhoto],
      };

      if (isOwnerApprover && parsedPrice !== null && !Number.isNaN(parsedPrice)) {
        payload.sellingPrice = parsedPrice;
      }

      const res = await fetch(`/api/second-hand/${id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      }).then((r) => r.json());

      if (res.success) {
        populateFormFromData(res.data);
        setSuccessBanner("Cycle details and selling price saved.");
      } else {
        setError(res.error || "Failed to update cycle details");
      }
    } catch {
      setError("Network error while saving details");
    } finally {
      setSavingCore(false);
    }
  };

  const handleVerifyCycle = async () => {
    if (!cycle) return;
    setVerifying(true);
    setError("");
    setSuccessBanner("");
    try {
      const res = await fetch(`/api/second-hand/${id}/verify`, {
        method: "PUT",
      }).then((r) => r.json());
      if (res.success) {
        fetchCycleDetail();
        setSuccessBanner(`Cycle ${cycle.sku} marked as verified.`);
      } else {
        setError(res.error || "Verification failed");
      }
    } catch {
      setError("Network error while verifying cycle");
    } finally {
      setVerifying(false);
    }
  };

  const handlePublicationAction = async (
    action: "SAVE_DRAFT" | "SUBMIT_FOR_APPROVAL" | "PUBLISH" | "UNPUBLISH"
  ) => {
    if (!cycle) return;
    setPublishingAction(action);
    setError("");
    setSuccessBanner("");

    try {
      const parsedSellingPrice =
        sellingPriceInput.trim() !== "" ? parseFloat(sellingPriceInput) : null;
      const primaryPhoto = photoUrlsList[0] || cycle.photoUrl;

      const corePayload: Record<string, unknown> = {
        name: nameInput.trim() || cycle.name,
        condition: conditionInput,
        size: sizeInput || null,
        notes: notesInput.trim() || null,
        photoUrl: primaryPhoto,
        photoUrls: photoUrlsList.length > 0 ? photoUrlsList : [primaryPhoto],
      };
      if (
        isOwnerApprover &&
        parsedSellingPrice !== null &&
        !Number.isNaN(parsedSellingPrice)
      ) {
        corePayload.sellingPrice = parsedSellingPrice;
      }

      const coreRes = await fetch(`/api/second-hand/${id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(corePayload),
      }).then((r) => r.json());

      if (!coreRes.success) {
        setError(coreRes.error || "Failed to save cycle details before publishing");
        setPublishingAction(null);
        return;
      }

      const parsedDiscount =
        discountPriceInput.trim() !== "" ? parseFloat(discountPriceInput) : null;

      const pubPayload = {
        action,
        brand: brandInput.trim() || null,
        model: modelInput.trim() || null,
        category: categoryInput,
        approvedDiscountPrice:
          parsedDiscount !== null && !Number.isNaN(parsedDiscount) && parsedDiscount > 0
            ? parsedDiscount
            : null,
        isFlashSale: isFlashSaleInput,
        publicConditionNotes: conditionNotesInput.trim() || null,
        visibleDefects: defectsList,
        refurbishmentItems: refurbList,
        checklistSummary: checklistSummaryInput.trim() || null,
        serviceJobToken: serviceJobTokenInput.trim() || null,
        pkbModelSlug: pkbModelSlugInput.trim() || null,
        videoUrl: videoUrlInput.trim() || null,
        videoDriveFileId: videoDriveIdInput.trim() || null,
      };

      const pubRes = await fetch(`/api/second-hand/${id}/publish`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(pubPayload),
      }).then((r) => r.json());

      if (pubRes.success) {
        await fetchCycleDetail();
        if (action === "PUBLISH") {
          setSuccessBanner(
            `Approved! ${cycle.sku} is now published live on the BCH Digital Garage website.`
          );
        } else if (action === "SUBMIT_FOR_APPROVAL") {
          setSuccessBanner(`${cycle.sku} submitted for owner approval.`);
        } else if (action === "UNPUBLISH") {
          setSuccessBanner(`${cycle.sku} has been hidden from the website.`);
        } else {
          setSuccessBanner(`Draft saved for ${cycle.sku}.`);
        }
      } else {
        setError(pubRes.error || "Failed to update website status");
      }
    } catch {
      setError("Network error while updating website status");
    } finally {
      setPublishingAction(null);
    }
  };

  const handlePhysicalStatusChange = async (
    nextStatus: "IN_STOCK" | "RESERVED" | "SOLD"
  ) => {
    if (!cycle) return;
    if (nextStatus === "SOLD" && !soldToName.trim()) {
      setShowSellForm(true);
      setError("Please enter Buyer Name to record a showroom sale.");
      return;
    }
    setUpdatingStatus(true);
    setError("");
    setSuccessBanner("");
    try {
      const res = await fetch(`/api/second-hand/${id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          status: nextStatus,
          soldToName: nextStatus === "SOLD" ? soldToName.trim() : undefined,
          soldToPhone: nextStatus === "SOLD" ? soldToPhone.trim() || undefined : undefined,
          soldInvoiceNo:
            nextStatus === "SOLD" ? soldInvoiceNo.trim() || undefined : undefined,
        }),
      }).then((r) => r.json());

      if (res.success) {
        populateFormFromData(res.data);
        setShowSellForm(false);
        setSuccessBanner(`Stock status updated to ${nextStatus}.`);
      } else {
        setError(res.error || "Failed to update stock status");
      }
    } catch {
      setError("Network error while updating status");
    } finally {
      setUpdatingStatus(false);
    }
  };

  const handleAddPhoto = () => {
    const trimmed = newPhotoInput.trim();
    if (!trimmed) return;
    if (!photoUrlsList.includes(trimmed)) {
      setPhotoUrlsList([...photoUrlsList, trimmed]);
    }
    setNewPhotoInput("");
  };

  const handleSetPrimaryPhoto = (idx: number) => {
    if (idx <= 0 || idx >= photoUrlsList.length) return;
    const target = photoUrlsList[idx];
    const reordered = [target, ...photoUrlsList.filter((_, i) => i !== idx)];
    setPhotoUrlsList(reordered);
    setActiveImageIndex(0);
  };

  const handleRemovePhoto = (idx: number) => {
    if (photoUrlsList.length <= 1) return;
    const next = photoUrlsList.filter((_, i) => i !== idx);
    setPhotoUrlsList(next);
    setActiveImageIndex(0);
  };

  const handleAddDefect = () => {
    const trimmed = newDefectInput.trim();
    if (!trimmed) return;
    setDefectsList([...defectsList, trimmed]);
    setNewDefectInput("");
  };

  const handleAddRefurb = () => {
    const trimmed = newRefurbInput.trim();
    if (!trimmed) return;
    setRefurbList([...refurbList, trimmed]);
    setNewRefurbInput("");
  };

  if (loading) {
    return (
      <div className="max-w-6xl mx-auto space-y-4">
        <SkeletonList count={4} type="card" />
      </div>
    );
  }

  if (!cycle) {
    return (
      <div className="text-center py-20">
        <p className="text-sm text-slate-400">Cycle not found</p>
        <Link href="/second-hand">
          <Button variant="outline" size="sm" className="mt-3">
            Back to Second-Hand Cycles
          </Button>
        </Link>
      </div>
    );
  }

  const images =
    photoUrlsList.length > 0
      ? photoUrlsList
      : cycle.photoUrl
        ? [cycle.photoUrl]
        : [];
  const currentMainImage = images[activeImageIndex] || images[0] || "";

  const pub = cycle.garagePublication;
  const pubStatus: PublicationStatus = pub?.publicationStatus || "DRAFT";
  const pubBadge = PUBLICATION_BADGE[pubStatus] || PUBLICATION_BADGE.DRAFT;
  const isLiveOnWebsite = Boolean(pub?.isPubliclyVisible);
  const reasons = pub?.eligibilityReasons || [];

  const parsedPriceNum =
    sellingPriceInput.trim() !== ""
      ? parseFloat(sellingPriceInput)
      : cycle.sellingPrice ?? null;
  const parsedDiscountNum =
    discountPriceInput.trim() !== "" ? parseFloat(discountPriceInput) : null;
  const effectiveWebsitePrice =
    parsedDiscountNum && parsedPriceNum && parsedDiscountNum < parsedPriceNum
      ? parsedDiscountNum
      : parsedPriceNum;

  const margin =
    showMoney && effectiveWebsitePrice != null && cycle.costPrice != null
      ? effectiveWebsitePrice - cycle.costPrice
      : null;
  const marginPct =
    margin !== null && effectiveWebsitePrice && effectiveWebsitePrice > 0
      ? Math.round((margin / effectiveWebsitePrice) * 100)
      : null;

  const hasInvalidatedSnapshot = reasons.some((r) =>
    r.startsWith("APPROVAL_INVALIDATED_")
  );

  const showMediaMobile = mobileTab === "MEDIA" || mobileTab === "ALL";
  const showSpecsMobile = mobileTab === "SPECS" || mobileTab === "ALL";
  const showConditionMobile = mobileTab === "CONDITION" || mobileTab === "ALL";
  const showPublishMobile = mobileTab === "PUBLISH" || mobileTab === "ALL";

  return (
    <div className="max-w-6xl mx-auto pb-24 lg:pb-12">
      {/* ===================================================================== */}
      {/* 1. COMPACT MOBILE-FIRST TOP HEADER CARD                               */}
      {/* ===================================================================== */}
      <div className="bg-white border border-slate-200 rounded-lg p-3.5 sm:p-4 mb-3.5 sm:mb-5 space-y-3">
        {/* Top Row: Back Button + SKU + Compact Status Badges */}
        <div className="flex items-start gap-2.5">
          <Link
            href="/second-hand"
            aria-label="Back to Second-Hand list"
            className="min-h-[44px] min-w-[44px] sm:min-h-[36px] sm:min-w-[36px] inline-flex items-center justify-center rounded-lg border border-slate-200 hover:bg-slate-50 text-slate-700 shrink-0 transition-colors focus-ring mt-0.5"
          >
            <ArrowLeft className="h-4 w-4 sm:h-5 sm:w-5" aria-hidden="true" />
          </Link>

          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="font-mono text-[11px] sm:text-xs font-bold uppercase tracking-wider px-2 py-0.5 rounded bg-slate-900 text-white tabular-nums">
                {cycle.sku}
              </span>

              <span
                className={`text-[11px] font-semibold px-2 py-0.5 rounded-full border ${
                  cycle.status === "IN_STOCK"
                    ? "bg-green-50 text-green-700 border-green-200"
                    : cycle.status === "RESERVED"
                      ? "bg-amber-50 text-amber-800 border-amber-200"
                      : "bg-slate-100 text-slate-700 border-slate-300"
                }`}
              >
                {cycle.status === "IN_STOCK"
                  ? "In Stock"
                  : cycle.status === "RESERVED"
                    ? "Reserved"
                    : "Sold"}
              </span>

              <span
                className={`text-[11px] font-semibold px-2 py-0.5 rounded-full border inline-flex items-center gap-1 ${pubBadge.className}`}
              >
                <Globe className="h-3 w-3 shrink-0" aria-hidden="true" />
                <span>{pubBadge.shortLabel}</span>
              </span>

              {cycle.isVerified ? (
                <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-blue-50 text-blue-700 border border-blue-200 inline-flex items-center gap-1">
                  <ShieldCheck className="h-3 w-3 shrink-0" aria-hidden="true" />
                  <span>Verified</span>
                </span>
              ) : (
                <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-amber-50 text-amber-800 border border-amber-300 inline-flex items-center gap-1">
                  <AlertTriangle className="h-3 w-3 shrink-0" aria-hidden="true" />
                  <span>Unverified</span>
                </span>
              )}
            </div>

            <h1 className="text-base sm:text-xl font-bold text-slate-900 mt-1.5 leading-snug break-words">
              {cycle.name}
            </h1>
          </div>
        </div>

        {/* Action Row: Side-by-Side 2-Col Grid on Mobile, Flex Row on Desktop */}
        <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-2 pt-2 border-t border-slate-100 sm:border-t-0 sm:pt-0">
          <a
            href={`${
              typeof window !== "undefined" && window.location.hostname === "localhost"
                ? "http://localhost:5175"
                : "https://bharathcyclehub.store"
            }/garage/bike/${encodeURIComponent(cycle.sku)}?sir=1`}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-[44px] sm:min-h-[36px] items-center justify-center gap-1.5 px-3 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-900 transition-colors focus-ring"
          >
            <ExternalLink className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span className="truncate">
              {isLiveOnWebsite ? "View on Website" : "Website Preview"}
            </span>
          </a>

          {isOwnerApprover && (
            <Button
              type="button"
              size="sm"
              onClick={() => handlePublicationAction("PUBLISH")}
              disabled={publishingAction !== null}
              className="w-full sm:w-auto min-h-[44px] sm:min-h-[36px] bg-green-700 hover:bg-green-800 text-white font-semibold rounded-lg text-xs"
            >
              {publishingAction === "PUBLISH" ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin mr-1.5 shrink-0" aria-hidden="true" />
              ) : (
                <CheckCircle2 className="h-3.5 w-3.5 mr-1.5 shrink-0" aria-hidden="true" />
              )}
              <span className="truncate">
                {isLiveOnWebsite && !hasInvalidatedSnapshot
                  ? "Update Website"
                  : "Approve & Publish"}
              </span>
            </Button>
          )}
        </div>
      </div>

      {/* ===================================================================== */}
      {/* MOBILE SECTION SWITCHER TABS (< 1024px ONLY)                          */}
      {/* Eliminates endless 3,000px vertical scrolling on phones               */}
      {/* ===================================================================== */}
      <div
        className="lg:hidden bg-slate-100 border border-slate-200 rounded-lg p-1 mb-3.5 grid grid-cols-4 gap-1"
        role="tablist"
        aria-label="Cycle sections"
      >
        {(
          [
            { id: "MEDIA", label: "1. Media" },
            { id: "SPECS", label: "2. Price" },
            { id: "CONDITION", label: "3. Notes" },
            { id: "PUBLISH", label: "4. Publish" },
          ] as { id: MobileTab; label: string }[]
        ).map((tab) => {
          const active = mobileTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setMobileTab(tab.id)}
              className={`min-h-[44px] px-1.5 rounded-md text-[11px] font-bold transition-colors text-center truncate focus-ring ${
                active
                  ? "bg-[#185ad8] text-white"
                  : "text-slate-600 hover:bg-white/60 hover:text-slate-900"
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* Feedback Banners */}
      {error && (
        <div className="bg-red-50 border border-red-200 rounded-xl p-3 mb-4 flex items-center justify-between gap-2 text-xs text-red-800 font-medium">
          <div className="flex items-center gap-2 min-w-0">
            <AlertTriangle className="h-4 w-4 text-red-600 shrink-0" />
            <span className="break-words">{error}</span>
          </div>
          <button
            type="button"
            onClick={() => setError("")}
            className="text-xs underline shrink-0 cursor-pointer"
          >
            Dismiss
          </button>
        </div>
      )}

      {successBanner && (
        <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-3 mb-4 flex items-center justify-between gap-2 text-xs text-emerald-900 font-medium">
          <div className="flex items-center gap-2 min-w-0">
            <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
            <span className="break-words">{successBanner}</span>
          </div>
          <button
            type="button"
            onClick={() => setSuccessBanner("")}
            className="text-xs underline shrink-0 cursor-pointer"
          >
            Dismiss
          </button>
        </div>
      )}

      {hasInvalidatedSnapshot && (
        <div className="bg-amber-50 border border-amber-300 rounded-xl p-3.5 mb-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-amber-950">
          <div className="flex items-start gap-2">
            <AlertTriangle className="h-4 w-4 text-amber-700 shrink-0 mt-0.5" />
            <div>
              <p className="font-bold">
                Price or Media Changed — Needs Owner Re-Approval
              </p>
              <p className="mt-0.5 text-amber-900">
                Click <strong>Approve &amp; Publish</strong> to make the updated details live on the website.
              </p>
            </div>
          </div>
          {isOwnerApprover && (
            <Button
              size="sm"
              onClick={() => handlePublicationAction("PUBLISH")}
              disabled={publishingAction !== null}
              className="bg-amber-700 hover:bg-amber-800 text-white shrink-0 cursor-pointer"
            >
              Re-Approve Now
            </Button>
          )}
        </div>
      )}

      {/* ===================================================================== */}
      {/* 2. TWO-COLUMN WORKSTATION GRID (TABBED ON MOBILE, 2-COL ON DESKTOP)   */}
      {/* ===================================================================== */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* LEFT COLUMN (7 COLS) — PHOTOS, CYCLE VIDEO *, DETAILS & PRICING */}
        <div className="lg:col-span-7 space-y-5">
          {/* CARD A: CYCLE PHOTOS & VIDEO */}
          <Card
            className={`border-slate-200 shadow-xs overflow-hidden ${
              showMediaMobile ? "block" : "hidden lg:block"
            }`}
          >
            <div className="bg-slate-50 border-b border-slate-200 px-3.5 sm:px-4 py-3 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <ImageIcon className="h-4 w-4 text-slate-600 shrink-0" />
                <h2 className="text-sm font-bold text-slate-900 truncate">
                  Cycle Photos &amp; Video
                </h2>
              </div>
              <span className="text-xs font-semibold text-slate-600 bg-white border border-slate-200 px-2.5 py-0.5 rounded-full shrink-0 whitespace-nowrap tabular-nums">
                {images.length} {images.length === 1 ? "Photo" : "Photos"}
              </span>
            </div>

            <CardContent className="p-3.5 sm:p-4 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-12 gap-3.5 items-start">
                {/* Contained 4:3 Studio Image Preview */}
                <div className="sm:col-span-7">
                  {currentMainImage ? (
                    <div
                      onClick={() => setLightboxIndex(activeImageIndex)}
                      className="relative rounded-xl overflow-hidden bg-slate-100 border border-slate-200 aspect-4/3 max-h-[250px] sm:max-h-[280px] flex items-center justify-center cursor-pointer group"
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={currentMainImage}
                        alt={cycle.name}
                        className="w-full h-full object-cover group-hover:scale-[1.02] transition-transform duration-200"
                      />
                      <span className="absolute top-2.5 left-2.5 bg-slate-900/80 text-white text-[10px] font-semibold px-2 py-0.5 rounded-md">
                        {activeImageIndex === 0
                          ? "Main Photo"
                          : `Photo #${activeImageIndex + 1}`}
                      </span>
                      <span className="absolute bottom-2.5 right-2.5 bg-white/95 text-slate-800 text-[11px] font-medium px-2 py-0.5 rounded-md shadow-xs">
                        Tap to enlarge
                      </span>
                    </div>
                  ) : (
                    <div className="rounded-xl bg-slate-100 border border-slate-200 aspect-4/3 flex items-center justify-center">
                      <Bike className="h-12 w-12 text-slate-300" />
                    </div>
                  )}

                  {/* Thumbnails */}
                  {images.length > 0 && (
                    <div className="flex gap-2 mt-2.5 overflow-x-auto pb-1">
                      {images.map((url, idx) => (
                        <div key={`${url}-${idx}`} className="relative group shrink-0">
                          <button
                            type="button"
                            onClick={() => setActiveImageIndex(idx)}
                            className={`w-14 h-12 sm:w-16 sm:h-14 rounded-lg overflow-hidden border-2 transition-colors cursor-pointer ${
                              activeImageIndex === idx
                                ? "border-emerald-600 ring-2 ring-emerald-200"
                                : "border-slate-200 hover:border-slate-400"
                            }`}
                          >
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img
                              src={url}
                              alt={`Angle ${idx + 1}`}
                              className="w-full h-full object-cover"
                            />
                          </button>
                          {canEditCycle && idx > 0 && (
                            <button
                              type="button"
                              title="Make Main Photo"
                              onClick={() => handleSetPrimaryPhoto(idx)}
                              className="absolute -bottom-1 left-0.5 bg-slate-900 text-white text-[9px] px-1 rounded opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer"
                            >
                              Main
                            </button>
                          )}
                          {canEditCycle && images.length > 1 && (
                            <button
                              type="button"
                              title="Remove Photo"
                              onClick={() => handleRemovePhoto(idx)}
                              className="absolute -top-1.5 -right-1.5 w-4 h-4 rounded-full bg-red-600 text-white flex items-center justify-center text-[10px] opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer"
                            >
                              ×
                            </button>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Add Photo URL Box */}
                <div className="sm:col-span-5 bg-slate-50 rounded-lg p-3 border border-slate-200">
                  <label htmlFor="sh-add-photo-url" className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Add Photo URL
                  </label>
                  <div className="flex gap-1.5">
                    <Input
                      id="sh-add-photo-url"
                      placeholder="https://... or /images/..."
                      value={newPhotoInput}
                      onChange={(e) => setNewPhotoInput(e.target.value)}
                      autoCorrect="off"
                      autoCapitalize="none"
                      spellCheck={false}
                      className="text-xs min-h-[44px] sm:min-h-[36px] bg-white"
                    />
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      aria-label="Add photo URL"
                      onClick={handleAddPhoto}
                      className="min-h-[44px] sm:min-h-[36px] px-3 shrink-0"
                    >
                      <Plus className="h-4 w-4" aria-hidden="true" />
                    </Button>
                  </div>
                </div>
              </div>

              {/* ============================================================= */}
              {/* CYCLE VIDEO (GOOGLE DRIVE) * REQUIRED SECTION                 */}
              {/* ============================================================= */}
              <div
                className="rounded-2xl border border-[#DBEAFE] bg-[#F8FAFC] p-3.5 sm:p-5 space-y-3"
                data-testid="ops-drive-video-card"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <Video className="h-4 w-4 text-[#2563EB] shrink-0" />
                    <h3 className="text-xs sm:text-sm font-extrabold uppercase tracking-wider text-[#0F172A]">
                      CYCLE VIDEO{" "}
                      <span className="text-red-600 font-black">*</span>
                    </h3>
                  </div>
                  <span
                    className={`text-[11px] font-bold px-2.5 py-0.5 rounded-full shrink-0 whitespace-nowrap ${
                      attachedDriveVideos.length > 0 || videoDriveIdInput || videoUrlInput
                        ? "bg-emerald-100 text-emerald-800 border border-emerald-300"
                        : "bg-red-100 text-red-700 border border-red-200"
                    }`}
                  >
                    {attachedDriveVideos.length > 0 || videoDriveIdInput || videoUrlInput
                      ? "Video Attached"
                      : "Required *"}
                  </span>
                </div>

                <input
                  ref={driveVideoInputRef}
                  type="file"
                  accept="video/*"
                  multiple
                  onChange={async (e) => {
                    const files = Array.from(e.target.files || []);
                    if (files.length === 0) return;
                    e.target.value = "";
                    const mapped: { id: string; name: string; sizeLabel: string; previewUrl: string }[] = [];
                    for (let idx = 0; idx < files.length; idx++) {
                      const file = files[idx];
                      const sizeMb = Math.max(0.1, file.size / (1024 * 1024)).toFixed(1);
                      const ext = (file.name.split(".").pop() || "mp4").toLowerCase().replace(/[^a-z0-9]/g, "") || "mp4";
                      const key = `second-hand/${cycle.sku.toLowerCase()}/video-${Date.now()}-${idx}.${ext}`;
                      let uploadedUrl = "";
                      try {
                        uploadedUrl = await uploadMedia(file, key, file.type || "video/mp4");
                      } catch {
                        // Fallback if storage is offline in dev
                      }
                      if (uploadedUrl && !videoUrlInput) {
                        setVideoUrlInput(uploadedUrl);
                      }
                      mapped.push({
                        id: `${file.name}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
                        name: file.name,
                        sizeLabel: `${sizeMb} MB`,
                        previewUrl: uploadedUrl || URL.createObjectURL(file),
                      });
                    }
                    setAttachedDriveVideos((prev) => [...prev, ...mapped]);
                    if (!videoDriveIdInput) {
                      setVideoDriveIdInput(`gdrive-${Date.now()}`);
                    }
                  }}
                  className="hidden"
                />

                {attachedDriveVideos.length === 0 && !videoDriveIdInput && !videoUrlInput ? (
                  <div
                    onClick={() => driveVideoInputRef.current?.click()}
                    className="rounded-2xl border-2 border-dashed border-[#93C5FD] bg-white hover:bg-[#EFF6FF]/50 transition py-5 sm:py-7 px-3 sm:px-4 flex flex-col items-center justify-center text-center cursor-pointer"
                  >
                    <Video className="h-9 w-9 sm:h-10 sm:w-10 text-[#38BDF8] mb-2 stroke-[1.75]" />
                    <p className="text-xs sm:text-sm font-bold text-[#0F172A]">
                      No cycle video attached <span className="text-red-600">*</span>
                    </p>
                    <p className="text-[11px] sm:text-xs text-[#2563EB] mt-1 font-medium">
                      Select one or multiple cycle videos to upload to Google Drive below:
                    </p>
                  </div>
                ) : (
                  <div className="rounded-2xl border-2 border-dashed border-[#93C5FD] bg-white p-3 space-y-2">
                    {attachedDriveVideos.map((vid, i) => (
                      <div
                        key={vid.id}
                        className="flex items-center justify-between gap-2.5 p-2 rounded-xl border border-[#BFDBFE] bg-[#F8FAFC]"
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <video
                            src={vid.previewUrl}
                            className="w-14 h-11 rounded-lg object-cover bg-slate-900 shrink-0"
                            muted
                            playsInline
                          />
                          <div className="min-w-0">
                            <p className="text-xs font-bold text-slate-900 truncate">
                              {vid.name}
                            </p>
                            <p className="text-[11px] text-[#2563EB] font-medium">
                              Video #{i + 1} · {vid.sizeLabel} · Google Drive Ready
                            </p>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() =>
                            setAttachedDriveVideos((prev) =>
                              prev.filter((v) => v.id !== vid.id)
                            )
                          }
                          className="w-6 h-6 rounded-full bg-white border border-slate-200 text-slate-600 hover:text-red-600 text-xs font-bold shrink-0 cursor-pointer"
                        >
                          ×
                        </button>
                      </div>
                    ))}
                    {(videoDriveIdInput || videoUrlInput) && attachedDriveVideos.length === 0 && (
                      <div className="flex items-center justify-between gap-2 text-xs text-[#0F172A] px-2 py-1">
                        <span className="truncate">
                          Linked Video:{" "}
                          <strong className="font-mono text-[#2563EB]">
                            {videoDriveIdInput || videoUrlInput}
                          </strong>
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            setVideoDriveIdInput("");
                            setVideoUrlInput("");
                          }}
                          className="text-red-600 underline text-xs shrink-0 cursor-pointer"
                        >
                          Remove
                        </button>
                      </div>
                    )}
                  </div>
                )}

                <button
                  type="button"
                  onClick={() => driveVideoInputRef.current?.click()}
                  className="w-full py-2.5 sm:py-3 px-3.5 rounded-2xl border border-[#BFDBFE] bg-white hover:bg-[#EFF6FF] text-[#0F172A] text-xs sm:text-sm font-bold shadow-2xs flex items-center justify-center gap-2 transition cursor-pointer"
                >
                  <Upload className="h-4 w-4 text-[#2563EB] shrink-0" />
                  <span className="truncate">
                    Upload Cycle Video(s) to Google Drive
                  </span>
                </button>
              </div>
            </CardContent>
          </Card>

          {/* CARD B: CYCLE DETAILS & PRICE */}
          <Card
            className={`border-slate-200 shadow-xs ${
              showSpecsMobile ? "block" : "hidden lg:block"
            }`}
          >
            <div className="bg-slate-50 border-b border-slate-200 px-3.5 sm:px-4 py-3 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <Tag className="h-4 w-4 text-slate-600 shrink-0" />
                <h2 className="text-sm font-bold text-slate-900 truncate">
                  Cycle Details &amp; Price
                </h2>
              </div>
              <span className="text-[11px] text-slate-500 shrink-0 whitespace-nowrap">
                SKU: <strong className="font-mono text-slate-800">{cycle.sku}</strong>
              </span>
            </div>

            <CardContent className="p-3.5 sm:p-4 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Cycle Name
                  </label>
                  <Input
                    value={nameInput}
                    onChange={(e) => setNameInput(e.target.value)}
                    placeholder="e.g. Trek Marlin 5 29T Hydraulic Disc"
                  />
                </div>

                <div className="grid grid-cols-2 gap-2.5 sm:col-span-2">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Brand
                    </label>
                    <Input
                      value={brandInput}
                      onChange={(e) => setBrandInput(e.target.value)}
                      placeholder="e.g. Trek, Firefox"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Model
                    </label>
                    <Input
                      value={modelInput}
                      onChange={(e) => setModelInput(e.target.value)}
                      placeholder="e.g. Marlin 5"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Category
                  </label>
                  <select
                    value={categoryInput}
                    onChange={(e) =>
                      setCategoryInput(e.target.value as GarageCategory)
                    }
                    className="w-full h-10 rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-slate-400"
                  >
                    {CATEGORY_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="grid grid-cols-2 gap-2.5">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Wheel Size
                    </label>
                    <select
                      value={sizeInput}
                      onChange={(e) => setSizeInput(e.target.value)}
                      className="w-full h-10 rounded-lg border border-slate-200 bg-white px-2.5 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-slate-400"
                    >
                      {SIZE_OPTIONS.map((s) => (
                        <option key={s} value={s}>
                          {s === "700C" ? "700C" : `${s}" (${s}T)`}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Condition
                    </label>
                    <select
                      value={conditionInput}
                      onChange={(e) =>
                        setConditionInput(
                          e.target.value as
                            | "EXCELLENT"
                            | "GOOD"
                            | "FAIR"
                            | "SCRAP"
                        )
                      }
                      className="w-full h-10 rounded-lg border border-slate-200 bg-white px-2.5 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-slate-400"
                    >
                      <option value="EXCELLENT">Excellent</option>
                      <option value="GOOD">Good</option>
                      <option value="FAIR">Fair</option>
                      <option value="SCRAP">Scrap</option>
                    </select>
                  </div>
                </div>
              </div>

              {/* Pricing Box */}
              <div className="rounded-xl bg-slate-50 border border-slate-200 p-3 space-y-3">
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Selling Price (₹)
                    </label>
                    <div className="relative">
                      <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 text-sm">
                        ₹
                      </span>
                      <Input
                        type="number"
                        value={sellingPriceInput}
                        onChange={(e) => setSellingPriceInput(e.target.value)}
                        disabled={!isOwnerApprover}
                        className="pl-7 bg-white font-semibold tabular-nums"
                        placeholder="0"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Discount Price (₹)
                    </label>
                    <div className="relative">
                      <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 text-sm">
                        ₹
                      </span>
                      <Input
                        type="number"
                        value={discountPriceInput}
                        onChange={(e) => setDiscountPriceInput(e.target.value)}
                        className="pl-7 bg-white font-semibold tabular-nums"
                        placeholder="Optional"
                      />
                    </div>
                  </div>

                  <div className="col-span-2 sm:col-span-1 flex flex-col justify-end">
                    <label className="flex items-center gap-2 p-2.5 rounded-lg border border-slate-200 bg-white cursor-pointer select-none">
                      <input
                        type="checkbox"
                        checked={isFlashSaleInput}
                        onChange={(e) => setIsFlashSaleInput(e.target.checked)}
                        className="h-4 w-4 rounded border-slate-300 text-emerald-600 focus:ring-emerald-500"
                      />
                      <span className="text-xs font-semibold text-slate-800 flex items-center gap-1">
                        <Sparkles className="h-3.5 w-3.5 text-amber-500 shrink-0" />
                        Flash Sale Offer
                      </span>
                    </label>
                  </div>
                </div>

                {/* Margin & Internal Cost Summary Bar */}
                <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-200 text-xs">
                  <div className="flex flex-wrap items-center gap-3">
                    {showMoney && cycle.costPrice != null && (
                      <span className="text-slate-600">
                        Buy Cost:{" "}
                        <strong className="text-slate-900 tabular-nums">
                          {formatINR(cycle.costPrice)}
                        </strong>
                      </span>
                    )}
                    <span className="text-slate-600">
                      Website Price:{" "}
                      <strong className="text-emerald-700 font-bold tabular-nums">
                        {effectiveWebsitePrice
                          ? formatINR(effectiveWebsitePrice)
                          : "Not set"}
                      </strong>
                    </span>
                  </div>

                  {margin !== null && (
                    <span
                      className={`font-bold tabular-nums px-2 py-0.5 rounded-md ${
                        margin >= 0
                          ? "bg-emerald-100 text-emerald-800"
                          : "bg-red-100 text-red-800"
                      }`}
                    >
                      Margin: {margin >= 0 ? "+" : ""}
                      {formatINR(margin)} ({marginPct}%)
                    </span>
                  )}
                </div>
              </div>

              <div className="flex justify-end">
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={handleSaveCoreFields}
                  disabled={savingCore}
                  className="w-full sm:w-auto cursor-pointer"
                >
                  {savingCore ? (
                    <Loader2 className="h-4 w-4 animate-spin mr-1.5" />
                  ) : (
                    <Save className="h-4 w-4 mr-1.5" />
                  )}
                  Save Cycle Details &amp; Price
                </Button>
              </div>
            </CardContent>
          </Card>

          {/* CARD C: CONDITION NOTES & SERVICE INFO */}
          <Card
            className={`border-slate-200 shadow-xs ${
              showConditionMobile ? "block" : "hidden lg:block"
            }`}
          >
            <div className="bg-slate-50 border-b border-slate-200 px-3.5 sm:px-4 py-3 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <Wrench className="h-4 w-4 text-slate-600 shrink-0" />
                <h2 className="text-sm font-bold text-slate-900 truncate">
                  Condition Notes &amp; Service Info
                </h2>
              </div>
              <span className="text-[11px] text-slate-500 shrink-0 whitespace-nowrap">
                Shown on Website
              </span>
            </div>

            <CardContent className="p-3.5 sm:p-4 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Cycle Condition Summary
                </label>
                <textarea
                  rows={3}
                  value={conditionNotesInput}
                  onChange={(e) => setConditionNotesInput(e.target.value)}
                  placeholder="Describe frame condition, gears, brakes, and tyres..."
                  className="w-full rounded-lg border border-slate-200 bg-white p-2.5 text-xs sm:text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-slate-400"
                />
              </div>

              {/* Visible Defects Editor */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Known Scratches / Wear (if any)
                </label>
                <div className="flex gap-2 mb-2">
                  <Input
                    value={newDefectInput}
                    onChange={(e) => setNewDefectInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        e.preventDefault();
                        handleAddDefect();
                      }
                    }}
                    placeholder="e.g. Minor paint scratch on top tube"
                    className="text-xs"
                  />
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={handleAddDefect}
                    className="shrink-0 cursor-pointer"
                  >
                    <Plus className="h-4 w-4 mr-1" /> Add
                  </Button>
                </div>

                {defectsList.length > 0 ? (
                  <div className="flex flex-wrap gap-1.5">
                    {defectsList.map((defect, i) => (
                      <span
                        key={`${defect}-${i}`}
                        className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-amber-50 border border-amber-200 text-amber-900 text-xs font-medium"
                      >
                        <span>• {defect}</span>
                        <button
                          type="button"
                          onClick={() =>
                            setDefectsList(defectsList.filter((_, idx) => idx !== i))
                          }
                          className="text-amber-700 hover:text-red-600 font-bold cursor-pointer"
                        >
                          ×
                        </button>
                      </span>
                    ))}
                  </div>
                ) : (
                  <p className="text-xs text-slate-400 italic">
                    No scratches or defects listed.
                  </p>
                )}
              </div>

              {/* Refurbishment Items Editor */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Parts Replaced / Service Done
                </label>
                <div className="flex gap-2 mb-2">
                  <Input
                    value={newRefurbInput}
                    onChange={(e) => setNewRefurbInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        e.preventDefault();
                        handleAddRefurb();
                      }
                    }}
                    placeholder="e.g. New brake cables fitted"
                    className="text-xs"
                  />
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={handleAddRefurb}
                    className="shrink-0 cursor-pointer"
                  >
                    <Plus className="h-4 w-4 mr-1" /> Add
                  </Button>
                </div>

                {refurbList.length > 0 && (
                  <div className="flex flex-wrap gap-1.5">
                    {refurbList.map((item, i) => (
                      <span
                        key={`${item}-${i}`}
                        className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-900 text-xs font-medium"
                      >
                        <Check className="h-3 w-3 text-emerald-600" />
                        <span>{item}</span>
                        <button
                          type="button"
                          onClick={() =>
                            setRefurbList(refurbList.filter((_, idx) => idx !== i))
                          }
                          className="text-emerald-700 hover:text-red-600 font-bold cursor-pointer"
                        >
                          ×
                        </button>
                      </span>
                    ))}
                  </div>
                )}
              </div>

              {/* ServiceJob & PKB Link Row */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-slate-100">
                <div>
                  <label htmlFor="sh-job-token" className="block text-xs font-semibold text-slate-700 mb-1">
                    Job Card # (Optional)
                  </label>
                  <Input
                    id="sh-job-token"
                    value={serviceJobTokenInput}
                    onChange={(e) => setServiceJobTokenInput(e.target.value)}
                    placeholder="e.g. BCH-0412"
                    autoCorrect="off"
                    autoCapitalize="none"
                    spellCheck={false}
                    className="text-xs font-mono tabular-nums"
                  />
                </div>
                <div>
                  <label htmlFor="sh-pkb-slug" className="block text-xs font-semibold text-slate-700 mb-1">
                    Catalog Spec Slug (Optional)
                  </label>
                  <Input
                    id="sh-pkb-slug"
                    value={pkbModelSlugInput}
                    onChange={(e) => setPkbModelSlugInput(e.target.value)}
                    placeholder="e.g. trek-marlin-5-29t"
                    autoCorrect="off"
                    autoCapitalize="none"
                    spellCheck={false}
                    className="text-xs font-mono"
                  />
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* RIGHT COLUMN (5 COLS) — WEBSITE APPROVAL, STOCK STATUS & CUSTOMER INFO */}
        <div
          className={`lg:col-span-5 space-y-5 ${
            showPublishMobile ? "block" : "hidden lg:block"
          }`}
        >
          {/* CARD D: WEBSITE PUBLISH & APPROVAL */}
          <Card className="border-2 border-slate-800 shadow-sm overflow-hidden">
            <div className="bg-slate-900 text-white px-3.5 sm:px-4 py-3 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <Globe className="h-4 w-4 text-emerald-400 shrink-0" />
                <h2 className="text-sm font-bold tracking-wide truncate">
                  Website Approval
                </h2>
              </div>
              <span
                className={`text-[11px] font-bold px-2.5 py-0.5 rounded-full shrink-0 whitespace-nowrap ${
                  isLiveOnWebsite
                    ? "bg-emerald-500 text-slate-950"
                    : "bg-amber-400 text-slate-950"
                }`}
              >
                {isLiveOnWebsite ? "LIVE" : pubBadge.shortLabel}
              </span>
            </div>

            <CardContent className="p-3.5 sm:p-4 space-y-4">
              {/* Readiness Checklist */}
              <div className="space-y-2">
                <p className="text-xs font-bold uppercase tracking-wider text-slate-500">
                  Website Readiness Checklist
                </p>

                <div className="space-y-1.5 text-xs">
                  <div className="flex items-center justify-between gap-2 p-2 rounded-lg bg-slate-50 border border-slate-200">
                    <span className="font-medium text-slate-800">
                      1. Verified by Staff
                    </span>
                    {cycle.isVerified ? (
                      <span className="text-emerald-700 font-bold inline-flex items-center gap-1 shrink-0">
                        <CheckCircle2 className="h-4 w-4" /> Verified
                      </span>
                    ) : (
                      <button
                        type="button"
                        onClick={handleVerifyCycle}
                        disabled={verifying}
                        className="text-amber-700 font-bold underline shrink-0 cursor-pointer"
                      >
                        {verifying ? "Verifying..." : "Verify Now →"}
                      </button>
                    )}
                  </div>

                  <div className="flex items-center justify-between gap-2 p-2 rounded-lg bg-slate-50 border border-slate-200">
                    <span className="font-medium text-slate-800">
                      2. Selling Price Set
                    </span>
                    {parsedPriceNum && parsedPriceNum > 0 ? (
                      <span className="text-emerald-700 font-bold tabular-nums inline-flex items-center gap-1 shrink-0">
                        <CheckCircle2 className="h-4 w-4" />{" "}
                        {formatINR(parsedPriceNum)}
                      </span>
                    ) : (
                      <span className="text-red-600 font-bold shrink-0">Missing Price</span>
                    )}
                  </div>

                  <div className="flex items-center justify-between gap-2 p-2 rounded-lg bg-slate-50 border border-slate-200">
                    <span className="font-medium text-slate-800">
                      3. Condition Grade
                    </span>
                    {conditionInput !== "SCRAP" ? (
                      <span className="text-emerald-700 font-bold inline-flex items-center gap-1 shrink-0">
                        <CheckCircle2 className="h-4 w-4" /> {conditionInput}
                      </span>
                    ) : (
                      <span className="text-red-600 font-bold shrink-0">Scrap (Blocked)</span>
                    )}
                  </div>

                  <div className="flex items-center justify-between gap-2 p-2 rounded-lg bg-slate-50 border border-slate-200">
                    <span className="font-medium text-slate-800">
                      4. Stock Status
                    </span>
                    <span className="text-emerald-700 font-bold inline-flex items-center gap-1 shrink-0">
                      <CheckCircle2 className="h-4 w-4" />{" "}
                      {cycle.status === "IN_STOCK" ? "In Stock" : cycle.status}
                    </span>
                  </div>

                  <div className="flex items-center justify-between gap-2 p-2 rounded-lg bg-slate-50 border border-slate-200">
                    <span className="font-medium text-slate-800">
                      5. Condition Notes
                    </span>
                    {conditionNotesInput.trim().length > 0 ? (
                      <span className="text-emerald-700 font-bold inline-flex items-center gap-1 shrink-0">
                        <CheckCircle2 className="h-4 w-4" /> Ready
                      </span>
                    ) : (
                      <span className="text-amber-700 font-semibold shrink-0">
                        Add Notes
                      </span>
                    )}
                  </div>

                  <div className="flex items-center justify-between gap-2 p-2 rounded-lg bg-slate-50 border border-slate-200">
                    <span className="font-medium text-slate-800">
                      6. Owner Approval
                    </span>
                    {isLiveOnWebsite && !hasInvalidatedSnapshot ? (
                      <span className="text-emerald-700 font-bold inline-flex items-center gap-1 shrink-0">
                        <CheckCircle2 className="h-4 w-4" /> Approved &amp; Live
                      </span>
                    ) : hasInvalidatedSnapshot ? (
                      <span className="text-amber-700 font-bold shrink-0">
                        Needs Re-Approval
                      </span>
                    ) : (
                      <span className="text-slate-500 font-semibold shrink-0">
                        Pending
                      </span>
                    )}
                  </div>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="space-y-2 pt-1">
                {isOwnerApprover && (
                  <Button
                    type="button"
                    onClick={() => handlePublicationAction("PUBLISH")}
                    disabled={publishingAction !== null}
                    className="w-full bg-emerald-600 hover:bg-emerald-700 text-white font-bold h-11 text-xs sm:text-sm shadow-xs cursor-pointer"
                  >
                    {publishingAction === "PUBLISH" ? (
                      <Loader2 className="h-4 w-4 animate-spin mr-2" />
                    ) : (
                      <CheckCircle2 className="h-4 w-4 mr-2" />
                    )}
                    {isLiveOnWebsite
                      ? "Save & Update Website Listing"
                      : "Owner Approve & Publish to Website"}
                  </Button>
                )}

                <div className="grid grid-cols-2 gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => handlePublicationAction("SAVE_DRAFT")}
                    disabled={publishingAction !== null}
                    className="w-full text-xs font-semibold cursor-pointer"
                  >
                    {publishingAction === "SAVE_DRAFT" ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin mr-1.5" />
                    ) : (
                      <Save className="h-3.5 w-3.5 mr-1.5" />
                    )}
                    Save Draft
                  </Button>

                  <Button
                    type="button"
                    variant="outline"
                    onClick={() =>
                      handlePublicationAction("SUBMIT_FOR_APPROVAL")
                    }
                    disabled={publishingAction !== null}
                    className="w-full text-xs font-semibold border-amber-300 text-amber-800 hover:bg-amber-50 cursor-pointer"
                  >
                    {publishingAction === "SUBMIT_FOR_APPROVAL" ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin mr-1.5" />
                    ) : (
                      <Send className="h-3.5 w-3.5 mr-1.5" />
                    )}
                    Send for Approval
                  </Button>
                </div>

                {isOwnerApprover &&
                  (pubStatus === "PUBLISHED" || isLiveOnWebsite) && (
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => handlePublicationAction("UNPUBLISH")}
                      disabled={publishingAction !== null}
                      className="w-full text-xs font-semibold text-red-700 border-red-200 hover:bg-red-50 cursor-pointer"
                    >
                      {publishingAction === "UNPUBLISH" ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin mr-1.5" />
                      ) : (
                        <EyeOff className="h-3.5 w-3.5 mr-1.5" />
                      )}
                      Hide from Website
                    </Button>
                  )}
              </div>
            </CardContent>
          </Card>

          {/* CARD E: STOCK STATUS */}
          <Card className="border-slate-200 shadow-xs">
            <div className="bg-slate-50 border-b border-slate-200 px-3.5 sm:px-4 py-3 flex items-center justify-between gap-2">
              <h2 className="text-sm font-bold text-slate-900 truncate">
                Stock Status
              </h2>
              <Badge
                variant={cycle.status === "IN_STOCK" ? "success" : "default"}
              >
                {cycle.status === "IN_STOCK" ? "In Stock" : cycle.status}
              </Badge>
            </div>

            <CardContent className="p-3.5 sm:p-4 space-y-3">
              <div className="grid grid-cols-3 gap-2">
                <button
                  type="button"
                  disabled={updatingStatus}
                  onClick={() => handlePhysicalStatusChange("IN_STOCK")}
                  className={`py-2 px-2 rounded-lg border text-xs font-semibold transition-colors cursor-pointer ${
                    cycle.status === "IN_STOCK"
                      ? "bg-emerald-50 border-emerald-500 text-emerald-800 ring-1 ring-emerald-400"
                      : "bg-white border-slate-200 text-slate-700 hover:bg-slate-50"
                  }`}
                >
                  Available
                </button>
                <button
                  type="button"
                  disabled={updatingStatus}
                  onClick={() => handlePhysicalStatusChange("RESERVED")}
                  className={`py-2 px-2 rounded-lg border text-xs font-semibold transition-colors cursor-pointer ${
                    cycle.status === "RESERVED"
                      ? "bg-amber-50 border-amber-500 text-amber-900 ring-1 ring-amber-400"
                      : "bg-white border-slate-200 text-slate-700 hover:bg-slate-50"
                  }`}
                >
                  Reserved
                </button>
                <button
                  type="button"
                  disabled={updatingStatus}
                  onClick={() => setShowSellForm(true)}
                  className={`py-2 px-2 rounded-lg border text-xs font-semibold transition-colors cursor-pointer ${
                    cycle.status === "SOLD"
                      ? "bg-[#185ad8] border-[#185ad8] text-white"
                      : "bg-white border-slate-200 text-slate-700 hover:bg-slate-50"
                  }`}
                >
                  Sold
                </button>
              </div>

              {showSellForm && cycle.status !== "SOLD" && (
                <div className="rounded-xl bg-slate-50 border border-slate-200 p-3 space-y-2.5 mt-2">
                  <p className="text-xs font-bold text-slate-800">
                    Record Showroom Sale
                  </p>
                  <Input
                    placeholder="Buyer Name *"
                    value={soldToName}
                    onChange={(e) => setSoldToName(e.target.value)}
                    className="bg-white text-xs"
                  />
                  <Input
                    placeholder="Buyer Phone (optional)"
                    type="tel"
                    inputMode="tel"
                    autoCorrect="off"
                    autoCapitalize="none"
                    spellCheck={false}
                    value={soldToPhone}
                    onChange={(e) => setSoldToPhone(e.target.value)}
                    className="bg-white text-xs tabular-nums"
                  />
                  <Input
                    placeholder="Zoho Invoice # (optional)"
                    autoCorrect="off"
                    autoCapitalize="none"
                    spellCheck={false}
                    value={soldInvoiceNo}
                    onChange={(e) => setSoldInvoiceNo(e.target.value)}
                    className="bg-white text-xs font-mono tabular-nums"
                  />
                  <div className="flex gap-2">
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => setShowSellForm(false)}
                      className="flex-1 text-xs cursor-pointer"
                    >
                      Cancel
                    </Button>
                    <Button
                      size="sm"
                      onClick={() => handlePhysicalStatusChange("SOLD")}
                      disabled={updatingStatus}
                      className="flex-1 bg-emerald-600 hover:bg-emerald-700 text-white text-xs cursor-pointer"
                    >
                      {updatingStatus ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin mr-1" />
                      ) : (
                        <CheckCircle2 className="h-3.5 w-3.5 mr-1" />
                      )}
                      Confirm Sale
                    </Button>
                  </div>
                </div>
              )}

              {cycle.status === "SOLD" && (
                <div className="rounded-xl bg-emerald-50 border border-emerald-200 p-3 text-xs space-y-1">
                  <p className="font-bold text-emerald-900">
                    Sold to {cycle.soldToName || "Showroom Customer"}
                  </p>
                  {cycle.soldToPhone && (
                    <p className="text-emerald-700">{cycle.soldToPhone}</p>
                  )}
                  {cycle.soldInvoiceNo && (
                    <p className="text-emerald-700">
                      Invoice: {cycle.soldInvoiceNo}
                    </p>
                  )}
                </div>
              )}
            </CardContent>
          </Card>

          {/* CARD F: CUSTOMER & TRADE-IN INFO */}
          <Card className="border-slate-200 shadow-xs">
            <div className="bg-slate-50 border-b border-slate-200 px-3.5 sm:px-4 py-3 flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 min-w-0">
                <Lock className="h-3.5 w-3.5 text-slate-500 shrink-0" />
                <h2 className="text-sm font-bold text-slate-900 truncate">
                  Customer &amp; Trade-In Info
                </h2>
              </div>
              <span className="text-[10px] font-semibold uppercase tracking-wider px-2 py-0.5 rounded bg-slate-200 text-slate-700 shrink-0 whitespace-nowrap">
                Staff Only
              </span>
            </div>

            <CardContent className="p-3.5 sm:p-4 space-y-3 text-xs">
              <div className="flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <p className="text-slate-500">Traded in by</p>
                  <p className="text-sm font-semibold text-slate-900 truncate">
                    {cycle.customerName}
                  </p>
                  {cycle.zohoInvoiceNo && (
                    <p className="text-slate-500">
                      Exchange Invoice: {cycle.zohoInvoiceNo}
                    </p>
                  )}
                </div>
                {cycle.customerPhone && (
                  <a
                    href={`tel:${cycle.customerPhone}`}
                    className="p-2.5 bg-emerald-50 rounded-lg text-emerald-700 hover:bg-emerald-100 transition-colors shrink-0"
                  >
                    <Phone className="h-4 w-4" />
                  </a>
                )}
              </div>

              <div className="flex items-center justify-between pt-2 border-t border-slate-100">
                <span className="text-slate-500 flex items-center gap-1">
                  <MapPin className="h-3.5 w-3.5" /> Bin Location
                </span>
                <span className="font-mono font-semibold text-slate-800">
                  {cycle.bin ? `${cycle.bin.code} (${cycle.bin.name})` : "Unassigned"}
                </span>
              </div>

              <div className="pt-2 border-t border-slate-100">
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Internal Staff Notes
                </label>
                <textarea
                  rows={2}
                  value={notesInput}
                  onChange={(e) => setNotesInput(e.target.value)}
                  placeholder="Private internal notes..."
                  className="w-full rounded-lg border border-slate-200 bg-white p-2 text-xs text-slate-800"
                />
              </div>
            </CardContent>
          </Card>
        </div>
      </div>

      {/* ===================================================================== */}
      {/* STICKY MOBILE BOTTOM ACTION BAR (< 1024px)                            */}
      {/* Gives 1-tap Save Draft & Approve/Publish from any tab on mobile       */}
      {/* ===================================================================== */}
      <div className="lg:hidden fixed bottom-0 inset-x-0 z-40 bg-white/95 backdrop-blur border-t border-slate-200 px-3 pt-2.5 pb-safe">
        <div className="max-w-lg mx-auto grid grid-cols-2 gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => handlePublicationAction("SAVE_DRAFT")}
            disabled={publishingAction !== null}
            className="w-full min-h-[44px] text-xs font-bold rounded-lg"
          >
            {publishingAction === "SAVE_DRAFT" ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin mr-1.5" aria-hidden="true" />
            ) : (
              <Save className="h-3.5 w-3.5 mr-1.5" aria-hidden="true" />
            )}
            Save Draft
          </Button>

          {isOwnerApprover ? (
            <Button
              type="button"
              size="sm"
              onClick={() => handlePublicationAction("PUBLISH")}
              disabled={publishingAction !== null}
              className="w-full min-h-[44px] bg-green-700 hover:bg-green-800 text-white text-xs font-bold rounded-lg"
            >
              {publishingAction === "PUBLISH" ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin mr-1.5" aria-hidden="true" />
              ) : (
                <CheckCircle2 className="h-3.5 w-3.5 mr-1.5" aria-hidden="true" />
              )}
              {isLiveOnWebsite ? "Update Website" : "Approve & Publish"}
            </Button>
          ) : (
            <Button
              type="button"
              size="sm"
              onClick={() => handlePublicationAction("SUBMIT_FOR_APPROVAL")}
              disabled={publishingAction !== null}
              className="w-full min-h-[44px] bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold rounded-lg"
            >
              Send for Approval
            </Button>
          )}
        </div>
      </div>

      {/* Lightbox Modal */}
      {lightboxIndex !== null && images.length > 0 && (
        <div
          className="fixed inset-0 z-[60] bg-black/90 flex items-center justify-center"
          onClick={() => setLightboxIndex(null)}
        >
          <button
            className="absolute top-4 right-4 text-white/80 hover:text-white z-10 cursor-pointer"
            onClick={() => setLightboxIndex(null)}
          >
            <X className="h-7 w-7" />
          </button>

          {images.length > 1 && (
            <button
              className="absolute left-3 top-1/2 -translate-y-1/2 bg-white/10 hover:bg-white/20 text-white rounded-full p-2 z-10 cursor-pointer"
              onClick={(e) => {
                e.stopPropagation();
                setLightboxIndex(
                  (lightboxIndex - 1 + images.length) % images.length
                );
              }}
            >
              <ChevronLeft className="h-6 w-6" />
            </button>
          )}

          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={images[lightboxIndex]}
            alt={`${cycle.name} - photo ${lightboxIndex + 1}`}
            className="max-h-[85vh] max-w-[92vw] object-contain"
            onClick={(e) => e.stopPropagation()}
          />

          {images.length > 1 && (
            <button
              className="absolute right-3 top-1/2 -translate-y-1/2 bg-white/10 hover:bg-white/20 text-white rounded-full p-2 z-10 cursor-pointer"
              onClick={(e) => {
                e.stopPropagation();
                setLightboxIndex((lightboxIndex + 1) % images.length);
              }}
            >
              <ChevronRight className="h-6 w-6" />
            </button>
          )}

          {images.length > 1 && (
            <span className="absolute bottom-6 text-white/70 text-sm font-medium">
              {lightboxIndex + 1} / {images.length}
            </span>
          )}
        </div>
      )}
    </div>
  );
}
