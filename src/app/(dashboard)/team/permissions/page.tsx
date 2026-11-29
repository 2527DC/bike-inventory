"use client";

import { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import { Save, ShieldCheck, Plus, Trash2, Lock, Search, Grid3X3 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";
import { SkeletonList } from "@/components/ui/skeleton";
import { WorkbenchHeader } from "@/components/ui/workbench";
import { usePermissions } from "@/lib/use-permissions";
import { apiFetch } from "@/lib/api-client";
import { createLogger } from "@/lib/logger";
import { searchModules } from "./_lib/module-search";

interface PermissionRow {
  id: string;
  key: string;
  action: string;
  label: string;
}
interface ModuleRow {
  id: string;
  key: string;
  label: string;
  description: string | null;
  group: string | null;
  /** null = a root module. Sub-modules render indented under their parent. */
  parentId: string | null;
  /** false = admin-only: the system role holds it, no other role may. Greyed out below. */
  assignable: boolean;
  permissions: PermissionRow[];
}
interface RoleRow {
  id: string;
  key: string;
  name: string;
  description: string | null;
  isSystem: boolean;
  isActive: boolean;
  hierarchyLevel?: number;
  _count: { permissions: number; users: number };
}

const HIERARCHY_TIERS = [
  { level: 1, label: "Tier 1 · Admin", hint: "Full approval authority (only Tier 1 may approve Tier 1/2 work)" },
  { level: 2, label: "Tier 2 · Manager", hint: "May approve Tier 3 Executor work only" },
  { level: 3, label: "Tier 3 · Executor", hint: "Operations staff (requires Tier 1 or Tier 2 approval)" },
] as const;

const ACTION_ORDER = ["view", "create", "edit", "delete", "approve", "fetch"];

const log = createLogger("team:permissions");

export default function PermissionsPage() {
  const { canEdit, canCreate, canDelete } = usePermissions();

  const [modules, setModules] = useState<ModuleRow[]>([]);
  const [roles, setRoles] = useState<RoleRow[]>([]);
  const [selectedRoleId, setSelectedRoleId] = useState<string>("");
  const [roleSearch, setRoleSearch] = useState("");
  // Module search (plan 2209-permissions-module-search). Kept when switching roles (Q4a) —
  // comparing one module across roles is the point of searching here.
  const [moduleSearch, setModuleSearch] = useState("");
  const [granted, setGranted] = useState<Set<string>>(new Set());
  const [hierarchyLevel, setHierarchyLevel] = useState<number>(3);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const selectedRole = roles.find((r) => r.id === selectedRoleId);
  const readOnly = !canEdit("roles") || selectedRole?.isSystem;

  // Matches name OR key: an admin who knows the role as SERVICE_MANAGER should find it by
  // typing that, not only by its display name. The SELECTED role always stays visible even
  // when it does not match, so the permission grid below never loses its header.
  const q = roleSearch.trim().toLowerCase();
  const visibleRoles = q
    ? roles.filter(
        (r) =>
          r.id === selectedRoleId ||
          r.name.toLowerCase().includes(q) ||
          r.key.toLowerCase().includes(q)
      )
    : roles;

  // Load the catalog and the role list together.
  useEffect(() => {
    Promise.all([
      apiFetch<{ modules: ModuleRow[] }>("/api/modules"),
      apiFetch<{ roles: RoleRow[] }>("/api/roles"),
    ])
      .then(([m, r]) => {
        setModules(m.modules);
        setRoles(r.roles);
        // `?role=<id>` preselects a role — the Permission gaps matrix (plan 2109 R10) links each
        // role column here. Read from location, not useSearchParams, so the page needs no Suspense.
        const wanted = new URLSearchParams(window.location.search).get("role");
        const first = r.roles.find((x) => x.id === wanted) || r.roles.find((x) => !x.isSystem) || r.roles[0];
        if (first) setSelectedRoleId(first.id);
      })
      .catch((e) => {
        log.warn("roles and modules failed to load", { error: e instanceof Error ? e.message : String(e) });
        setError("Failed to load roles and modules");
      })
      .finally(() => setLoading(false));
  }, []);

  // Load the selected role's grants.
  const loadGrants = useCallback((roleId: string) => {
    if (!roleId) return;
    apiFetch<{ permissionIds: string[]; hierarchyLevel?: number }>(`/api/roles/${roleId}`)
      .then((res) => {
        setGranted(new Set<string>(res.permissionIds));
        setHierarchyLevel(res.hierarchyLevel ?? 3);
      })
      .catch((e) => {
        log.warn("role grants failed to load", { roleId, error: e instanceof Error ? e.message : String(e) });
        setError("Failed to load role permissions");
      });
  }, []);

  useEffect(() => {
    loadGrants(selectedRoleId);
  }, [selectedRoleId, loadGrants]);

  const toggle = (permissionId: string, mod: ModuleRow) => {
    if (readOnly || !mod.assignable) return;
    setGranted((prev) => {
      const next = new Set(prev);
      if (next.has(permissionId)) next.delete(permissionId);
      else next.add(permissionId);
      return next;
    });
  };

  const toggleModule = (mod: ModuleRow) => {
    if (readOnly || !mod.assignable) return;
    const ids = mod.permissions.map((p) => p.id);
    const allOn = ids.every((id) => granted.has(id));
    setGranted((prev) => {
      const next = new Set(prev);
      for (const id of ids) {
        if (allOn) next.delete(id);
        else next.add(id);
      }
      return next;
    });
  };

  const handleSave = async () => {
    if (!selectedRoleId) return;
    setSaving(true);
    setError("");
    setSuccess("");
    try {
      await apiFetch(`/api/roles/${selectedRoleId}`, {
        method: "PUT",
        json: { permissionIds: [...granted], hierarchyLevel },
      });
      setSuccess("Permissions saved. Affected users see the change on their next request.");
      const rl = await apiFetch<{ roles: RoleRow[] }>("/api/roles");
      setRoles(rl.roles);
    } catch (e) {
      log.warn("role save failed", { roleId: selectedRoleId, error: e instanceof Error ? e.message : String(e) });
      setError(e instanceof Error ? e.message : "Save failed");
    } finally {
      setSaving(false);
    }
  };

  const handleCreateRole = async () => {
    const name = window.prompt("Role name (e.g. Store Manager)");
    if (!name?.trim()) return;
    const key = name.trim().toUpperCase().replace(/[^A-Z0-9]+/g, "_");
    try {
      const created = await apiFetch<{ id: string }>("/api/roles", {
        method: "POST",
        json: { key, name: name.trim() },
      });
      const rl = await apiFetch<{ roles: RoleRow[] }>("/api/roles");
      setRoles(rl.roles);
      setSelectedRoleId(created.id);
    } catch (e) {
      log.warn("role create failed", { key, error: e instanceof Error ? e.message : String(e) });
      setError(e instanceof Error ? e.message : "Could not create role");
    }
  };

  const handleDeleteRole = async () => {
    if (!selectedRole || selectedRole.isSystem) return;
    if (!window.confirm(`Delete the role "${selectedRole.name}"? This cannot be undone.`)) return;

    try {
      await apiFetch(`/api/roles/${selectedRole.id}`, { method: "DELETE" });
      const rl = await apiFetch<{ roles: RoleRow[] }>("/api/roles");
      setRoles(rl.roles);
      setSelectedRoleId(rl.roles[0]?.id || "");
    } catch (e) {
      log.warn("role delete failed", { roleId: selectedRole.id, error: e instanceof Error ? e.message : String(e) });
      setError(e instanceof Error ? e.message : "Could not delete role");
    }
  };

  // Order a group's modules as roots-then-their-children, so the grant screen shows the
  // same tree the sidebar does. Deliberately NOT collapsible: the sidebar collapses because
  // it is navigation you scan constantly, while this is a form you fill in once per role —
  // a hidden section here is a checkbox someone cannot find.
  //
  // The trailing append is not defensive padding. A child whose parent sits in a different
  // `group` (the seeder forbids it, but data drifts) would be picked up by neither loop and
  // would VANISH from this screen — a permission that cannot be granted because it does not
  // render. An ugly row beats a missing one.
  function orderTree(items: ModuleRow[]): ModuleRow[] {
    const ordered = items
      .filter((m) => !m.parentId)
      .flatMap((root) => [root, ...items.filter((c) => c.parentId === root.id)]);
    const seen = new Set(ordered.map((m) => m.id));
    return [...ordered, ...items.filter((m) => !seen.has(m.id))];
  }

  // What the module search shows. It filters what is RENDERED only: `granted` and Save see every
  // module, so a hidden module keeps its ticks and is saved with the role (R2).
  const moduleFilter = searchModules(modules, moduleSearch);

  // Group modules for display. A group left with nothing visible is dropped.
  const groups: { title: string; items: ModuleRow[] }[] = [];
  for (const m of modules) {
    if (moduleFilter.visible && !moduleFilter.visible.has(m.id)) continue;
    const title = m.group || "Other";
    let g = groups.find((x) => x.title === title);
    if (!g) groups.push((g = { title, items: [] }));
    g.items.push(m);
  }

  if (loading) return <SkeletonList />;

  return (
    <div className="space-y-4">
      <WorkbenchHeader
        backHref="/team"
        backLabel="Team"
        eyebrow="Access Governance"
        title="Roles & Permissions"
        subtitle="A role holds permissions; a user holds one role."
        actions={
          <>
            {/* Read-only modules × roles matrix (plan 2109 R10). Same `roles.view` guard. */}
            <Link href="/team/permissions/gaps">
              <Button variant="outline" size="sm" className="min-h-[44px] sm:min-h-[36px]">
                <Grid3X3 className="h-4 w-4 mr-1.5" aria-hidden="true" /> Permission gaps
              </Button>
            </Link>
            {canCreate("roles") && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={handleCreateRole}
                className="min-h-[44px] sm:min-h-[36px]"
              >
                <Plus className="h-4 w-4 mr-1" aria-hidden="true" /> New role
              </Button>
            )}
          </>
        }
      />

      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-700">
          {error}
        </div>
      )}
      {success && (
        <div className="rounded-lg border border-green-200 bg-green-50 px-3.5 py-2.5 text-sm text-green-700">
          {success}
        </div>
      )}

      {/* Role picker & Module search */}
      <search className="rounded-lg border border-slate-200 bg-white p-3.5 space-y-3">
        {roles.length > 4 && (
          <div className="relative">
            <Search
              className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400 pointer-events-none"
              aria-hidden="true"
            />
            <Input
              placeholder="Search roles..."
              value={roleSearch}
              onChange={(e) => setRoleSearch(e.target.value)}
              autoCorrect="off"
              autoCapitalize="none"
              spellCheck={false}
              className="pl-9 min-h-[44px] sm:min-h-[38px]"
            />
          </div>
        )}

        <div
          role="tablist"
          aria-label="Roles"
          className="flex gap-2 overflow-x-auto pb-1 scrollbar-hide"
        >
          {visibleRoles.length === 0 && (
            <p className="text-xs text-slate-500 py-2">No role matches “{roleSearch}”.</p>
          )}
          {visibleRoles.map((r) => {
            const isSelected = r.id === selectedRoleId;
            return (
              <button
                key={r.id}
                type="button"
                role="tab"
                aria-selected={isSelected}
                onClick={() => setSelectedRoleId(r.id)}
                className={`shrink-0 min-h-[44px] sm:min-h-[36px] rounded-lg border px-3.5 text-xs sm:text-sm font-semibold transition-colors focus-ring ${
                  isSelected
                    ? "border-[#185ad8] bg-[#185ad8] text-white"
                    : "border-slate-200 bg-white text-slate-600 hover:border-slate-300 hover:text-slate-900"
                }`}
              >
                <span className="flex items-center gap-1.5">
                  {r.isSystem && <Lock className="h-3 w-3" aria-hidden="true" />}
                  <span>{r.name}</span>
                  <span className="text-[10px] opacity-75">T{r.hierarchyLevel ?? (r.isSystem ? 1 : 3)}</span>
                  <span className="text-[11px] opacity-70 tabular-nums">({r._count.users})</span>
                </span>
              </button>
            );
          })}
        </div>

        {/* Module search (plan 2209, R1). Client-side, like the role search above: every module is
            already here from /api/modules. */}
        <div className="relative">
          <Search
            className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400 pointer-events-none"
            aria-hidden="true"
          />
          <Input
            placeholder="Search modules..."
            value={moduleSearch}
            onChange={(e) => setModuleSearch(e.target.value)}
            autoCorrect="off"
            autoCapitalize="none"
            spellCheck={false}
            className="pl-9 min-h-[44px] sm:min-h-[38px]"
            aria-label="Search modules by name"
          />
        </div>

        {selectedRole && (
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pt-2 border-t border-slate-100">
            <div>
              <p className="text-xs font-semibold text-slate-700">Approval Hierarchy Tier (Q3)</p>
              <p className="text-[11px] text-slate-500">
                {HIERARCHY_TIERS.find((t) => t.level === hierarchyLevel)?.hint}
              </p>
            </div>
            <select
              aria-label="Approval Hierarchy Tier"
              value={selectedRole.isSystem ? 1 : hierarchyLevel}
              disabled={readOnly}
              onChange={(e) => setHierarchyLevel(Number(e.target.value))}
              className="min-h-[40px] rounded-lg border border-slate-300 bg-white px-3 text-xs font-semibold text-slate-800 disabled:opacity-50"
            >
              {HIERARCHY_TIERS.map((t) => (
                <option key={t.level} value={t.level}>
                  {t.label}
                </option>
              ))}
            </select>
          </div>
        )}
      </search>

      {selectedRole?.isSystem && (
        <div className="rounded-lg border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-xs text-amber-800">
          <strong>{selectedRole.name}</strong> is a system role. It always holds every permission
          and cannot be edited or deleted — this is what guarantees you can never lock yourself
          out of this screen.
        </div>
      )}

      {moduleFilter.visible && moduleFilter.matched === 0 && (
        <p className="text-xs text-slate-500 py-2">No module matches “{moduleSearch.trim()}”.</p>
      )}

      {/* Permission grid */}
      {groups.map((group) => (
        <div key={group.title} className="space-y-2">
          <p className="text-[11px] font-semibold uppercase tracking-[0.06em] text-slate-500 px-1">
            {group.title}
          </p>
          {orderTree(group.items).map((mod) => {
            const ids = mod.permissions.map((p) => p.id);
            const allOn = ids.length > 0 && ids.every((id) => granted.has(id));
            const sorted = [...mod.permissions].sort(
              (a, b) => ACTION_ORDER.indexOf(a.action) - ACTION_ORDER.indexOf(b.action)
            );
            // An admin-only module is shown, not hidden, so the reader learns WHY the grant
            // is unavailable rather than wondering where the module went.
            const locked = readOnly || !mod.assignable;

            return (
              <Card key={mod.id} className={mod.parentId ? "ml-4 border-l-4 border-l-slate-300" : undefined}>
                <CardContent className="p-3.5">
                  <div className="flex items-start justify-between gap-3 mb-2.5">
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-slate-900">
                        {mod.parentId && (
                          <span className="text-slate-400 mr-1" aria-hidden="true">
                            &#8627;
                          </span>
                        )}
                        {mod.label}
                        {/* Shown only because a sub-module matched the search (plan 2209, Q2a). */}
                        {moduleFilter.contextOnly.has(mod.id) && (
                          <span className="ml-1.5 text-[11px] font-normal text-slate-400">(parent)</span>
                        )}
                        {!mod.assignable && (
                          <span
                            title="Only the system role can hold this module's permissions"
                            className="ml-2 inline-flex items-center gap-1 rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-medium text-slate-500 align-middle"
                          >
                            <Lock className="h-3 w-3" aria-hidden="true" /> Admin only
                          </span>
                        )}
                      </p>
                      {mod.description && (
                        <p className="text-[11px] text-slate-500 mt-0.5">{mod.description}</p>
                      )}
                    </div>
                    {/* Scoped to THIS module only — it must never cascade a parent's ticks
                        onto its children. A grant is one row per module × action; a
                        cascading control would silently write grants nobody chose. */}
                    <button
                      type="button"
                      onClick={() => toggleModule(mod)}
                      disabled={locked}
                      className="shrink-0 min-h-[40px] sm:min-h-[28px] px-2 rounded text-[11px] font-semibold text-slate-600 hover:bg-slate-100 hover:text-slate-900 disabled:opacity-40 focus-ring"
                    >
                      {allOn ? "Clear all" : "Select all"}
                    </button>
                  </div>

                  <div className="flex flex-wrap gap-1.5">
                    {sorted.map((p) => {
                      const on = granted.has(p.id);
                      return (
                        <button
                          key={p.id}
                          type="button"
                          aria-pressed={on}
                          onClick={() => toggle(p.id, mod)}
                          disabled={locked}
                          title={p.key}
                          className={`min-h-[40px] sm:min-h-[30px] rounded-md border px-3 text-xs font-semibold capitalize transition-colors disabled:opacity-50 focus-ring ${
                            on
                              ? "border-green-300 bg-green-50 text-green-800"
                              : "border-slate-200 bg-white text-slate-500 hover:border-slate-300 hover:text-slate-900"
                          }`}
                        >
                          {p.action}
                        </button>
                      );
                    })}
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      ))}

      {/* Actions */}
      <div className="sticky bottom-16 lg:bottom-4 pb-safe flex gap-2 pt-2 bg-slate-50/90 backdrop-blur-xs">
        <Button
          type="button"
          onClick={handleSave}
          disabled={saving || readOnly}
          className="flex-1 min-h-[48px] bg-[#11633e] hover:bg-[#0d4f31] text-white font-semibold"
        >
          <Save className="h-4 w-4 mr-1.5" aria-hidden="true" />
          {saving ? "Saving..." : `Save ${selectedRole?.name || ""}`}
        </Button>
        {canDelete("roles") && selectedRole && !selectedRole.isSystem && (
          <Button
            type="button"
            variant="outline"
            aria-label={`Delete role ${selectedRole.name}`}
            onClick={handleDeleteRole}
            className="min-h-[48px] min-w-[48px] border-red-200 text-red-700 hover:bg-red-50"
          >
            <Trash2 className="h-4 w-4" aria-hidden="true" />
          </Button>
        )}
      </div>

      <p className="flex items-center gap-1.5 text-[11px] text-slate-500 tabular-nums pb-2">
        <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
        <span>
          {granted.size} permission{granted.size === 1 ? "" : "s"} granted across {modules.length}{" "}
          modules.
        </span>
      </p>
    </div>
  );
}
