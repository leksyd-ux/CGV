import type {
  AdminAuditRow,
  AdminIncident,
  AdminOrderDetail,
  AdminOrderListInput,
  AdminOrderListResult,
} from "@/server/db/admin-operations-repository";
import {
  createFoodIncident,
  findAdminOrderById,
  listAdminOrders,
  listFoodIncidents,
  listRecentAuditLogs,
} from "@/server/db/admin-operations-repository";

export async function getAdminOrders(
  input: AdminOrderListInput,
): Promise<AdminOrderListResult> {
  return listAdminOrders(input);
}

export async function getAdminOrder(
  orderId: string,
): Promise<AdminOrderDetail | null> {
  return findAdminOrderById(orderId);
}

export async function getRecentAuditLogs(): Promise<AdminAuditRow[]> {
  return listRecentAuditLogs();
}

export async function getFoodIncidents(): Promise<AdminIncident[]> {
  return listFoodIncidents();
}

export async function recordFoodIncident(
  input: { occurredAt: Date; description: string; actionTaken: string },
  actorId: string,
): Promise<{ id: string }> {
  return createFoodIncident(input, actorId);
}
