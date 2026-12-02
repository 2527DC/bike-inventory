"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  LifeBuoy, Camera, Mic, Square, ShieldAlert, CheckCircle2, X, Loader2, Upload,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { usePermissions } from "@/lib/use-permissions";
import { apiFetch, apiTry } from "@/lib/api-client";
import { formatDateTime } from "@/lib/utils";
import { createLogger } from "@/lib/logger";

const log = createLogger("supervisor-help");

export interface SupervisorHelpRecord {
  id: string;
  moduleKey: string;
  recordId: string;
  recordRef: string | null;
  reason: string;
  screenshotUrl: string | null;
  audioUrl: string | null;
  status: string;
  resolutionNote: string | null;
  resolvedAt: string | null;
  createdAt: string;
  requester: { id: string; name: string };
  resolvedBy: { id: string; name: string } | null;
}

interface SupervisorHelpButtonProps {
  moduleKey: "transfers" | "stock_audit" | "inbound" | "purchase_orders" | "deliveries";
  recordId: string;
  recordRef?: string;
  storeId?: string | null;
  warehouseId?: string | null;
  onResolved?: () => void;
}

async function uploadMediaBlob(file: Blob, ext: string): Promise<string> {
  const key = `supervisor-help/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
  const form = new FormData();
  form.append("key", key);
  form.append("file", file, `capture.${ext}`);
  const data = await apiFetch<{ url: string }>("/api/upload", { method: "POST", body: form });
  return data.url;
}

export function SupervisorHelpButton({
  moduleKey,
  recordId,
  recordRef,
  storeId,
  warehouseId,
  onResolved,
}: SupervisorHelpButtonProps) {
  const { canApprove } = usePermissions();
  const mayResolve = canApprove(moduleKey);

  const [open, setOpen] = useState(false);
  const [items, setItems] = useState<SupervisorHelpRecord[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [reason, setReason] = useState("");
  const [screenshotUrl, setScreenshotUrl] = useState<string | null>(null);
  const [audioUrl, setAudioUrl] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const [recording, setRecording] = useState(false);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);

  const [resolvingId, setResolvingId] = useState<string | null>(null);
  const [resolutionNote, setResolutionNote] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    const { data, error: err } = await apiTry<SupervisorHelpRecord[]>(
      `/api/supervisor-help?moduleKey=${encodeURIComponent(moduleKey)}&recordId=${encodeURIComponent(recordId)}`
    );
    if (err) setError(err);
    else if (data) {
      setItems(data);
      setError(null);
    }
    setLoading(false);
  }, [moduleKey, recordId]);

  useEffect(() => {
    if (open) void load();
  }, [open, load]);

  const openCount = items.filter((i) => i.status === "OPEN").length;

  async function captureScreen() {
    setError(null);
    if (!navigator.mediaDevices?.getDisplayMedia) {
      setError("Screen capture is not supported here — use Upload Screenshot/Photo instead.");
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getDisplayMedia({ video: true });
      const track = stream.getVideoTracks()[0];
      const video = document.createElement("video");
      video.srcObject = stream;
      await video.play();
      const canvas = document.createElement("canvas");
      canvas.width = video.videoWidth || 1280;
      canvas.height = video.videoHeight || 720;
      const ctx = canvas.getContext("2d");
      ctx?.drawImage(video, 0, 0, canvas.width, canvas.height);
      track.stop();
      const blob = await new Promise<Blob | null>((resolve) =>
        canvas.toBlob((b) => resolve(b), "image/png")
      );
      if (!blob) throw new Error("Failed to render screenshot");
      setUploading(true);
      const url = await uploadMediaBlob(blob, "png");
      setScreenshotUrl(url);
    } catch (e) {
      log.warn("screen capture aborted", { error: e instanceof Error ? e.message : String(e) });
      setError(e instanceof Error ? e.message : "Could not capture screen");
    } finally {
      setUploading(false);
    }
  }

  async function onScreenshotFile(file: File | undefined) {
    if (!file) return;
    setError(null);
    setUploading(true);
    try {
      const ext = file.name.split(".").pop()?.toLowerCase() || "png";
      const url = await uploadMediaBlob(file, ext);
      setScreenshotUrl(url);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Screenshot upload failed");
    } finally {
      setUploading(false);
    }
  }

  async function toggleAudioRecording() {
    setError(null);
    if (recording && recorderRef.current) {
      recorderRef.current.stop();
      setRecording(false);
      return;
    }
    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === "undefined") {
      setError("Voice recording is not available in this browser.");
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      chunksRef.current = [];
      const rec = new MediaRecorder(stream);
      rec.ondataavailable = (ev) => {
        if (ev.data.size > 0) chunksRef.current.push(ev.data);
      };
      rec.onstop = async () => {
        stream.getTracks().forEach((t) => t.stop());
        const mime = rec.mimeType || "audio/webm";
        const blob = new Blob(chunksRef.current, { type: mime });
        const ext = mime.includes("ogg") ? "ogg" : mime.includes("mp4") ? "m4a" : "webm";
        setUploading(true);
        try {
          const url = await uploadMediaBlob(blob, ext);
          setAudioUrl(url);
        } catch (e) {
          setError(e instanceof Error ? e.message : "Audio upload failed");
        } finally {
          setUploading(false);
        }
      };
      recorderRef.current = rec;
      rec.start();
      setRecording(true);
    } catch (e) {
      log.warn("mic permission failed", { error: e instanceof Error ? e.message : String(e) });
      setError(e instanceof Error ? e.message : "Microphone access denied");
    }
  }

  async function submitHelp(e: React.FormEvent) {
    e.preventDefault();
    if (!reason.trim()) return;
    setSubmitting(true);
    setError(null);
    const { data, error: err } = await apiTry<SupervisorHelpRecord>("/api/supervisor-help", {
      method: "POST",
      json: {
        moduleKey,
        recordId,
        recordRef,
        storeId: storeId || undefined,
        warehouseId: warehouseId || undefined,
        reason: reason.trim(),
        screenshotUrl: screenshotUrl || undefined,
        audioUrl: audioUrl || undefined,
      },
    });
    setSubmitting(false);
    if (err || !data) {
      setError(err || "Failed to send help request");
      return;
    }
    setReason("");
    setScreenshotUrl(null);
    setAudioUrl(null);
    await load();
  }

  async function resolveRequest(id: string, action: "OVERRIDE" | "RESOLVE" | "DISMISS") {
    setResolvingId(id);
    setError(null);
    const { data, error: err } = await apiTry<SupervisorHelpRecord>(`/api/supervisor-help/${id}`, {
      method: "PATCH",
      json: { action, resolutionNote: resolutionNote.trim() || undefined },
    });
    setResolvingId(null);
    if (err || !data) {
      setError(err || "Failed to update help request");
      return;
    }
    setResolutionNote("");
    await load();
    onResolved?.();
  }

  return (
    <>
      <Button
        type="button"
        variant="outline"
        size="sm"
        onClick={() => setOpen(true)}
        className="min-h-[44px] sm:min-h-[38px] border-amber-300 bg-amber-50 text-amber-900 hover:bg-amber-100"
      >
        <LifeBuoy className="h-3.5 w-3.5 mr-1.5" aria-hidden="true" />
        <span>Help</span>
        {openCount > 0 && (
          <Badge variant="warning" className="ml-1.5 text-[10px] tabular-nums">
            {openCount}
          </Badge>
        )}
      </Button>

      {open && (
        <div
          className="fixed inset-0 z-50 bg-black/40 flex items-end sm:items-center justify-center p-0 sm:p-4"
          onClick={() => setOpen(false)}
        >
          <div
            className="bg-white w-full max-w-lg rounded-t-2xl sm:rounded-2xl max-h-[88vh] overflow-y-auto p-4 space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h3 className="text-sm font-bold text-slate-900 flex items-center gap-1.5">
                  <LifeBuoy className="h-4 w-4 text-amber-600" aria-hidden="true" />
                  Supervisor Help &amp; Override
                </h3>
                {recordRef && (
                  <p className="text-[11px] text-slate-500 font-mono mt-0.5">{recordRef}</p>
                )}
              </div>
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100"
                aria-label="Close"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {error && (
              <p role="alert" className="text-xs text-red-700 bg-red-50 border border-red-200 rounded-lg p-2.5">
                {error}
              </p>
            )}

            {/* Raise Help Form */}
            <form onSubmit={submitHelp} className="space-y-3 border border-slate-200 rounded-xl p-3 bg-slate-50/70">
              <p className="text-xs font-semibold text-slate-700">Ask supervisor for help / override</p>
              <textarea
                required
                rows={2}
                placeholder="Describe the discrepancy or issue..."
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-amber-500"
              />
              <div className="flex flex-wrap gap-2">
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  disabled={uploading}
                  onClick={() => void captureScreen()}
                  className="text-xs"
                >
                  <Camera className="h-3.5 w-3.5 mr-1" /> Capture Screen
                </Button>
                <label className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer">
                  <Upload className="h-3.5 w-3.5" />
                  <span>Photo</span>
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    disabled={uploading}
                    onChange={(e) => void onScreenshotFile(e.target.files?.[0])}
                  />
                </label>
                <Button
                  type="button"
                  size="sm"
                  variant={recording ? "destructive" : "outline"}
                  disabled={uploading}
                  onClick={() => void toggleAudioRecording()}
                  className="text-xs"
                >
                  {recording ? <Square className="h-3.5 w-3.5 mr-1" /> : <Mic className="h-3.5 w-3.5 mr-1" />}
                  {recording ? "Stop Voice Note" : "Record Voice Note"}
                </Button>
              </div>
              {uploading && (
                <p className="text-[11px] text-slate-500 flex items-center gap-1">
                  <Loader2 className="h-3 w-3 animate-spin" /> Uploading attachment...
                </p>
              )}
              {screenshotUrl && (
                <p className="text-[11px] text-green-700 font-medium">Screenshot attached</p>
              )}
              {audioUrl && (
                <audio controls src={audioUrl} className="w-full h-8" />
              )}
              <Button
                type="submit"
                size="sm"
                disabled={submitting || uploading || recording || !reason.trim()}
                className="w-full bg-amber-600 hover:bg-amber-700 text-white text-xs font-semibold"
              >
                {submitting ? "Sending..." : "Send Help Request"}
              </Button>
            </form>

            {/* Existing Requests */}
            <div className="space-y-2">
              <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                Help History ({items.length})
              </p>
              {loading ? (
                <p className="text-xs text-slate-400">Loading...</p>
              ) : items.length === 0 ? (
                <p className="text-xs text-slate-400">No help requests logged on this record.</p>
              ) : (
                items.map((item) => (
                  <div key={item.id} className="border border-slate-200 rounded-xl p-3 space-y-2 bg-white">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-slate-900">{item.requester.name}</span>
                      <Badge
                        variant={
                          item.status === "OPEN"
                            ? "warning"
                            : item.status === "OVERRIDDEN" || item.status === "RESOLVED"
                              ? "success"
                              : "default"
                        }
                        className="text-[10px]"
                      >
                        {item.status}
                      </Badge>
                    </div>
                    <p className="text-xs text-slate-700 whitespace-pre-wrap">{item.reason}</p>
                    {item.screenshotUrl && (
                      <a href={item.screenshotUrl} target="_blank" rel="noreferrer" className="block">
                        <img
                          src={item.screenshotUrl}
                          alt="Operator help capture"
                          className="max-h-36 rounded-lg border border-slate-200 object-contain"
                        />
                      </a>
                    )}
                    {item.audioUrl && <audio controls src={item.audioUrl} className="w-full h-8" />}
                    <p className="text-[10px] text-slate-400">{formatDateTime(item.createdAt)}</p>

                    {item.status !== "OPEN" && item.resolvedBy && (
                      <div className="rounded-lg bg-slate-50 border border-slate-100 p-2 text-[11px] text-slate-600">
                        <span className="font-semibold">{item.status}</span> by {item.resolvedBy.name}
                        {item.resolutionNote ? ` — ${item.resolutionNote}` : ""}
                      </div>
                    )}

                    {item.status === "OPEN" && mayResolve && (
                      <div className="pt-1 border-t border-slate-100 space-y-2">
                        <input
                          type="text"
                          placeholder="Supervisor note / override reason (optional)"
                          value={resolutionNote}
                          onChange={(e) => setResolutionNote(e.target.value)}
                          className="w-full rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs"
                        />
                        <div className="flex gap-1.5">
                          <Button
                            type="button"
                            size="sm"
                            variant="primary"
                            disabled={resolvingId === item.id}
                            onClick={() => void resolveRequest(item.id, "OVERRIDE")}
                            className="flex-1 text-xs"
                          >
                            <ShieldAlert className="h-3.5 w-3.5 mr-1" /> Supervisor Override
                          </Button>
                          <Button
                            type="button"
                            size="sm"
                            variant="success"
                            disabled={resolvingId === item.id}
                            onClick={() => void resolveRequest(item.id, "RESOLVE")}
                            className="flex-1 text-xs"
                          >
                            <CheckCircle2 className="h-3.5 w-3.5 mr-1" /> Resolve
                          </Button>
                        </div>
                      </div>
                    )}
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
