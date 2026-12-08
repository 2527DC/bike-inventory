"use client";

import { useCallback, useEffect, useId, useRef, useState } from "react";
import { Camera, Flashlight, Keyboard, X } from "lucide-react";
import { Input } from "@/components/ui/input";
import { createLogger } from "@/lib/logger";

const log = createLogger("stock-audit:camera");

interface LiveBarcodeCameraProps {
  placeholder: string;
  paused?: boolean;
  busy?: boolean;
  autoStartCamera?: boolean;
  onScan: (code: string) => void;
}

/**
 * Mobile PWA continuous barcode camera + hardware barcode-gun / keyboard bar.
 * Uses a 1.3s same-code cooldown so holding the phone over one sticker does not double-fire,
 * while moving to the next box fires immediately.
 */
export function LiveBarcodeCamera({
  placeholder,
  paused = false,
  busy = false,
  autoStartCamera = false,
  onScan,
}: LiveBarcodeCameraProps) {
  const regionId = useId().replace(/:/g, "-");
  const scannerId = `audit-scan-${regionId}`;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const scannerRef = useRef<any>(null);
  const lastScanRef = useRef<{ code: string; at: number }>({ code: "", at: 0 });
  const pausedRef = useRef(paused || busy);
  const onScanRef = useRef(onScan);

  useEffect(() => {
    pausedRef.current = paused || busy;
    onScanRef.current = onScan;
  });

  const [cameraActive, setCameraActive] = useState(false);
  const [cameraError, setCameraError] = useState("");
  const [torchOn, setTorchOn] = useState(false);
  const [showManual, setShowManual] = useState(true);
  const [manualValue, setManualValue] = useState("");

  const stopCamera = useCallback(async () => {
    const inst = scannerRef.current;
    scannerRef.current = null;
    setTorchOn(false);
    setCameraActive(false);
    if (inst) {
      try {
        await inst.stop();
      } catch (err) {
        log.debug("camera stop ignored", {
          message: err instanceof Error ? err.message : String(err),
        });
      }
    }
  }, []);

  const startCamera = useCallback(async () => {
    try {
      setCameraError("");
      setCameraActive(true);
      const { Html5Qrcode } = await import("html5-qrcode");
      await new Promise((r) => setTimeout(r, 120));
      const el = document.getElementById(scannerId);
      if (!el) return;

      const scanner = new Html5Qrcode(scannerId);
      scannerRef.current = scanner;

      await scanner.start(
        { facingMode: "environment" },
        {
          fps: 12,
          qrbox: { width: 250, height: 110 },
          aspectRatio: 1.77,
        },
        (decodedText: string) => {
          if (pausedRef.current) return;
          const clean = decodedText.trim();
          if (!clean) return;
          const now = Date.now();
          if (
            lastScanRef.current.code.toUpperCase() === clean.toUpperCase() &&
            now - lastScanRef.current.at < 1400
          ) {
            return;
          }
          lastScanRef.current = { code: clean, at: now };
          onScanRef.current(clean);
        },
        () => {}
      );
    } catch (err) {
      log.warn("camera start failed", {
        message: err instanceof Error ? err.message : String(err),
      });
      setCameraActive(false);
      setCameraError("Camera unavailable or blocked — type or use a handheld scanner below.");
    }
  }, [scannerId]);

  useEffect(() => {
    if (autoStartCamera) {
      const t = setTimeout(() => {
        void startCamera();
      }, 60);
      return () => {
        clearTimeout(t);
        void stopCamera();
      };
    }
    return () => {
      void stopCamera();
    };
  }, [autoStartCamera, startCamera, stopCamera]);

  async function toggleTorch() {
    const inst = scannerRef.current;
    if (!inst) return;
    try {
      const next = !torchOn;
      await inst.applyVideoConstraints({
        advanced: [{ torch: next }],
      });
      setTorchOn(next);
    } catch (err) {
      log.debug("torch unsupported on this camera", {
        message: err instanceof Error ? err.message : String(err),
      });
    }
  }

  function handleManualSubmit(e: React.FormEvent) {
    e.preventDefault();
    const clean = manualValue.trim();
    if (!clean || busy) return;
    setManualValue("");
    onScan(clean);
  }

  return (
    <div className="rounded-2xl overflow-hidden border border-slate-800 bg-slate-950 text-white shadow-sm">
      {cameraActive ? (
        <div className="relative">
          <div id={scannerId} className="w-full min-h-[195px] bg-black" />
          <div className="pointer-events-none absolute inset-x-8 top-1/2 -translate-y-1/2 h-0.5 bg-emerald-400/80 shadow-[0_0_8px_#34d399]" />

          <div className="absolute top-2.5 right-2.5 flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => void toggleTorch()}
              aria-label={torchOn ? "Turn off flashlight" : "Turn on flashlight"}
              className={`min-h-[40px] min-w-[40px] rounded-xl flex items-center justify-center transition-colors cursor-pointer ${
                torchOn ? "bg-amber-400 text-slate-950" : "bg-slate-900/80 text-white hover:bg-slate-800"
              }`}
            >
              <Flashlight className="h-4 w-4" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => setShowManual((s) => !s)}
              aria-label="Toggle manual code entry"
              className={`min-h-[40px] min-w-[40px] rounded-xl flex items-center justify-center transition-colors cursor-pointer ${
                showManual ? "bg-[#185ad8] text-white" : "bg-slate-900/80 text-white hover:bg-slate-800"
              }`}
            >
              <Keyboard className="h-4 w-4" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => void stopCamera()}
              aria-label="Stop camera scanner"
              className="min-h-[40px] min-w-[40px] rounded-xl bg-slate-900/80 text-white hover:bg-slate-800 flex items-center justify-center cursor-pointer"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </div>
      ) : (
        <div className="p-3 flex items-center justify-between gap-2 bg-slate-900">
          <div className="min-w-0">
            <p className="text-xs font-bold text-white">Camera Barcode Scanner</p>
            <p className="text-[11px] text-slate-400">
              Open phone camera or use the barcode input below
            </p>
          </div>
          <button
            type="button"
            onClick={() => void startCamera()}
            className="shrink-0 min-h-[44px] px-3.5 rounded-xl bg-[#185ad8] hover:bg-[#1047b3] text-xs font-semibold text-white inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Camera className="h-4 w-4" aria-hidden="true" />
            <span>Open Camera</span>
          </button>
        </div>
      )}

      {cameraError && (
        <p className="px-3 py-1.5 bg-amber-950/90 text-amber-200 text-[11px] border-t border-amber-800/50">
          {cameraError}
        </p>
      )}

      {showManual && (
        <form
          onSubmit={handleManualSubmit}
          className="p-2.5 bg-slate-900 border-t border-slate-800 flex items-center gap-2"
        >
          <Input
            value={manualValue}
            onChange={(e) => setManualValue(e.target.value)}
            placeholder={placeholder}
            autoCapitalize="characters"
            autoComplete="off"
            autoCorrect="off"
            spellCheck={false}
            disabled={busy}
            className="min-h-[44px] bg-slate-950 border-slate-700 text-white placeholder:text-slate-400 font-mono text-sm"
          />
          <button
            type="submit"
            disabled={busy || !manualValue.trim()}
            className="shrink-0 min-h-[44px] px-4 rounded-lg bg-[#185ad8] hover:bg-[#1047b3] disabled:opacity-50 text-xs font-bold text-white cursor-pointer"
          >
            {busy ? "…" : "Scan"}
          </button>
        </form>
      )}
    </div>
  );
}
