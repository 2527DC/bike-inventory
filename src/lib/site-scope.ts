import type { CurrentUser } from "@/lib/auth-helpers";

/**
 * Shared site-scoping helpers for Store (`user.storeId`) and Warehouse (`user.warehouseId`) boundaries.
 *
 * Rules:
 * - If `user.warehouseId` is set, the user belongs strictly to that single Warehouse/Showroom (and its parent store).
 * - If `user.storeId` is set (and `warehouseId` is null), the user belongs to that Store and all of its active warehouses.
 * - If both are null (e.g. Administrator), the user has global access across all stores & warehouses.
 */

export interface SiteScope {
  storeId: string | null;
  warehouseId: string | null;
}

export function getUserSiteScope(user: Pick<CurrentUser, "storeId" | "warehouseId">): SiteScope {
  return {
    storeId: user.storeId ?? null,
    warehouseId: user.warehouseId ?? null,
  };
}

export function canAccessStore(scope: SiteScope, targetStoreId: string | null | undefined): boolean {
  if (!scope.storeId) return true;
  if (!targetStoreId) return false;
  return scope.storeId === targetStoreId;
}

export function canAccessWarehouse(
  scope: SiteScope,
  warehouse: { id: string; storeId: string | null | undefined }
): boolean {
  if (scope.warehouseId && warehouse.id !== scope.warehouseId) {
    return false;
  }
  if (scope.storeId && warehouse.storeId !== scope.storeId) {
    return false;
  }
  return true;
}
