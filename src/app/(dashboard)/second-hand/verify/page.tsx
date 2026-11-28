"use client";

import { useState, useEffect, useCallback } from "react";
import { usePermissions } from "@/lib/use-permissions";
import Link from "next/link";
import {
  CheckCircle2,
  Loader2,
  Globe,
  ShieldCheck,
  AlertTriangle,
  ExternalLink,
  SlidersHorizontal,
} from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { WorkbenchHeader, KpiTile } from "@/components/ui/workbench";

interface GaragePubSummary {
  publicationStatus:
    | "DRAFT"
    | "PENDING_APPROVAL"
    | "PUBLISHED"
    | "UNPUBLISHED"
    | "ARCHIVED";
  isPubliclyVisible: boolean;
  eligibilityReasons: string[];
  availabilityStatus: "AVAILABLE" | "RESERVED" | "SOLD";
  category: string | null;
  brand: string | null;
  model: string | null;
  approvedDiscountPrice: number | null;
  isFlashSale: boolean;
}

interface Cycle {
  id: string;
  sku: string;
  name: string;
  size?: string | null;
  condition: string;
  status: string;
  costPrice?: number;
  sellingPrice?: number | null;
  photoUrl: string;
  customerName: string;
  isVerified: boolean;
  createdAt: string;
  createdBy?: { name: string };
  garagePublication?: GaragePubSummary;
}

function formatINR(n: number) {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(n);
}

export default function SecondHandVerifyPage() {
  const { canApprove, canView, loading: permsLoading } = usePermissions();
  const canVerify = canApprove("second_hand");
  const showMoney = canView("cost_price");

  const [allCycles, setAllCycles] = useState<Cycle[]>([]);
  const [loading, setLoading] = useState(true);
  const [actingId, setActingId] = useState<string | null>(null);
  const [banner, setBanner] = useState("");
  const [error, setError] = useState("");

  const fetchQueues = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/second-hand?limit=100").then((r) =>
        r.json()
      );
      if (res.success) setAllCycles(res.data);
    } catch {
      /* ignore */
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    fetchQueues();
  }, [fetchQueues]);

  const handlePhysicalVerify = async (cycle: Cycle) => {
    setActingId(cycle.id);
    setError("");
    setBanner("");
    try {
      const res = await fetch(`/api/second-hand/${cycle.id}/verify`, {
        method: "PUT",
      }).then((r) => r.json());
      if (res.success) {
        setBanner(`Physically verified unit ${cycle.sku} (${cycle.name}).`);
        await fetchQueues();
      } else {
        setError(res.error || "Physical verification failed");
      }
    } catch {
      setError("Network error while verifying unit");
    }
    setActingId(null);
  };

  const handleApproveAndPublish = async (cycle: Cycle) => {
    setActingId(cycle.id);
    setError("");
    setBanner("");
    try {
      if (!cycle.isVerified) {
        await fetch(`/api/second-hand/${cycle.id}/verify`, { method: "PUT" });
      }
      const res = await fetch(`/api/second-hand/${cycle.id}/publish`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "PUBLISH" }),
      }).then((r) => r.json());

      if (res.success) {
        setBanner(
          `Owner Approval Complete: ${cycle.sku} (${cycle.name}) is now PUBLISHED LIVE on BCH Digital Garage!`
        );
        await fetchQueues();
      } else {
        setError(res.error || "Failed to publish bicycle");
      }
    } catch {
      setError("Network error while approving listing");
    }
    setActingId(null);
  };

  if (permsLoading) return null;

  if (!canVerify) {
    return <div className="p-6 text-center text-gray-500">Access denied</div>;
  }

  // Queue 1: Bicycles awaiting Owner Website Approval (PENDING_APPROVAL, DRAFT in stock, or Invalidated Snapshot)
  const pendingPublishQueue = allCycles.filter((c) => {
    if (c.status === "SOLD") return false;
    const pub = c.garagePublication;
    if (!pub) return true;
    if (!pub.isPubliclyVisible) return true;
    return false;
  });

  // Queue 2: Bicycles awaiting physical intake verification (isVerified = false)
  const pendingIntakeQueue = allCycles.filter((c) => !c.isVerified);

  return (
    <div className="space-y-5 pb-20">
      <WorkbenchHeader
        backHref="/second-hand"
        backLabel="Second-Hand"
        eyebrow="Owner Governance"
        title="Owner Verification & Digital Garage Queue"
        subtitle="Approve resale pricing for website publication and verify physical showroom intake"
        actions={
          <a
            href={`${
              typeof window !== "undefined" && window.location.hostname === "localhost"
                ? "http://localhost:5175"
                : "https://bharathcyclehub.store"
            }/garage/browse?sir=1`}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-[44px] sm:min-h-[36px] items-center gap-1.5 px-3.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-900 transition-colors focus-ring"
          >
            <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Live Digital Garage</span>
          </a>
        }
      />

      <div className="grid grid-cols-2 gap-2.5">
        <KpiTile
          label="Awaiting Website Approval"
          value={pendingPublishQueue.length}
          tone={pendingPublishQueue.length > 0 ? "warning" : "success"}
          hint="Owner sign-off required"
        />
        <KpiTile
          label="Awaiting Physical Verify"
          value={pendingIntakeQueue.length}
          tone={pendingIntakeQueue.length > 0 ? "info" : "success"}
          hint="Showroom floor intake"
        />
      </div>

      {banner && (
        <div className="bg-green-50 border border-green-200 border-l-4 border-l-green-600 rounded-lg p-3.5 flex items-center justify-between gap-3 text-xs sm:text-sm text-green-900 font-medium">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 text-green-700 shrink-0" aria-hidden="true" />
            <span>{banner}</span>
          </div>
          <button
            type="button"
            onClick={() => setBanner("")}
            className="min-h-[36px] px-2 text-xs font-semibold underline focus-ring"
          >
            Dismiss
          </button>
        </div>
      )}

      {error && (
        <div className="bg-red-50 border border-red-200 border-l-4 border-l-red-600 rounded-lg p-3.5 flex items-center justify-between gap-3 text-xs sm:text-sm text-red-800 font-medium">
          <div className="flex items-center gap-2">
            <AlertTriangle className="h-4 w-4 text-red-600 shrink-0" aria-hidden="true" />
            <span>{error}</span>
          </div>
          <button
            type="button"
            onClick={() => setError("")}
            className="min-h-[36px] px-2 text-xs font-semibold underline focus-ring"
          >
            Dismiss
          </button>
        </div>
      )}

      {loading ? (
        <div className="flex justify-center py-12">
          <Loader2 className="h-6 w-6 animate-spin text-slate-400" aria-hidden="true" />
        </div>
      ) : (
        <>
          {/* SECTION 1: DIGITAL GARAGE WEBSITE APPROVAL QUEUE */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-xs sm:text-sm font-bold uppercase tracking-[0.04em] text-slate-700 flex items-center gap-2 tabular-nums">
                <Globe className="h-4 w-4 text-amber-600 shrink-0" aria-hidden="true" />
                <span>
                  1. Awaiting Owner Approval for Digital Garage Website ({pendingPublishQueue.length})
                </span>
              </h2>
            </div>

            {pendingPublishQueue.length === 0 ? (
              <Card>
                <CardContent className="p-8 text-center">
                  <CheckCircle2 className="h-9 w-9 text-green-600 mx-auto mb-2" aria-hidden="true" />
                  <p className="text-sm font-semibold text-slate-700">
                    All in-stock bicycles are approved and published live on Digital Garage!
                  </p>
                </CardContent>
              </Card>
            ) : (
              <div className="space-y-3">
                {pendingPublishQueue.map((c) => {
                  const pub = c.garagePublication;
                  const reasons = pub?.eligibilityReasons || [];
                  const canPublishDirectly =
                    c.sellingPrice != null &&
                    c.sellingPrice > 0 &&
                    c.condition !== "SCRAP";

                  return (
                    <Card key={c.id} className="border-l-4 border-l-amber-500">
                      <CardContent className="p-4">
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                          <div className="flex gap-3.5 min-w-0">
                            <div className="w-24 h-20 rounded-lg overflow-hidden bg-slate-100 border border-slate-200 shrink-0 relative">
                              {/* eslint-disable-next-line @next/next/no-img-element */}
                              <img
                                src={c.photoUrl}
                                alt={c.name}
                                className="w-full h-full object-cover"
                              />
                              <span className="absolute bottom-1 left-1 bg-slate-900/90 text-white font-mono text-[10px] font-bold px-1.5 py-0.5 rounded tabular-nums">
                                {c.sku}
                              </span>
                            </div>

                            <div className="min-w-0 space-y-1">
                              <div className="flex items-center gap-2 flex-wrap">
                                <span className="text-sm sm:text-base font-bold text-slate-900 break-words">
                                  {c.name}
                                </span>
                                <Badge variant="warning">
                                  {pub?.publicationStatus || "PENDING_APPROVAL"}
                                </Badge>
                                {c.isVerified ? (
                                  <Badge variant="info">Physically Verified</Badge>
                                ) : (
                                  <Badge variant="warning">Needs Physical Verify</Badge>
                                )}
                              </div>

                              <p className="text-xs text-slate-500">
                                Condition: <strong className="text-slate-700">{c.condition}</strong>
                                {c.size ? ` · Size: ${c.size}"` : ""}
                                {" · "}Traded in by: {c.customerName}
                              </p>

                              <div className="flex items-center gap-3 flex-wrap text-xs pt-0.5">
                                <span className="text-slate-700">
                                  Selling Price:{" "}
                                  <strong className="text-slate-900 tabular-nums">
                                    {c.sellingPrice ? formatINR(c.sellingPrice) : "Not Set"}
                                  </strong>
                                </span>
                                {showMoney && c.costPrice != null && (
                                  <span className="text-slate-500 tabular-nums">
                                    Exchange Cost: {formatINR(c.costPrice)}
                                  </span>
                                )}
                                {showMoney &&
                                  c.sellingPrice != null &&
                                  c.costPrice != null && (
                                    <span className="text-green-700 font-bold tabular-nums">
                                      Margin: +{formatINR(c.sellingPrice - c.costPrice)}
                                    </span>
                                  )}
                              </div>

                              {reasons.length > 0 && (
                                <p className="text-[11px] text-amber-800">
                                  Gate status: {reasons.join(", ")}
                                </p>
                              )}
                            </div>
                          </div>

                          <div className="flex flex-wrap sm:flex-col items-stretch sm:items-end gap-2 shrink-0">
                            <Button
                              type="button"
                              size="sm"
                              onClick={() => handleApproveAndPublish(c)}
                              disabled={!canPublishDirectly || actingId === c.id}
                              className="min-h-[44px] sm:min-h-[36px] bg-green-700 hover:bg-green-800 text-white font-semibold"
                            >
                              {actingId === c.id ? (
                                <Loader2 className="h-4 w-4 animate-spin mr-1.5" aria-hidden="true" />
                              ) : (
                                <CheckCircle2 className="h-4 w-4 mr-1.5" aria-hidden="true" />
                              )}
                              Owner Approve &amp; Publish
                            </Button>

                            <Link href={`/second-hand/${c.id}`}>
                              <Button
                                type="button"
                                size="sm"
                                variant="outline"
                                className="w-full min-h-[44px] sm:min-h-[36px] text-xs"
                              >
                                <SlidersHorizontal className="h-3.5 w-3.5 mr-1.5" aria-hidden="true" />
                                Open Workstation
                              </Button>
                            </Link>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  );
                })}
              </div>
            )}
          </div>

          {/* SECTION 2: PHYSICAL INTAKE VERIFICATION QUEUE */}
          <div className="space-y-3 pt-2">
            <h2 className="text-xs sm:text-sm font-bold uppercase tracking-[0.04em] text-slate-700 flex items-center gap-2 tabular-nums">
              <ShieldCheck className="h-4 w-4 text-blue-600 shrink-0" aria-hidden="true" />
              <span>2. Physical Showroom Intake Verification ({pendingIntakeQueue.length})</span>
            </h2>

            {pendingIntakeQueue.length === 0 ? (
              <Card className="bg-slate-50/60">
                <CardContent className="p-5 flex items-center justify-center gap-2 text-xs sm:text-sm text-slate-600">
                  <CheckCircle2 className="h-5 w-5 text-green-600 shrink-0" aria-hidden="true" />
                  <span>All trade-in bicycles have been physically verified at the showroom!</span>
                </CardContent>
              </Card>
            ) : (
              <div className="space-y-3">
                {pendingIntakeQueue.map((c) => (
                  <Card key={c.id} className="border-l-4 border-l-blue-600">
                    <CardContent className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div className="flex gap-3 items-center min-w-0">
                        <div className="w-16 h-16 rounded-lg overflow-hidden bg-slate-100 border border-slate-200 shrink-0">
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={c.photoUrl}
                            alt={c.name}
                            className="w-full h-full object-cover"
                          />
                        </div>
                        <div className="min-w-0">
                          <p className="text-sm font-bold text-slate-900 break-words tabular-nums">
                            {c.sku} — {c.name}
                          </p>
                          <p className="text-xs text-slate-500">
                            Traded in by: {c.customerName} · Condition: {c.condition}
                          </p>
                        </div>
                      </div>
                      <Button
                        type="button"
                        size="sm"
                        onClick={() => handlePhysicalVerify(c)}
                        disabled={actingId === c.id}
                        className="min-h-[44px] sm:min-h-[36px] shrink-0"
                      >
                        {actingId === c.id ? (
                          <Loader2 className="h-4 w-4 animate-spin mr-1.5" aria-hidden="true" />
                        ) : (
                          <ShieldCheck className="h-4 w-4 mr-1.5" aria-hidden="true" />
                        )}
                        Verify Intake
                      </Button>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
}
