import type { Role } from "@prisma/client";

export const CATALOG_ROLES: readonly Role[] = [
  "WORKER",
  "SUPERVISOR",
  "ADMIN",
  "SUPER_ADMIN",
];

export const OPERATIONS_ROLES: readonly Role[] = [
  "SUPERVISOR",
  "ADMIN",
  "SUPER_ADMIN",
];

export const ADMIN_ROLES: readonly Role[] = ["ADMIN", "SUPER_ADMIN"];

export const OWNER_ROLES: readonly Role[] = ["SUPER_ADMIN"];

export function hasAnyRole(role: Role, allowed: readonly Role[]): boolean {
  return allowed.includes(role);
}

export function canManageCatalog(role: Role): boolean {
  return hasAnyRole(role, CATALOG_ROLES);
}

export function canManageOperations(role: Role): boolean {
  return hasAnyRole(role, OPERATIONS_ROLES);
}

export function canManageAdmin(role: Role): boolean {
  return hasAnyRole(role, ADMIN_ROLES);
}

export function isOwner(role: Role): boolean {
  return hasAnyRole(role, OWNER_ROLES);
}
