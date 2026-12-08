"use client";

import { useState, useEffect, useCallback } from "react";
import {
  CheckCircle2, XCircle,
  Loader2, Clock,
  ChevronDown, ChevronUp,
  BookOpen, Store, Boxes, Contact, KeyRound, ExternalLink, Copy, Check,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { SkeletonList } from "@/components/ui/skeleton";
import { WorkbenchHeader } from "@/components/ui/workbench";
import { apiTry } from "@/lib/api-client";
import { createLogger } from "@/lib/logger";

// Scoped to the Google card only; the Zoho sections above predate the logger rule and still use
// raw fetch. Not rewritten here — that is a change to code this plan does not touch.
const gLog = createLogger("settings:google-contacts");

/** What `GET /api/integrations/google-contacts/status` answers. The secret is never among it. */
interface GoogleStatus {
  connected: boolean;
  clientId: string | null;
  hasClientSecret: boolean;
  accountEmail: string | null;
  lastSyncAt: string | null;
  lastAuthErrorAt: string | null;
}

// GET status now returns the SAVED details whether or not the integration is connected —
// disconnect only clears the tokens, so these survive it. `clientSecret` is never sent;
// `hasClientSecret` is the signal that one is stored, so the field can say "leave blank to
// keep" instead of forcing the admin to re-type a value they cannot read back.
interface ZohoStatus {
  connected: boolean;
  clientId?: string | null;
  hasClientSecret?: boolean;
  organizationId?: string | null;
  organizationName?: string | null;
  lastSyncAt?: string;
  tokenValid?: boolean;
  /**
   * Set when a token refresh was REFUSED (R1). `connected` cannot express this on its own —
   * it is only ever written by a successful connect, so a revoked refresh token leaves a
   * green "Connected" badge while every fetch reports "no new invoices". Cleared by the next
   * successful refresh.
   */
  lastAuthErrorAt?: string | null;
}

type SourceStatus = ZohoStatus;

/**
 * The line that stops a dead connection from looking healthy.
 *
 * Rendered only when the row says "connected" AND a refresh has been refused — the exact
 * combination that was previously invisible. A never-connected source already reads "Not
 * connected" and needs nothing extra.
 */
function TokenRefusedNotice({ status }: { status?: SourceStatus | null }) {
  if (!status?.connected || !status.lastAuthErrorAt) return null;
  const when = new Date(status.lastAuthErrorAt).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
  return (
    <p className="mt-1.5 text-[11px] text-amber-700 bg-amber-50 border border-amber-200 rounded-md px-2 py-1">
      Token refused on {when} — reconnect. Fetches will return nothing until you do.
    </p>
  );
}

interface SyncLogEntry {
  id: string;
  syncType: string;
  status: string;
  totalItems: number;
  synced: number;
  failed: number;
  startedAt: string;
  completedAt?: string;
}

export default function ZohoSettingsPage() {
  const [status, setStatus] = useState<ZohoStatus | null>(null);
  const [loading, setLoading] = useState(true);
  const [connecting, setConnecting] = useState(false);
  const [logs, setLogs] = useState<SyncLogEntry[]>([]);
  const [error, setError] = useState("");

  // Setup form (Books)
  const [clientId, setClientId] = useState("");
  const [clientSecret, setClientSecret] = useState("");
  const [grantToken, setGrantToken] = useState("");
  const [orgId, setOrgId] = useState("");
  const [orgName, setOrgName] = useState("");

  // POS (Zakya) state
  const [posStatus, setPosStatus] = useState<SourceStatus | null>(null);
  const [posForm, setPosForm] = useState({ clientId: "", clientSecret: "", grantToken: "", orgId: "", orgName: "" });
  const [connectingPos, setConnectingPos] = useState(false);
  const [posError, setPosError] = useState("");
  const [posExpanded, setPosExpanded] = useState(false);
  const [savingPos, setSavingPos] = useState(false);

  // Zoho Inventory state
  const [invStatus, setInvStatus] = useState<SourceStatus | null>(null);
  const [invForm, setInvForm] = useState({ clientId: "", clientSecret: "", grantToken: "", orgId: "", orgName: "" });
  const [connectingInv, setConnectingInv] = useState(false);
  const [invError, setInvError] = useState("");
  const [invExpanded, setInvExpanded] = useState(false);
  const [savingInv, setSavingInv] = useState(false);

  // Books connect form expand (for not-connected state)
  const [booksExpanded, setBooksExpanded] = useState(false);

  useEffect(() => {
    fetchStatus();
    fetchLogs();
    fetchPosStatus();
    fetchInvStatus();
  }, []);

  // Each fetch also PREFILLS its form. The saved client id and organisation details live in
  // integration_config and survive a disconnect, so the screen shows them rather than making
  // the admin find them again. The secret is never sent — the field stays blank and means
  // "keep the stored one" unless something is typed.
  async function fetchPosStatus() {
    const { data } = await apiTry<ZohoStatus>("/api/integrations/ZAKYA_POS/status");
    if (data) {
      setPosStatus(data);
      setPosForm((f) => ({
        ...f,
        clientId: data.clientId || "",
        orgId: data.organizationId || "",
        orgName: data.organizationName || "",
      }));
    }
  }

  async function fetchInvStatus() {
    const { data } = await apiTry<ZohoStatus>("/api/integrations/ZOHO_INVENTORY/status");
    if (data) {
      setInvStatus(data);
      setInvForm((f) => ({
        ...f,
        clientId: data.clientId || "",
        orgId: data.organizationId || "",
        orgName: data.organizationName || "",
      }));
    }
  }

  async function fetchStatus() {
    try {
      const { data } = await apiTry<ZohoStatus>("/api/integrations/ZOHO_BOOKS/status");
      if (data) {
        setStatus(data);
        setClientId(data.clientId || "");
        setOrgId(data.organizationId || "");
        setOrgName(data.organizationName || "");
      }
    } finally {
      setLoading(false);
    }
  }

  /**
   * Save client and organisation details WITHOUT connecting.
   *
   * A blank secret means "keep the stored one", so an organisation name can be corrected
   * without re-typing a credential. Returns true on success so the caller can clear its
   * error state.
   */
  async function saveDetails(
    provider: "ZOHO_BOOKS" | "ZAKYA_POS" | "ZOHO_INVENTORY",
    details: { clientId: string; clientSecret: string; orgId: string; orgName: string },
  ): Promise<string | null> {
    const { error: saveErr } = await apiTry(`/api/integrations/${provider}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        clientId: details.clientId,
        // Omit rather than send "" — the API reads a blank as "keep the stored secret".
        ...(details.clientSecret ? { clientSecret: details.clientSecret } : {}),
        organizationId: details.orgId,
        organizationName: details.orgName,
      }),
    });
    return saveErr || null;
  }

  async function fetchLogs() {
    const { data } = await apiTry<SyncLogEntry[]>("/api/zoho/sync/logs?limit=10");
    if (data) setLogs(data);
  }

  async function handleConnect(e: React.FormEvent) {
    e.preventDefault();
    setConnecting(true);
    setError("");
    try {
      const { error: connErr } = await apiTry("/api/integrations/ZOHO_BOOKS/connect", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ clientId, clientSecret, grantToken, organizationId: orgId, organizationName: orgName }),
      });
      if (!connErr) {
        await fetchStatus();
        setClientId(""); setClientSecret(""); setGrantToken("");
      } else {
        setError(connErr || "Connection failed");
      }
    } finally {
      setConnecting(false);
    }
  }

  async function handleDisconnect() {
    const { error: discErr } = await apiTry("/api/integrations/ZOHO_BOOKS/disconnect", { method: "POST" });
    if (!discErr) {
      // Re-read rather than setStatus({ connected: false }): disconnect clears only the
      // tokens, so the client id and organisation details are still there and must stay
      // on screen. Blanking the status locally is what made it look like they were lost.
      await fetchStatus();
      setGrantToken("");
    }
  }

  async function handleConnectPos(e: React.FormEvent) {
    e.preventDefault();
    setConnectingPos(true);
    setPosError("");
    try {
      const { error: connErr } = await apiTry("/api/integrations/ZAKYA_POS/connect", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          clientId: posForm.clientId, clientSecret: posForm.clientSecret,
          grantToken: posForm.grantToken, organizationId: posForm.orgId, organizationName: posForm.orgName,
        }),
      });
      if (!connErr) {
        const { data: statusData } = await apiTry<ZohoStatus>("/api/integrations/ZAKYA_POS/status");
        if (statusData) setPosStatus(statusData);
        setPosForm({ clientId: "", clientSecret: "", grantToken: "", orgId: "", orgName: "" });
        setPosExpanded(false);
      } else {
        setPosError(connErr || "Connection failed");
      }
    } finally {
      setConnectingPos(false);
    }
  }

  async function handleDisconnectPos() {
    const { error: discErr } = await apiTry("/api/integrations/ZAKYA_POS/disconnect", { method: "POST" });
    if (!discErr) {
      // Re-read: the saved credentials survive a disconnect and must stay on screen.
      await fetchPosStatus();
      setPosForm((f) => ({ ...f, grantToken: "" }));
    }
  }

  async function handleConnectInv(e: React.FormEvent) {
    e.preventDefault();
    setConnectingInv(true);
    setInvError("");
    try {
      const { error: connErr } = await apiTry("/api/integrations/ZOHO_INVENTORY/connect", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          clientId: invForm.clientId, clientSecret: invForm.clientSecret,
          grantToken: invForm.grantToken, organizationId: invForm.orgId, organizationName: invForm.orgName,
        }),
      });
      if (!connErr) {
        const { data: statusData } = await apiTry<ZohoStatus>("/api/integrations/ZOHO_INVENTORY/status");
        if (statusData) setInvStatus(statusData);
        setInvForm({ clientId: "", clientSecret: "", grantToken: "", orgId: "", orgName: "" });
        setInvExpanded(false);
      } else {
        setInvError(connErr || "Connection failed");
      }
    } finally {
      setConnectingInv(false);
    }
  }

  async function handleDisconnectInv() {
    const { error: discErr } = await apiTry("/api/integrations/ZOHO_INVENTORY/disconnect", { method: "POST" });
    if (!discErr) {
      // Re-read: the saved credentials survive a disconnect and must stay on screen.
      await fetchInvStatus();
      setInvForm((f) => ({ ...f, grantToken: "" }));
    }
  }

  // Helper to render a connect form
  function renderConnectForm(
    form: { clientId: string; clientSecret: string; grantToken: string; orgId: string; orgName: string },
    setForm: (f: { clientId: string; clientSecret: string; grantToken: string; orgId: string; orgName: string }) => void,
    onSubmit: (e: React.FormEvent) => void,
    isConnecting: boolean,
    formError: string,
    label: string,
    // True once a client secret is stored. The field then means "leave blank to keep",
    // because the secret is never sent to the browser and cannot be shown.
    hasSavedSecret = false,
    onSave?: () => void,
    isSaving = false,
  ) {
    return (
      <form onSubmit={onSubmit} className="mt-3 pt-3 border-t border-slate-100 space-y-2.5">
        {formError && (
          <div className="bg-red-50 border border-red-200 rounded-lg p-2.5">
            <p className="text-xs text-red-700">{formError}</p>
          </div>
        )}
        <div>
          <label className="block text-[11px] font-medium text-slate-600 mb-1">Client ID *</label>
          <Input
            placeholder="1000.XXXX..."
            value={form.clientId}
            onChange={(e) => setForm({ ...form, clientId: e.target.value })}
            autoCorrect="off"
            autoCapitalize="none"
            spellCheck={false}
            className="min-h-[44px] sm:min-h-[38px] text-xs font-mono"
          />
        </div>
        <div>
          <label className="block text-[11px] font-medium text-slate-600 mb-1">
            Client Secret {hasSavedSecret ? "" : "*"}
          </label>
          <Input
            type="password"
            placeholder={hasSavedSecret ? "Saved — leave blank to keep" : "XXXX..."}
            value={form.clientSecret}
            onChange={(e) => setForm({ ...form, clientSecret: e.target.value })}
            autoCorrect="off"
            autoCapitalize="none"
            spellCheck={false}
            className="min-h-[44px] sm:min-h-[38px] text-xs font-mono"
          />
          {hasSavedSecret && (
            <p className="text-[11px] text-slate-400 mt-0.5">A secret is stored. Type a new one only to replace it.</p>
          )}
        </div>
        <div>
          <label className="block text-[11px] font-medium text-slate-600 mb-1">Grant Token *</label>
          <Input
            type="password"
            placeholder="1000.XXXX..."
            value={form.grantToken}
            onChange={(e) => setForm({ ...form, grantToken: e.target.value })}
            autoCorrect="off"
            autoCapitalize="none"
            spellCheck={false}
            className="min-h-[44px] sm:min-h-[38px] text-xs font-mono"
          />
          <p className="text-[11px] text-slate-400 mt-0.5">Expires in 2 min — paste quickly</p>
        </div>
        <div>
          <label className="block text-[11px] font-medium text-slate-600 mb-1">Organization ID</label>
          <Input
            placeholder="123456789"
            value={form.orgId}
            onChange={(e) => setForm({ ...form, orgId: e.target.value })}
            autoCorrect="off"
            autoCapitalize="none"
            spellCheck={false}
            className="min-h-[44px] sm:min-h-[38px] text-xs font-mono tabular-nums"
          />
        </div>
        <div>
          <label className="block text-[11px] font-medium text-slate-600 mb-1">Organization Name</label>
          <Input
            placeholder="My Bike Store"
            value={form.orgName}
            onChange={(e) => setForm({ ...form, orgName: e.target.value })}
            className="min-h-[44px] sm:min-h-[38px] text-xs"
          />
        </div>
        <div className="flex flex-col sm:flex-row gap-2 pt-1">
          {onSave && (
            <Button type="button" variant="outline" onClick={onSave} disabled={!form.clientId || (!form.clientSecret && !hasSavedSecret) || isSaving} className="flex-1 min-h-[44px] text-xs font-semibold focus-ring">
              {isSaving ? "Saving..." : "Save details"}
            </Button>
          )}
          {/* The secret is only required when none is stored. Once saved, reconnecting needs
              a fresh grant token and nothing else — Zoho will not reissue a refresh token for
              a spent grant, so that step can never be removed. */}
          <Button type="submit" disabled={!form.clientId || (!form.clientSecret && !hasSavedSecret) || !form.grantToken || isConnecting} className="flex-1 min-h-[44px] bg-[#185ad8] hover:bg-[#1047b3] text-white text-xs font-semibold focus-ring">
            {isConnecting ? "Connecting..." : `Connect to ${label}`}
          </Button>
        </div>
      </form>
    );
  }

  return (
    <div className="space-y-4">
      <WorkbenchHeader
        backHref="/settings"
        backLabel="Settings"
        eyebrow="External Systems"
        title="Integrations"
        subtitle="Zoho Books, Zakya POS, Zoho Inventory, and Google Contacts connections"
      />

      {loading ? (
        <SkeletonList count={3} />
      ) : (
        <>
          <UnifiedZohoConnectCard
            initialClientId={clientId || invForm.clientId || posForm.clientId}
            initialOrgId={orgId || invForm.orgId || posForm.orgId}
            initialOrgName={orgName || invForm.orgName || posForm.orgName}
            hasSavedSecret={Boolean(invStatus?.hasClientSecret || status?.hasClientSecret || posStatus?.hasClientSecret)}
            onConnected={() => {
              void fetchStatus();
              void fetchPosStatus();
              void fetchInvStatus();
            }}
          />

          {/* 3-Source Connection Cards */}
          <div>
            <h2 className="text-xs font-bold uppercase tracking-[0.04em] text-slate-600 mb-2.5">Connections</h2>
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-3">
              {/* Zoho Books Card */}
              <Card className={`border-l-4 ${status?.connected ? "border-l-green-600" : "border-l-slate-300"}`}>
                <CardContent className="p-4">
                  <div className="flex items-center gap-2.5">
                    <BookOpen className="h-5 w-5 text-slate-600 shrink-0" aria-hidden="true" />
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-bold text-slate-900">Zoho Books</p>
                      <p className="text-[11px] text-slate-500">Bills &amp; Vendors</p>
                    </div>
                    <Badge variant={status?.connected ? "success" : "danger"} className="text-[11px] shrink-0">
                      {status?.connected ? "Connected" : "Not connected"}
                    </Badge>
                  </div>
                  <div className="flex items-center gap-2 mt-2 flex-wrap">
                    {status?.connected ? (
                      <CheckCircle2 className="h-3.5 w-3.5 text-green-600 shrink-0" aria-hidden="true" />
                    ) : (
                      <XCircle className="h-3.5 w-3.5 text-red-500 shrink-0" aria-hidden="true" />
                    )}
                    <span className="text-[11px] text-slate-500 tabular-nums">1000 calls/day</span>
                    {status?.connected && status.lastSyncAt && (
                      <>
                        <span className="text-[11px] text-slate-300">|</span>
                        <span className="text-[11px] text-slate-500 tabular-nums">
                          Last sync: {new Date(status.lastSyncAt).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}
                        </span>
                      </>
                    )}
                  </div>
                  <TokenRefusedNotice status={status} />
                  {status?.connected ? (
                    <button
                      type="button"
                      onClick={handleDisconnect}
                      className="mt-3 w-full min-h-[44px] flex items-center justify-center rounded-lg border border-red-200 text-xs font-semibold text-red-700 hover:bg-red-50 transition-colors focus-ring"
                    >
                      Disconnect
                    </button>
                  ) : (
                    <>
                      <button
                        type="button"
                        onClick={() => setBooksExpanded(!booksExpanded)}
                        className="mt-2.5 min-h-[44px] sm:min-h-[36px] inline-flex items-center gap-1.5 text-xs text-slate-900 hover:underline font-semibold focus-ring rounded-lg"
                      >
                        Connect {booksExpanded ? <ChevronUp className="h-3.5 w-3.5" aria-hidden="true" /> : <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />}
                      </button>
                      {booksExpanded && (
                        <form onSubmit={handleConnect} className="mt-3 pt-3 border-t border-slate-100 space-y-2.5">
                          {error && (
                            <div className="bg-red-50 border border-red-200 rounded-lg p-2.5">
                              <p className="text-xs text-red-700">{error}</p>
                            </div>
                          )}
                          <div>
                            <label className="block text-[11px] font-medium text-slate-600 mb-1">Client ID *</label>
                            <Input placeholder="1000.XXXX..." value={clientId} onChange={(e) => setClientId(e.target.value)} autoCorrect="off" autoCapitalize="none" spellCheck={false} className="min-h-[44px] sm:min-h-[38px] text-xs font-mono" />
                          </div>
                          <div>
                            <label className="block text-[11px] font-medium text-slate-600 mb-1">Client Secret *</label>
                            <Input type="password" placeholder="XXXX..." value={clientSecret} onChange={(e) => setClientSecret(e.target.value)} autoCorrect="off" autoCapitalize="none" spellCheck={false} className="min-h-[44px] sm:min-h-[38px] text-xs font-mono" />
                          </div>
                          <div>
                            <label className="block text-[11px] font-medium text-slate-600 mb-1">Grant Token *</label>
                            <Input type="password" placeholder="1000.XXXX..." value={grantToken} onChange={(e) => setGrantToken(e.target.value)} autoCorrect="off" autoCapitalize="none" spellCheck={false} className="min-h-[44px] sm:min-h-[38px] text-xs font-mono" />
                            <p className="text-[11px] text-slate-400 mt-0.5">Expires in 2 min — paste quickly</p>
                          </div>
                          <div>
                            <label className="block text-[11px] font-medium text-slate-600 mb-1">Organization ID</label>
                            <Input placeholder="123456789" value={orgId} onChange={(e) => setOrgId(e.target.value)} autoCorrect="off" autoCapitalize="none" spellCheck={false} className="min-h-[44px] sm:min-h-[38px] text-xs font-mono tabular-nums" />
                          </div>
                          <div>
                            <label className="block text-[11px] font-medium text-slate-600 mb-1">Organization Name</label>
                            <Input placeholder="My Bike Store" value={orgName} onChange={(e) => setOrgName(e.target.value)} className="min-h-[44px] sm:min-h-[38px] text-xs" />
                          </div>
                          <Button type="submit" disabled={!clientId || !clientSecret || !grantToken || connecting} className="w-full min-h-[44px] bg-[#185ad8] hover:bg-[#1047b3] text-white text-xs font-semibold focus-ring">
                            {connecting ? "Connecting..." : "Connect to Zoho Books"}
                          </Button>
                        </form>
                      )}
                    </>
                  )}
                </CardContent>
              </Card>

              {/* Zakya POS Card */}
              <Card className={`border-l-4 ${posStatus?.connected ? "border-l-green-600" : "border-l-slate-300"}`}>
                <CardContent className="p-4">
                  <div className="flex items-center gap-2.5">
                    <Store className="h-5 w-5 text-slate-600 shrink-0" aria-hidden="true" />
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-bold text-slate-900">Zakya POS</p>
                      <p className="text-[11px] text-slate-500">Sales &amp; Invoices</p>
                    </div>
                    <Badge variant={posStatus?.connected ? "success" : "danger"} className="text-[11px] shrink-0">
                      {posStatus?.connected ? "Connected" : "Not connected"}
                    </Badge>
                  </div>
                  <div className="flex items-center gap-2 mt-2 flex-wrap">
                    {posStatus?.connected ? (
                      <CheckCircle2 className="h-3.5 w-3.5 text-green-600 shrink-0" aria-hidden="true" />
                    ) : (
                      <XCircle className="h-3.5 w-3.5 text-red-500 shrink-0" aria-hidden="true" />
                    )}
                    <span className="text-[11px] text-slate-500 tabular-nums">2500 calls/day</span>
                    {posStatus?.connected && posStatus.lastSyncAt && (
                      <>
                        <span className="text-[11px] text-slate-300">|</span>
                        <span className="text-[11px] text-slate-500 tabular-nums">
                          Last sync: {new Date(posStatus.lastSyncAt).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}
                        </span>
                      </>
                    )}
                  </div>
                  <TokenRefusedNotice status={posStatus} />
                  {posStatus?.connected ? (
                    <button
                      type="button"
                      onClick={handleDisconnectPos}
                      className="mt-3 w-full min-h-[44px] flex items-center justify-center rounded-lg border border-red-200 text-xs font-semibold text-red-700 hover:bg-red-50 transition-colors focus-ring"
                    >
                      Disconnect
                    </button>
                  ) : (
                    <>
                      <button
                        type="button"
                        onClick={() => setPosExpanded(!posExpanded)}
                        className="mt-2.5 min-h-[44px] sm:min-h-[36px] inline-flex items-center gap-1.5 text-xs text-slate-900 hover:underline font-semibold focus-ring rounded-lg"
                      >
                        Connect {posExpanded ? <ChevronUp className="h-3.5 w-3.5" aria-hidden="true" /> : <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />}
                      </button>
                      {posExpanded && renderConnectForm(posForm, setPosForm, handleConnectPos, connectingPos, posError, "Zakya POS", Boolean(posStatus?.hasClientSecret), async () => {
                        setSavingPos(true);
                        const err = await saveDetails("ZAKYA_POS", posForm);
                        setPosError(err || "");
                        if (!err) { await fetchPosStatus(); setPosForm((f) => ({ ...f, clientSecret: "" })); }
                        setSavingPos(false);
                      }, savingPos)}
                    </>
                  )}
                </CardContent>
              </Card>

              {/* Zoho Inventory Card */}
              <Card className={`border-l-4 ${invStatus?.connected ? "border-l-green-600" : "border-l-slate-300"}`}>
                <CardContent className="p-4">
                  <div className="flex items-center gap-2.5">
                    <Boxes className="h-5 w-5 text-slate-600 shrink-0" aria-hidden="true" />
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-bold text-slate-900">Zoho Inventory</p>
                      <p className="text-[11px] text-slate-500">Items &amp; Stock</p>
                    </div>
                    <Badge variant={invStatus?.connected ? "success" : "danger"} className="text-[11px] shrink-0">
                      {invStatus?.connected ? "Connected" : "Not connected"}
                    </Badge>
                  </div>
                  <div className="flex items-center gap-2 mt-2 flex-wrap">
                    {invStatus?.connected ? (
                      <CheckCircle2 className="h-3.5 w-3.5 text-green-600 shrink-0" aria-hidden="true" />
                    ) : (
                      <XCircle className="h-3.5 w-3.5 text-red-500 shrink-0" aria-hidden="true" />
                    )}
                    <span className="text-[11px] text-slate-500 tabular-nums">1000 calls/day</span>
                    {invStatus?.connected && invStatus.lastSyncAt && (
                      <>
                        <span className="text-[11px] text-slate-300">|</span>
                        <span className="text-[11px] text-slate-500 tabular-nums">
                          Last sync: {new Date(invStatus.lastSyncAt).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}
                        </span>
                      </>
                    )}
                  </div>
                  <TokenRefusedNotice status={invStatus} />
                  {invStatus?.connected ? (
                    <button
                      type="button"
                      onClick={handleDisconnectInv}
                      className="mt-3 w-full min-h-[44px] flex items-center justify-center rounded-lg border border-red-200 text-xs font-semibold text-red-700 hover:bg-red-50 transition-colors focus-ring"
                    >
                      Disconnect
                    </button>
                  ) : (
                    <>
                      <button
                        type="button"
                        onClick={() => setInvExpanded(!invExpanded)}
                        className="mt-2.5 min-h-[44px] sm:min-h-[36px] inline-flex items-center gap-1.5 text-xs text-slate-900 hover:underline font-semibold focus-ring rounded-lg"
                      >
                        Connect {invExpanded ? <ChevronUp className="h-3.5 w-3.5" aria-hidden="true" /> : <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />}
                      </button>
                      {invExpanded && renderConnectForm(invForm, setInvForm, handleConnectInv, connectingInv, invError, "Zoho Inventory", Boolean(invStatus?.hasClientSecret), async () => {
                        setSavingInv(true);
                        const err = await saveDetails("ZOHO_INVENTORY", invForm);
                        setInvError(err || "");
                        if (!err) { await fetchInvStatus(); setInvForm((f) => ({ ...f, clientSecret: "" })); }
                        setSavingInv(false);
                      }, savingInv)}
                    </>
                  )}
                </CardContent>
              </Card>
            </div>
          </div>

          {/* Books-specific sections — only when Books is connected. The manual pull card
              that used to live here is gone: it advertised an "Auto-Sync: Daily at 1 PM IST"
              that has not existed since the cron removal, and each of bills and invoices is
              now pulled from the screen that owns it (/inbound, /bills, /receivables,
              /deliveries), each with its own inline review. */}
          {status?.connected && (
            <>
          {/* Sync History */}
          {logs.length > 0 && (
            <div>
              <h2 className="text-sm font-semibold text-slate-900 mb-2">Sync History</h2>
              <div className="space-y-1">
                {logs.map((log) => (
                  <div key={log.id} className="flex items-center gap-3 px-3 py-2 bg-slate-50 rounded-lg">
                    <Clock className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                    <div className="flex-1 min-w-0">
                      <p className="text-xs font-medium text-slate-700 capitalize">{log.syncType}</p>
                      <p className="text-[11px] text-slate-500 tabular-nums">
                        {new Date(log.startedAt).toLocaleString("en-IN")} — {log.synced}/{log.totalItems} synced
                      </p>
                    </div>
                    <Badge variant={log.status === "success" ? "success" : log.status === "partial" ? "warning" : "danger"} className="text-[11px]">
                      {log.status}
                    </Badge>
                  </div>
                ))}
              </div>
            </div>
          )}

            </>
          )}

          {/* Google Contacts (plan 1709, R44, P14a) — not a Zoho source, so it sits on its own
              below the three connection cards rather than inside that grid. */}
          <GoogleContactsCard />

          {/* Cleanup Section */}
          <CleanupSection />
        </>
      )}
    </div>
  );
}

/**
 * Google Contacts (plan 1709, R44, P14a, P14b).
 *
 * One shop Google account, connected once by an admin. The customer sync itself lives on
 * /customers (P14c) — this card only holds the connection, because "which account are we writing
 * into" is a setting and "who gets written" is a day's work.
 *
 * The client secret is never sent back to the browser: the field means "leave blank to keep the
 * stored one", the same contract the three Zoho cards above use.
 */
function GoogleContactsCard() {
  const [status, setStatus] = useState<GoogleStatus | null>(null);
  const [loading, setLoading] = useState(true);
  const [expanded, setExpanded] = useState(false);
  const [form, setForm] = useState({ clientId: "", clientSecret: "", accountEmail: "" });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [flash, setFlash] = useState("");

  // A promise chain rather than an async body: every setState happens inside the callback, which
  // is what `react-hooks/set-state-in-effect` asks for when an effect kicks off the first load.
  const load = useCallback(
    () =>
      apiTry<GoogleStatus>("/api/integrations/google-contacts/status").then((res) => {
        setLoading(false);
        if (res.error || !res.data) {
          // Not fatal: an admin without settings.edit simply does not see a status here.
          gLog.warn("google status not loaded", { status: res.status });
          return;
        }
        const data = res.data;
        setStatus(data);
        setForm((f) => ({
          ...f,
          clientId: data.clientId ?? f.clientId,
          accountEmail: data.accountEmail ?? f.accountEmail,
        }));
        // The callback redirects back here with ?google=connected|error. Read once, then clean
        // the URL so a refresh does not repeat a stale message.
        const params = new URLSearchParams(window.location.search);
        const outcome = params.get("google");
        if (outcome === "connected") setFlash("Google Contacts connected.");
        else if (outcome === "error") setError(params.get("googleMessage") || "Google connection failed.");
        if (outcome) window.history.replaceState({}, "", window.location.pathname);
      }),
    []
  );

  useEffect(() => {
    void load();
  }, [load]);

  async function connect() {
    setBusy(true);
    setError("");
    const res = await apiTry<{ url: string }>("/api/integrations/google-contacts/connect", {
      method: "POST",
      json: {
        clientId: form.clientId.trim(),
        ...(form.clientSecret.trim() ? { clientSecret: form.clientSecret.trim() } : {}),
        ...(form.accountEmail.trim() ? { accountEmail: form.accountEmail.trim() } : {}),
      },
    });
    setBusy(false);
    if (res.error || !res.data?.url) {
      gLog.warn("google connect refused", { status: res.status });
      setError(res.error || "Could not start the Google connection.");
      return;
    }
    // A full navigation, not a popup: Google refuses to render consent inside an iframe, and the
    // callback has to land on this origin to set the session cookie it validates.
    window.location.href = res.data.url;
  }

  async function disconnect() {
    setBusy(true);
    setError("");
    const res = await apiTry("/api/integrations/google-contacts/disconnect", { method: "POST" });
    setBusy(false);
    if (res.error) {
      gLog.warn("google disconnect refused", { status: res.status });
      setError(res.error);
      return;
    }
    setFlash("Google Contacts disconnected.");
    void load();
  }

  const connected = !!status?.connected;

  return (
    <Card className={`border-l-4 ${connected ? "border-l-green-600" : "border-l-slate-300"}`}>
      <CardContent className="p-4 space-y-2.5">
        <div className="flex items-center gap-2.5">
          <Contact className="h-5 w-5 text-slate-600 shrink-0" aria-hidden="true" />
          <div className="flex-1 min-w-0">
            <p className="text-sm font-bold text-slate-900">Google Contacts</p>
            <p className="text-xs text-slate-500">
              Customers synced from /customers land in the shop&apos;s Google account, so every
              signed-in phone has them.
            </p>
          </div>
          {loading ? (
            <Loader2 className="h-4 w-4 animate-spin text-slate-400" aria-hidden="true" />
          ) : connected ? (
            <Badge variant="success" className="text-[11px] shrink-0">
              <CheckCircle2 className="h-3 w-3 mr-1" aria-hidden="true" /> Connected
            </Badge>
          ) : (
            <Badge variant="default" className="text-[11px] shrink-0">
              <XCircle className="h-3 w-3 mr-1" aria-hidden="true" /> Not connected
            </Badge>
          )}
        </div>

        {connected && (
          <p className="text-xs text-slate-600 tabular-nums">
            Account: {status?.accountEmail || "—"}
            {status?.lastSyncAt && ` · last sync ${new Date(status.lastSyncAt).toLocaleString("en-IN")}`}
          </p>
        )}

        {status?.lastAuthErrorAt && (
          <p className="text-xs text-amber-800 bg-amber-50 border border-amber-200 rounded-lg px-2.5 py-1.5 tabular-nums">
            Google refused the token on {new Date(status.lastAuthErrorAt).toLocaleDateString("en-IN")} —
            reconnect. Syncs will do nothing until you do.
          </p>
        )}

        {flash && <p className="text-xs text-green-700 font-medium">{flash}</p>}
        {error && <p className="text-xs text-red-700 font-medium">{error}</p>}

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => setExpanded((v) => !v)}
            className="min-h-[44px] sm:min-h-[36px] text-xs font-semibold text-slate-700 hover:text-slate-900 flex items-center gap-1 focus-ring rounded-lg"
          >
            {expanded ? <ChevronUp className="h-3.5 w-3.5" aria-hidden="true" /> : <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />}
            {connected ? "Change credentials" : "Set up"}
          </button>
          {connected && (
            <button
              type="button"
              onClick={disconnect}
              disabled={busy}
              className="min-h-[44px] sm:min-h-[36px] text-xs font-semibold text-red-700 hover:underline disabled:opacity-50 focus-ring rounded-lg"
            >
              Disconnect
            </button>
          )}
        </div>

        {expanded && (
          <div className="space-y-2.5 pt-2 border-t border-slate-100">
            <Input
              value={form.clientId}
              onChange={(e) => setForm({ ...form, clientId: e.target.value })}
              autoCorrect="off"
              autoCapitalize="none"
              spellCheck={false}
              placeholder="OAuth client ID"
              className="min-h-[44px] sm:min-h-[38px] font-mono text-xs"
            />
            <Input
              type="password"
              value={form.clientSecret}
              onChange={(e) => setForm({ ...form, clientSecret: e.target.value })}
              autoCorrect="off"
              autoCapitalize="none"
              spellCheck={false}
              placeholder={status?.hasClientSecret ? "Client secret (leave blank to keep)" : "OAuth client secret"}
              className="min-h-[44px] sm:min-h-[38px] font-mono text-xs"
            />
            <Input
              value={form.accountEmail}
              onChange={(e) => setForm({ ...form, accountEmail: e.target.value })}
              autoCorrect="off"
              autoCapitalize="none"
              spellCheck={false}
              placeholder="Shop Google account (label only, optional)"
              className="min-h-[44px] sm:min-h-[38px] text-xs"
            />
            <p className="text-[11px] text-slate-500 break-all">
              Redirect URI in the Cloud Console must be exactly{" "}
              <code className="bg-slate-100 px-1 py-0.5 rounded font-mono text-[10px]">
                {typeof window === "undefined" ? "" : window.location.origin}/api/integrations/google-contacts/callback
              </code>
            </p>
            <Button
              type="button"
              onClick={connect}
              disabled={busy || !form.clientId.trim()}
              className="w-full min-h-[44px] bg-[#185ad8] hover:bg-[#1047b3] text-white"
            >
              {busy ? <Loader2 className="h-4 w-4 animate-spin mr-1.5" aria-hidden="true" /> : null}
              {connected ? "Reconnect Google" : "Connect Google"}
            </Button>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

function CleanupSection() {
  const [preview, setPreview] = useState<{ transactions: number; verifiedTransactions: number; vendorBills: number; previews: number } | null>(null);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState("");

  async function loadPreview() {
    setLoading(true);
    try {
      const { data } = await apiTry<{ wouldDelete: { transactions: number; verifiedTransactions: number; vendorBills: number; previews: number } }>("/api/inventory/cleanup");
      if (data) setPreview(data.wouldDelete);
    } finally {
      setLoading(false);
    }
  }

  async function runCleanup(reverse: boolean) {
    const msg = reverse
      ? "This will DELETE all Zoho transactions/bills AND REVERSE stock changes (undo all verified putaway). Stock counts are preserved. Continue?"
      : "This will DELETE all Zoho transactions/bills but KEEP current stock levels. Continue?";
    if (!confirm(msg)) return;
    setLoading(true);
    setResult("");
    try {
      const { data, error: cleanupErr } = await apiTry<{
        deleted: { transactions: number; vendorBills: number; previews: number; pullLogs: number };
        reversed: boolean;
        stockReversals: number;
      }>(`/api/inventory/cleanup?reverse=${reverse}`, { method: "DELETE" });
      if (data) {
        const d = data.deleted;
        setResult(
          `Deleted ${d.transactions} transactions, ${d.vendorBills} bills, ${d.previews} previews, ${d.pullLogs} pull logs` +
          (data.reversed ? ` | Reversed stock on ${data.stockReversals} items` : " | Stock kept as-is")
        );
        setPreview(null);
      } else {
        setResult(cleanupErr || "Failed");
      }
    } finally {
      setLoading(false);
    }
  }

  return (
    <Card className="mt-4 border-red-200">
      <CardContent className="p-3">
        <h2 className="text-sm font-semibold text-red-700 mb-1">Cleanup Zoho Imports</h2>
        <p className="text-[11px] text-slate-500 mb-2">
          Delete all Zoho-imported transactions and vendor bills. Stock count entries are preserved.
        </p>
        <div className="flex gap-2 flex-wrap">
          <Button size="sm" variant="outline" onClick={loadPreview} disabled={loading} className="text-xs h-9 focus-ring">
            {loading ? <Loader2 className="h-3 w-3 animate-spin mr-1" /> : null} Preview
          </Button>
          {preview && (
            <>
              <Button size="sm" variant="destructive" onClick={() => runCleanup(true)} disabled={loading} className="text-xs h-9 focus-ring">
                Delete & Reverse Stock ({preview.verifiedTransactions} verified)
              </Button>
              <Button size="sm" variant="outline" onClick={() => runCleanup(false)} disabled={loading} className="text-xs h-9 border-red-200 text-red-600 focus-ring">
                Delete & Keep Stock
              </Button>
            </>
          )}
        </div>
        {preview && (
          <p className="text-[11px] text-slate-400 mt-1 tabular-nums">
            {preview.transactions} transactions ({preview.verifiedTransactions} verified) | {preview.vendorBills} bills | {preview.previews} previews
          </p>
        )}
        {result && <p className="text-xs text-green-700 mt-2">{result}</p>}
      </CardContent>
    </Card>
  );
}

const UNIFIED_ZOHO_SCOPES = "ZohoInventory.FullAccess.all,ZohoBooks.fullaccess.all";

function UnifiedZohoConnectCard({
  initialClientId,
  initialOrgId,
  initialOrgName,
  hasSavedSecret,
  onConnected,
}: {
  initialClientId: string;
  initialOrgId: string;
  initialOrgName: string;
  hasSavedSecret: boolean;
  onConnected: () => void;
}) {
  const [expanded, setExpanded] = useState(false);
  const [copiedScope, setCopiedScope] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [form, setForm] = useState({
    clientId: "",
    clientSecret: "",
    grantToken: "",
    orgId: "",
    orgName: "",
  });

  const effectiveClientId = form.clientId || initialClientId;
  const effectiveOrgId = form.orgId || initialOrgId;
  const effectiveOrgName = form.orgName || initialOrgName;

  async function handleConnectAll(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    setSuccess("");
    const { error: connErr } = await apiTry("/api/integrations/zoho-all/connect", {
      method: "POST",
      json: {
        clientId: effectiveClientId,
        clientSecret: form.clientSecret,
        grantToken: form.grantToken,
        organizationId: effectiveOrgId,
        organizationName: effectiveOrgName,
      },
    });
    setBusy(false);
    if (connErr) {
      setError(connErr);
      return;
    }
    setSuccess("Connected Zoho Books, Zoho Inventory, and Zakya POS with one key.");
    setForm((prev) => ({ ...prev, grantToken: "", clientSecret: "" }));
    setExpanded(false);
    onConnected();
  }

  function copyScopes() {
    navigator.clipboard?.writeText(UNIFIED_ZOHO_SCOPES).then(() => {
      setCopiedScope(true);
      setTimeout(() => setCopiedScope(false), 1800);
    }).catch(() => {});
  }

  return (
    <Card className="border-slate-200 bg-white shadow-none">
      <CardContent className="p-4 space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start gap-2.5">
            <div className="h-9 w-9 rounded-lg bg-[#185ad8]/10 text-[#185ad8] flex items-center justify-center shrink-0">
              <KeyRound className="h-4.5 w-4.5" aria-hidden="true" />
            </div>
            <div>
              <p className="text-sm font-bold text-slate-900">One Zoho Connection (Books + Inventory + Zakya)</p>
              <p className="text-xs text-slate-600 mt-0.5">
                All Zoho apps share one Self-Client key. Open Zoho API Console, generate one Grant Token, and connect all 3 together.
              </p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <a
              href="https://api-console.zoho.in/"
              target="_blank"
              rel="noopener noreferrer"
              className="min-h-[40px] inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-slate-50 hover:bg-slate-100 px-3 text-xs font-semibold text-slate-800 transition-colors"
            >
              Open Zoho API Console
              <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
            </a>
            <button
              type="button"
              onClick={() => setExpanded((v) => !v)}
              className="min-h-[40px] inline-flex items-center gap-1.5 rounded-lg bg-[#185ad8] hover:bg-[#1047b3] px-3.5 text-xs font-semibold text-white transition-colors"
            >
              {expanded ? "Hide Form" : "Connect All with One Key"}
              {expanded ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 rounded-lg bg-slate-50 border border-slate-200 px-3 py-2 text-xs">
          <span className="font-semibold text-slate-600">Self-Client Scope:</span>
          <code className="font-mono text-[11px] text-slate-900 break-all">{UNIFIED_ZOHO_SCOPES}</code>
          <button
            type="button"
            onClick={copyScopes}
            className="ml-auto inline-flex items-center gap-1 rounded border border-slate-300 bg-white px-2 py-1 text-[11px] font-semibold text-slate-700 hover:bg-slate-100"
          >
            {copiedScope ? <Check className="h-3 w-3 text-green-600" /> : <Copy className="h-3 w-3" />}
            {copiedScope ? "Copied" : "Copy Scope"}
          </button>
        </div>

        {success && <p className="text-xs font-medium text-green-700">{success}</p>}

        {expanded && (
          <form onSubmit={handleConnectAll} className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-2 border-t border-slate-100">
            {error && (
              <div className="sm:col-span-2 rounded-lg bg-red-50 border border-red-200 p-2.5 text-xs text-red-700">
                {error}
              </div>
            )}
            <div>
              <label className="block text-[11px] font-medium text-slate-600 mb-1">Client ID *</label>
              <Input
                value={effectiveClientId}
                onChange={(e) => setForm({ ...form, clientId: e.target.value })}
                placeholder="1000.XXXX..."
                className="min-h-[40px] font-mono text-xs"
              />
            </div>
            <div>
              <label className="block text-[11px] font-medium text-slate-600 mb-1">Client Secret *</label>
              <Input
                type="password"
                value={form.clientSecret}
                onChange={(e) => setForm({ ...form, clientSecret: e.target.value })}
                placeholder={hasSavedSecret ? "Saved — leave blank to keep" : "XXXX..."}
                className="min-h-[40px] font-mono text-xs"
              />
            </div>
            <div>
              <label className="block text-[11px] font-medium text-slate-600 mb-1">Single Grant Token (from api-console.zoho.in) *</label>
              <Input
                type="password"
                value={form.grantToken}
                onChange={(e) => setForm({ ...form, grantToken: e.target.value })}
                placeholder="1000.XXXX..."
                className="min-h-[40px] font-mono text-xs"
              />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-[11px] font-medium text-slate-600 mb-1">Organization ID</label>
                <Input
                  value={effectiveOrgId}
                  onChange={(e) => setForm({ ...form, orgId: e.target.value })}
                  placeholder="60025709765"
                  className="min-h-[40px] font-mono text-xs tabular-nums"
                />
              </div>
              <div>
                <label className="block text-[11px] font-medium text-slate-600 mb-1">Organization Name</label>
                <Input
                  value={effectiveOrgName}
                  onChange={(e) => setForm({ ...form, orgName: e.target.value })}
                  placeholder="Bharath Cycle Hub"
                  className="min-h-[40px] text-xs"
                />
              </div>
            </div>
            <div className="sm:col-span-2 flex justify-end pt-1">
              <Button
                type="submit"
                disabled={busy || !effectiveClientId || (!form.clientSecret && !hasSavedSecret) || !form.grantToken}
                className="min-h-[44px] bg-[#185ad8] hover:bg-[#1047b3] text-white text-xs font-semibold px-5"
              >
                {busy ? "Connecting all 3 Zoho apps…" : "Connect Books + Inventory + Zakya"}
              </Button>
            </div>
          </form>
        )}
      </CardContent>
    </Card>
  );
}
