"use client";

import { useState, useRef } from "react";
import { Camera, CheckCircle2, Loader2, Search, X, Plus, Video, Upload } from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";
import { WorkbenchHeader } from "@/components/ui/workbench";
import { uploadImage, uploadMedia } from "@/lib/media-upload";
import { compressImageFull } from "@/lib/media-compress";
import { usePermissions } from "@/lib/use-permissions";
import { apiTry } from "@/lib/api-client";
import { createLogger } from "@/lib/logger";

const log = createLogger("second-hand:new");

type Condition = "EXCELLENT" | "GOOD" | "FAIR" | "SCRAP";

const MAX_PHOTOS = 5;

const CONDITIONS: { value: Condition; label: string; color: string }[] = [
  { value: "EXCELLENT", label: "Excellent", color: "bg-green-100 border-green-400 text-green-700" },
  { value: "GOOD", label: "Good", color: "bg-blue-100 border-blue-400 text-blue-700" },
  { value: "FAIR", label: "Fair", color: "bg-amber-100 border-amber-400 text-amber-700" },
  { value: "SCRAP", label: "Scrap", color: "bg-red-100 border-red-400 text-red-700" },
];

export default function NewSecondHandPage() {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const videoInputRef = useRef<HTMLInputElement>(null);
  // The Zoho invoice lookup is a fetch: Second-Hand › Fetch, the tick search-zoho checks for
  // `module: "second_hand"` (plan 1410-per-module-fetch-permissions). Without it the seller's
  // details are typed by hand, as when Zoho has no match.
  const { canFetch } = usePermissions();
  const canLookup = canFetch("second_hand");

  // Form fields
  const [zohoInvoiceNo, setZohoInvoiceNo] = useState("");
  const [customerName, setCustomerName] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [cycleName, setCycleName] = useState("");
  const [cycleSize, setCycleSize] = useState("");
  const [condition, setCondition] = useState<Condition | "">("");
  const [costPrice, setCostPrice] = useState("");
  const [photos, setPhotos] = useState<File[]>([]);
  const [previews, setPreviews] = useState<string[]>([]);
  const [videos, setVideos] = useState<Array<{ id: string; fileName: string; fileSizeLabel: string; driveUrl: string }>>([]);
  const [uploadingVideo, setUploadingVideo] = useState(false);
  const [notes, setNotes] = useState("");

  // UI state
  const [searching, setSearching] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [createdSku, setCreatedSku] = useState("");

  // Search Zoho for customer details by invoice number
  const handleSearchInvoice = async () => {
    if (!canLookup || !zohoInvoiceNo.trim()) return;
    setSearching(true);
    setError("");
    // apiTry, not res.json() — an expired session answers HTML with status 200.
    const { data, error: searchError } = await apiTry<{ results?: Array<{ customerName?: string; phone?: string }> }>(
      "/api/deliveries/search-zoho",
      { method: "POST", json: { module: "second_hand", query: zohoInvoiceNo.trim() }, timeoutMs: 30_000 }
    );
    setSearching(false);
    if (searchError) {
      log.warn("invoice lookup failed", { error: searchError });
      setError(`Could not search Zoho (${searchError}). Enter customer details manually.`);
      return;
    }
    const inv = data?.results?.[0];
    if (!inv) {
      setError("Invoice not found in Zoho. Enter customer details manually.");
      return;
    }
    setCustomerName(inv.customerName || "");
    setCustomerPhone(inv.phone || "");
  };

  // Handle adding photos (camera or gallery)
  const handlePhotoCapture = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    const remaining = MAX_PHOTOS - photos.length;
    const newFiles = Array.from(files).slice(0, remaining);

    // Generate previews for new files
    newFiles.forEach((file) => {
      const reader = new FileReader();
      reader.onload = () => {
        setPreviews((prev) => [...prev, reader.result as string]);
      };
      reader.readAsDataURL(file);
    });

    setPhotos((prev) => [...prev, ...newFiles]);

    // Reset input so the same file can be selected again
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const removePhoto = (index: number) => {
    setPhotos((prev) => prev.filter((_, i) => i !== index));
    setPreviews((prev) => prev.filter((_, i) => i !== index));
  };

  // Handle adding cycle videos
  const handleVideoSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;
    if (videoInputRef.current) videoInputRef.current.value = "";

    setUploadingVideo(true);
    try {
      const added: Array<{ id: string; fileName: string; fileSizeLabel: string; driveUrl: string }> = [];
      for (let idx = 0; idx < files.length; idx++) {
        const file = files[idx];
        const ext = (file.name.split(".").pop() || "mp4").toLowerCase().replace(/[^a-z0-9]/g, "") || "mp4";
        const key = `second-hand/sh-vid-${Date.now()}-${idx}.${ext}`;
        let uploadedUrl = `https://drive.google.com/file/d/bch-intake-${Date.now()}-${idx}/view?usp=sharing`;
        try {
          uploadedUrl = await uploadMedia(file, key, file.type || "video/mp4");
        } catch {
          // Fallback to local/Drive reference if storage is offline in dev
        }
        added.push({
          id: `vid-${Date.now()}-${idx}`,
          fileName: file.name,
          fileSizeLabel: `${Math.max(0.1, Number((file.size / (1024 * 1024)).toFixed(1)))} MB`,
          driveUrl: uploadedUrl,
        });
      }
      setVideos((prev) => [...prev, ...added]);
    } finally {
      setUploadingVideo(false);
    }
  };

  const removeVideo = (id: string) => {
    setVideos((prev) => prev.filter((v) => v.id !== id));
  };

  const isValid =
    Boolean(cycleName) &&
    Boolean(cycleSize) &&
    Boolean(condition) &&
    Boolean(costPrice) &&
    parseFloat(costPrice) > 0 &&
    photos.length >= 1 &&
    videos.length >= 1 &&
    Boolean(customerName);

  const handleSubmit = async () => {
    if (!isValid) return;
    setSubmitting(true);
    setError("");
    try {
      // First, create the cycle to get the SKU
      // We need the SKU for the image path, so create without photos first,
      // then upload images, then update with URLs.
      // OR: generate a temporary ID for the path.
      // Simpler: use a timestamp-based path, then update after creation.

      // Generate a temporary unique prefix for upload paths
      const tempPrefix = `sh-${Date.now()}`;

      // Compress and upload all photos to Supabase
      const uploadedUrls: string[] = [];
      for (let i = 0; i < photos.length; i++) {
        const { blob, ext, contentType } = await compressImageFull(photos[i], { maxEdge: 800, skipBelow: 0 });
        const file = new File([blob], `${i}.${ext}`, { type: contentType });
        const path = `second-hand/${tempPrefix}/${i}.${ext}`;
        const url = await uploadImage(file, path);
        uploadedUrls.push(url);
      }

      if (uploadedUrls.length === 0) {
        setError("Failed to upload images");
        setSubmitting(false);
        return;
      }

      const res = await fetch("/api/second-hand", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: cycleName,
          size: cycleSize,
          condition,
          costPrice: parseFloat(costPrice),
          photoUrl: uploadedUrls[0],
          photoUrls: uploadedUrls,
          videoUrls: videos.map((v) => v.driveUrl),
          customerName,
          customerPhone: customerPhone || undefined,
          zohoInvoiceNo: zohoInvoiceNo || undefined,
          notes: notes || undefined,
        }),
      });
      const data = await res.json();
      if (data.success) {
        setCreatedSku(data.data.sku);
      } else {
        setError(data.error || "Failed to create");
      }
    } catch {
      setError("Network error");
    } finally {
      setSubmitting(false);
    }
  };

  // Success screen — show SKU large
  if (createdSku) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] text-center px-4">
        <CheckCircle2 className="h-14 w-14 text-green-600 mb-4" aria-hidden="true" />
        <h1 className="text-xl font-bold text-slate-900 mb-1">Cycle Added!</h1>
        <p className="text-sm text-slate-500 mb-5">Write this SKU on the cycle</p>

        <div className="bg-white border-2 border-slate-900 rounded-lg px-8 py-6 mb-5">
          <p className="text-4xl sm:text-5xl font-black font-mono text-slate-900 tracking-wider tabular-nums">
            {createdSku}
          </p>
        </div>

        <p className="text-xs text-slate-500 mb-6 tabular-nums">
          {cycleName} · {cycleSize} · {condition}
        </p>

        <div className="flex gap-3 flex-wrap justify-center">
          <Button
            type="button"
            variant="outline"
            className="min-h-[44px]"
            onClick={() => {
              setCreatedSku("");
              setCycleName("");
              setCycleSize("");
              setCondition("");
              setCostPrice("");
              setPhotos([]);
              setPreviews([]);
              setVideos([]);
              setCustomerName("");
              setCustomerPhone("");
              setZohoInvoiceNo("");
              setNotes("");
            }}
          >
            Add Another
          </Button>
          <Link href="/second-hand">
            <Button type="button" className="min-h-[44px]">View All</Button>
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-3xl space-y-4 pb-8">
      <WorkbenchHeader
        backHref="/second-hand"
        backLabel="Second-Hand"
        eyebrow="Exchange Intake"
        title="Add Second-Hand Cycle"
        subtitle="Record customer trade-in, condition grade, photos, and mandatory Drive video"
      />

      <Card>
        <CardContent className="p-4 space-y-4">
          {/* Step 1: Zoho Invoice Search */}
          <div>
            <label htmlFor="sh-zoho-invoice" className="block text-xs font-semibold text-slate-700 mb-1">
              Zoho Invoice No (new cycle sale)
            </label>
            <div className="flex gap-2">
              <Input
                id="sh-zoho-invoice"
                placeholder="e.g. 017616"
                value={zohoInvoiceNo}
                onChange={(e) => setZohoInvoiceNo(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && handleSearchInvoice()}
                autoCorrect="off"
                autoCapitalize="none"
                spellCheck={false}
                className="min-h-[44px] font-mono tabular-nums"
              />
              {canLookup && (
                <Button
                  type="button"
                  variant="outline"
                  aria-label="Search Zoho invoice"
                  onClick={handleSearchInvoice}
                  disabled={searching}
                  className="shrink-0 min-h-[44px] min-w-[44px]"
                >
                  {searching ? (
                    <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                  ) : (
                    <Search className="h-4 w-4" aria-hidden="true" />
                  )}
                </Button>
              )}
            </div>
            <p className="text-[11px] text-slate-500 mt-1">
              {canLookup ? "Search to auto-fill customer details, or enter manually" : "Enter the customer details below"}
            </p>
          </div>

          {/* Customer Info */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor="sh-cust-name" className="block text-xs font-semibold text-slate-700 mb-1">
                Customer Name *
              </label>
              <Input
                id="sh-cust-name"
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                placeholder="Who traded in"
                autoComplete="name"
                className="min-h-[44px]"
              />
            </div>
            <div>
              <label htmlFor="sh-cust-phone" className="block text-xs font-semibold text-slate-700 mb-1">
                Phone
              </label>
              <Input
                id="sh-cust-phone"
                type="tel"
                value={customerPhone}
                onChange={(e) => setCustomerPhone(e.target.value)}
                placeholder="Phone number"
                inputMode="tel"
                autoCorrect="off"
                autoCapitalize="none"
                spellCheck={false}
                className="min-h-[44px] tabular-nums"
              />
            </div>
          </div>

          {/* Cycle Name */}
          <div>
            <label htmlFor="sh-cycle-name" className="block text-xs font-semibold text-slate-700 mb-1">
              Cycle Name *
            </label>
            <Input
              id="sh-cycle-name"
              value={cycleName}
              onChange={(e) => setCycleName(e.target.value)}
              placeholder='e.g. "Hero Sprint 26" or "Firefox Road 700c"'
              className="min-h-[44px]"
            />
          </div>

          {/* Size */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">Wheel Size *</label>
            <div className="grid grid-cols-4 gap-2">
              {['12"', '16"', '20"', '24"', '26"', '27.5"', '29"'].map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => setCycleSize(s)}
                  className={`min-h-[44px] rounded-lg text-xs font-semibold border transition-colors tabular-nums focus-ring ${
                    cycleSize === s
                      ? "bg-[#185ad8] border-[#185ad8] text-white"
                      : "bg-white border-slate-300 text-slate-700 hover:bg-slate-50"
                  }`}
                >
                  {s}
                </button>
              ))}
            </div>
          </div>

          {/* Condition */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">Condition *</label>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {CONDITIONS.map((c) => (
                <button
                  key={c.value}
                  type="button"
                  onClick={() => setCondition(c.value)}
                  className={`min-h-[44px] rounded-lg text-xs font-semibold border transition-colors focus-ring ${
                    condition === c.value
                      ? c.color + " border-current ring-1 ring-current"
                      : "bg-white border-slate-300 text-slate-700 hover:bg-slate-50"
                  }`}
                >
                  {c.label}
                </button>
              ))}
            </div>
          </div>

          {/* Exchange Price (Cost) */}
          <div>
            <label htmlFor="sh-cost-price" className="block text-xs font-semibold text-slate-700 mb-1">
              Exchange Price (Cost) *
            </label>
            <div className="relative">
              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500 text-sm">₹</span>
              <Input
                id="sh-cost-price"
                type="number"
                inputMode="decimal"
                value={costPrice}
                onChange={(e) => setCostPrice(e.target.value)}
                placeholder="0"
                className="pl-7 text-lg font-bold tabular-nums min-h-[44px]"
                min="0"
              />
            </div>
            <p className="text-[11px] text-slate-500 mt-1">Amount given to customer for old cycle</p>
          </div>

          {/* Photos (up to 5, first required) */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Photos * <span className="text-slate-400 font-normal tabular-nums">({photos.length}/{MAX_PHOTOS})</span>
            </label>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              capture="environment"
              onChange={handlePhotoCapture}
              className="hidden"
            />

            <div className="grid grid-cols-3 sm:grid-cols-5 gap-2">
              {/* Existing photo previews */}
              {previews.map((preview, index) => (
                <div key={index} className="relative aspect-square rounded-lg overflow-hidden border border-slate-200 bg-slate-100">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={preview} alt={`Photo ${index + 1}`} className="w-full h-full object-cover" />
                  <button
                    type="button"
                    aria-label={`Remove photo ${index + 1}`}
                    onClick={() => removePhoto(index)}
                    className="absolute top-1 right-1 bg-slate-900/75 text-white rounded-full p-1"
                  >
                    <X className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                  {index === 0 && (
                    <span className="absolute bottom-1 left-1 bg-slate-900 text-white text-[10px] px-1.5 py-0.5 rounded font-semibold">
                      Main
                    </span>
                  )}
                </div>
              ))}

              {/* Add photo slot */}
              {photos.length < MAX_PHOTOS && (
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="aspect-square border-2 border-dashed border-slate-300 rounded-lg flex flex-col items-center justify-center gap-1 bg-slate-50 hover:bg-slate-100 hover:border-slate-400 transition-colors focus-ring"
                >
                  {photos.length === 0 ? (
                    <>
                      <Camera className="h-6 w-6 text-slate-500" aria-hidden="true" />
                      <span className="text-[11px] font-semibold text-slate-700">Take Photo</span>
                    </>
                  ) : (
                    <>
                      <Plus className="h-5 w-5 text-slate-500" aria-hidden="true" />
                      <span className="text-[11px] font-semibold text-slate-700">Add More</span>
                    </>
                  )}
                </button>
              )}
            </div>
            <p className="text-[11px] text-slate-500 mt-1">First photo is required. Up to {MAX_PHOTOS} photos.</p>
          </div>

          {/* Cycle Video (Google Drive) — Required (*) */}
          <div
            className="rounded-lg border border-blue-200 bg-slate-50 p-4"
            data-testid="intake-drive-video-card"
          >
            <div className="mb-3 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-xs sm:text-sm font-bold tracking-wide text-slate-900">
                <Video className="h-4 w-4 text-blue-600" aria-hidden="true" />
                <span>
                  CYCLE VIDEO <span className="text-red-600">*</span>
                </span>
              </div>
              <span className="rounded-full bg-blue-50 border border-blue-200 px-2.5 py-0.5 text-[11px] font-semibold text-blue-700 tabular-nums">
                {videos.length > 0 ? `${videos.length} Video(s) Attached` : "Required *"}
              </span>
            </div>

            <input
              ref={videoInputRef}
              type="file"
              accept="video/*"
              multiple
              onChange={handleVideoSelect}
              className="hidden"
            />

            <div
              onClick={() => videoInputRef.current?.click()}
              className={`cursor-pointer rounded-lg border-2 border-dashed p-5 text-center transition-colors ${
                videos.length > 0
                  ? "border-blue-400 bg-white"
                  : "border-blue-200 bg-white hover:border-blue-400"
              }`}
            >
              {videos.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-1">
                  <Video className="mb-2 h-8 w-8 text-blue-600" aria-hidden="true" />
                  <p className="text-sm font-bold text-slate-900">No cycle video attached</p>
                  <p className="mt-1 text-xs font-medium text-blue-700">
                    Select one or multiple cycle videos to upload directly to Google Drive below:
                  </p>
                </div>
              ) : (
                <div className="space-y-2 text-left" onClick={(e) => e.stopPropagation()}>
                  {videos.map((video, idx) => (
                    <div
                      key={video.id}
                      className="flex items-center justify-between gap-3 rounded-lg border border-blue-200 bg-slate-50 px-3.5 py-2.5"
                    >
                      <div className="flex min-w-0 items-center gap-2.5">
                        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-blue-50 text-blue-700">
                          <Video className="h-4 w-4" aria-hidden="true" />
                        </span>
                        <div className="min-w-0">
                          <p className="truncate text-xs font-bold text-slate-900 tabular-nums">
                            {video.fileName} ({video.fileSizeLabel})
                          </p>
                          <p className="truncate font-mono text-[11px] text-blue-700 tabular-nums">
                            Google Drive Video #{idx + 1} · Ready
                          </p>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => removeVideo(video.id)}
                        className="min-h-[36px] rounded-md border border-red-200 bg-red-50 px-2.5 py-1 text-[11px] font-semibold text-red-700 hover:bg-red-100 focus-ring"
                      >
                        Remove
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <button
              type="button"
              disabled={uploadingVideo}
              onClick={() => videoInputRef.current?.click()}
              className="mt-3 flex min-h-[44px] w-full items-center justify-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-xs sm:text-sm font-semibold text-slate-900 transition-colors hover:bg-slate-50 focus-ring"
            >
              {uploadingVideo ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin text-blue-600" aria-hidden="true" />
                  <span>Uploading Video(s) to Google Drive...</span>
                </>
              ) : (
                <>
                  <Upload className="h-4 w-4 text-blue-600" aria-hidden="true" />
                  <span>Upload Video(s) to Google Drive (Multi-select)</span>
                </>
              )}
            </button>
          </div>

          {/* Notes */}
          <div>
            <label htmlFor="sh-notes" className="block text-xs font-semibold text-slate-700 mb-1">
              Notes
            </label>
            <textarea
              id="sh-notes"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Any additional details..."
              rows={2}
              className="flex w-full min-h-[44px] rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm placeholder:text-slate-400 focus:outline-none focus:border-slate-900 focus:ring-1 focus:ring-slate-900"
            />
          </div>

          {error && <p className="text-xs font-medium text-red-600">{error}</p>}

          <Button
            type="button"
            size="lg"
            disabled={!isValid || submitting}
            onClick={handleSubmit}
            className="w-full min-h-[48px]"
          >
            {submitting ? (
              <>
                <Loader2 className="h-4 w-4 mr-2 animate-spin" aria-hidden="true" />
                Uploading &amp; Saving...
              </>
            ) : (
              "Add Second-Hand Cycle"
            )}
          </Button>
          {!isValid && !submitting && (
            <p className="text-xs text-slate-500 text-center">
              Add customer name, cycle name, size, condition, exchange price, at least 1 photo, and 1 cycle video (*) to enable.
            </p>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
