"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { LogOut, LayoutDashboard, ChevronRight } from "lucide-react";
import { signOut, useSession } from "next-auth/react";
import { cn } from "@/lib/utils";
import { usePermissions, clearPermissionCache } from "@/lib/use-permissions";
import { moduleIcon } from "@/lib/module-icons";
import { useScrollShadows } from "@/lib/use-scroll-shadows";
import { buildNavTree, showDividerBefore } from "@/lib/nav-tree";
import { ApprovalsNavLink } from "@/components/approvals-badge";

interface AppSidebarProps {
  className?: string;
}

const OPEN_KEY = "bch:sidebar:open";

type ExpandOverrides = Record<string, boolean>;

function readOverrides(): ExpandOverrides {
  try {
    const raw = localStorage.getItem(OPEN_KEY);
    const parsed = raw ? JSON.parse(raw) : null;
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) return {};
    const out: ExpandOverrides = {};
    for (const [k, v] of Object.entries(parsed)) if (typeof v === "boolean") out[k] = v;
    return out;
  } catch {
    return {};
  }
}

function writeOverrides(o: ExpandOverrides) {
  try {
    localStorage.getItem(OPEN_KEY);
    localStorage.setItem(OPEN_KEY, JSON.stringify(o));
  } catch {
    /* storage unavailable */
  }
}

export function AppSidebar({ className }: AppSidebarProps) {
  const pathname = usePathname();
  const { data: session } = useSession();
  const { modules, role, loading } = usePermissions();

  const userName = session?.user?.name || "User";
  const initials = userName
    .split(" ")
    .map((n: string) => n[0])
    .join("")
    .toUpperCase()
    .slice(0, 2);

  const allModuleRoutes = modules
    .map((m) => m.route)
    .filter((r): r is string => Boolean(r));

  function isActive(href: string) {
    if (href === "/") return pathname === "/";
    if (pathname === href) return true;
    if (!pathname.startsWith(href + "/")) return false;
    return !allModuleRoutes.some(
      (other) =>
        other !== href &&
        other.length > href.length &&
        (pathname === other || pathname.startsWith(other + "/"))
    );
  }

  const groups = buildNavTree(modules);
  const [overrides, setOverrides] = useState<ExpandOverrides>(() => readOverrides());

  const expandedKeys = new Set<string>();
  for (const g of groups) {
    for (const node of g.items) {
      const override = overrides[node.key];
      const routeSaysOpen = node.children.some((c) => isActive(c.route!));
      if (override ?? routeSaysOpen) expandedKeys.add(node.key);
    }
  }

  function toggle(key: string) {
    setOverrides((prev) => {
      const next = { ...prev, [key]: !expandedKeys.has(key) };
      writeOverrides(next);
      return next;
    });
  }

  const { ref: navRef, atTop, atBottom, onScroll } = useScrollShadows<HTMLElement>([
    modules.length,
  ]);

  const activeRef = useRef<HTMLAnchorElement | null>(null);
  const didScrollToActive = useRef(false);
  useEffect(() => {
    if (didScrollToActive.current || !activeRef.current) return;
    activeRef.current.scrollIntoView({ block: "nearest" });
    didScrollToActive.current = true;
  }, [modules.length, expandedKeys.size]);

  const linkClass = (active: boolean) =>
    cn(
      "flex items-center gap-2.5 px-3 py-2 min-h-[38px] rounded-lg text-[13px] font-medium transition-colors focus-ring",
      active
        ? "bg-red-700 text-white font-semibold shadow-2xs"
        : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
    );

  return (
    <aside
      className={cn(
        "w-60 h-screen sticky top-0 bg-white border-r border-slate-200 flex-col shrink-0",
        className
      )}
    >
      {/* Stitch Dark-Navy Navigational Brand Anchor (`#0F172A`, `S002 W`) */}
      <div className="flex items-center gap-2.5 px-4 h-14 bg-slate-900 text-white border-b border-slate-800 shrink-0">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/logo.jpg"
          alt="BCH OPS"
          className="h-8 w-8 rounded-md object-cover ring-1 ring-white/15 shrink-0"
        />
        <div className="min-w-0 leading-tight">
          <span className="block text-sm font-bold tracking-tight text-white truncate">
            BCH OPS
          </span>
          <span className="block text-[10px] font-semibold uppercase tracking-[0.08em] text-slate-400 truncate">
            Operations Core
          </span>
        </div>
      </div>

      <div className="relative flex-1 min-h-0">
        {!atTop && (
          <div className="pointer-events-none absolute inset-x-0 top-0 z-10 h-5 bg-gradient-to-b from-white to-transparent" />
        )}

        <nav
          ref={navRef}
          onScroll={onScroll}
          aria-label="Primary navigation"
          className="h-full overflow-y-auto overscroll-contain scrollbar-thin py-3 px-2.5"
        >
          {loading && (
            <div className="space-y-2 px-1 py-2">
              {Array.from({ length: 6 }).map((_, i) => (
                <div key={i} className="h-8 rounded-lg bg-slate-100 animate-pulse" />
              ))}
            </div>
          )}

          {!loading && groups.length === 0 && (
            <p className="px-3 py-4 text-xs text-slate-400">
              No modules assigned. Ask an admin to grant your role access.
            </p>
          )}

          {!loading && <ApprovalsNavLink className="mb-1.5" />}

          {groups.map((group) => (
            <div key={group.title} className="mt-4 first:mt-0">
              <p className="px-3 mb-1 text-[10px] font-bold uppercase tracking-[0.08em] text-slate-400">
                {group.title}
              </p>
              <div className="space-y-0.5">
                {group.items.map((item) => {
                  const Icon = moduleIcon(item.icon) ?? LayoutDashboard;
                  const hasChildren = item.children.length > 0;
                  const expanded = hasChildren && expandedKeys.has(item.key);
                  const selfActive = !!item.route && isActive(item.route);
                  const activeChild = item.children.find((c) => isActive(c.route!));

                  const label = (
                    <>
                      <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                      <span className="truncate">{item.label}</span>
                    </>
                  );

                  const chevron = (
                    <ChevronRight
                      aria-hidden="true"
                      className={cn("h-3.5 w-3.5 shrink-0 transition-transform", expanded && "rotate-90")}
                    />
                  );

                  return (
                    <div key={item.key}>
                      {!item.route && hasChildren ? (
                        <button
                          type="button"
                          onClick={() => toggle(item.key)}
                          aria-expanded={expanded}
                          aria-controls={`nav-${item.key}`}
                          className={cn(
                            linkClass(false),
                            "w-full text-left cursor-pointer",
                            activeChild && !expanded && "text-slate-900 font-semibold bg-slate-50"
                          )}
                        >
                          {label}
                          <span className="ml-auto text-slate-400">{chevron}</span>
                        </button>
                      ) : (
                        <div className="flex items-center gap-0.5">
                          <Link
                            ref={selfActive && !activeChild ? activeRef : undefined}
                            href={item.route!}
                            aria-current={selfActive ? "page" : undefined}
                            className={cn(linkClass(selfActive), "flex-1 min-w-0")}
                          >
                            {label}
                          </Link>

                          {hasChildren && (
                            <button
                              type="button"
                              onClick={() => toggle(item.key)}
                              aria-expanded={expanded}
                              aria-controls={`nav-${item.key}`}
                              aria-label={`${expanded ? "Collapse" : "Expand"} ${item.label}`}
                              className="shrink-0 w-7 h-8 flex items-center justify-center rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-900 transition-colors cursor-pointer focus-ring"
                            >
                              {chevron}
                            </button>
                          )}
                        </div>
                      )}

                      {expanded && (
                        <div
                          id={`nav-${item.key}`}
                          role="group"
                          className="mt-0.5 ml-3.5 space-y-0.5 border-l border-slate-200 pl-2"
                        >
                          {item.children.map((child, i) => {
                            const ChildIcon = moduleIcon(child.icon) ?? LayoutDashboard;
                            const childActive = isActive(child.route!);
                            return (
                              <div key={child.key}>
                                {showDividerBefore(item.children, i) && (
                                  <div role="separator" className="my-1.5 mx-2 border-t border-slate-200" />
                                )}
                                <Link
                                  ref={childActive ? activeRef : undefined}
                                  href={child.route!}
                                  aria-current={childActive ? "page" : undefined}
                                  className={linkClass(childActive)}
                                >
                                  <ChildIcon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                                  <span className="truncate">{child.label}</span>
                                </Link>
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          ))}
        </nav>

        {!atBottom && (
          <div className="pointer-events-none absolute inset-x-0 bottom-0 z-10 h-5 bg-gradient-to-t from-white to-transparent" />
        )}
      </div>

      <div className="border-t border-slate-200 bg-slate-50/70 px-3.5 py-2.5 shrink-0">
        <div className="flex items-center gap-2.5">
          <Link
            href="/profile"
            title="Profile and notifications"
            className="flex flex-1 min-w-0 items-center gap-2.5 rounded-lg -m-1 p-1 hover:bg-slate-100 focus-ring"
          >
            <div className="h-8 w-8 rounded-full bg-red-700 text-white flex items-center justify-center shrink-0">
              <span className="text-[11px] font-bold">{initials}</span>
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-xs font-semibold text-slate-900 truncate">{userName}</p>
              <p className="text-[11px] text-slate-500 truncate">{role?.name || "Operator"}</p>
            </div>
          </Link>
          <button
            type="button"
            onClick={() => {
              clearPermissionCache();
              signOut({ callbackUrl: "/login" });
            }}
            className="h-8 w-8 inline-flex items-center justify-center rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 transition-colors cursor-pointer focus-ring"
            title="Sign out"
            aria-label="Sign out"
          >
            <LogOut className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      </div>
    </aside>
  );
}
