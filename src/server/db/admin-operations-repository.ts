import type { OrderStatus } from "@prisma/client";
import { writeAudit } from "@/server/audit/write";
import { db } from "@/server/db/client";

export type AdminOrderRow = {
  id: string;
  orderNumber: string;
  status: OrderStatus;
  totalKobo: number;
  createdAt: Date;
  paymentMethod: string | null;
  customerName: string | null;
  customerPhone: string | null;
  hasCooked: boolean;
  hasPantry: boolean;
};

export type AdminOrderListInput = {
  status?: OrderStatus;
  search?: string;
  range?: { start: Date; end: Date };
  page?: number;
  limit?: number;
};

export type AdminOrderListResult = {
  orders: AdminOrderRow[];
  total: number;
  page: number;
  pageSize: number;
};

export async function listAdminOrders(
  input: AdminOrderListInput = {},
): Promise<AdminOrderListResult> {
  const pageSize = Math.min(Math.max(input.limit ?? 25, 1), 100);
  const page = Math.max(input.page ?? 1, 1);
  const search = input.search?.trim();

  const where = {
    ...(input.status ? { status: input.status } : {}),
    ...(input.range
      ? { createdAt: { gte: input.range.start, lt: input.range.end } }
      : {}),
    ...(search
      ? {
          OR: [
            { orderNumber: { contains: search, mode: "insensitive" as const } },
            { user: { phone: { contains: search } } },
            { user: { name: { contains: search, mode: "insensitive" as const } } },
          ],
        }
      : {}),
  };

  const [orders, total] = await Promise.all([
    db.order.findMany({
      where,
      select: {
        id: true,
        orderNumber: true,
        status: true,
        totalKobo: true,
        createdAt: true,
        payment: { select: { method: true } },
        user: { select: { name: true, phone: true } },
        subOrders: { select: { type: true } },
      },
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * pageSize,
      take: pageSize,
    }),
    db.order.count({ where }),
  ]);

  return {
    orders: orders.map((order) => ({
      id: order.id,
      orderNumber: order.orderNumber,
      status: order.status,
      totalKobo: order.totalKobo,
      createdAt: order.createdAt,
      paymentMethod: order.payment?.method ?? null,
      customerName: order.user.name,
      customerPhone: order.user.phone,
      hasCooked: order.subOrders.some((subOrder) => subOrder.type === "COOKED"),
      hasPantry: order.subOrders.some((subOrder) => subOrder.type === "PANTRY"),
    })),
    total,
    page,
    pageSize,
  };
}

export type AdminOrderDetail = {
  id: string;
  orderNumber: string;
  status: OrderStatus;
  subtotalKobo: number;
  deliveryFeeKobo: number;
  totalKobo: number;
  holdExpiresAt: Date | null;
  requiresFraudReview: boolean;
  createdAt: Date;
  customerName: string | null;
  customerEmail: string | null;
  customerPhone: string | null;
  address: {
    label: string;
    area: string;
    areaName: string | null;
    street: string;
    landmark: string | null;
    phone: string;
    zoneName: string;
  };
  payment: {
    method: string;
    status: string;
    amountKobo: number;
    reference: string | null;
    verifiedAt: Date | null;
  } | null;
  subOrders: Array<{
    id: string;
    type: string;
    status: string;
    scheduledDate: Date | null;
    subtotalKobo: number;
    notes: string | null;
    windowLabel: string | null;
    windowStart: string | null;
    windowEnd: string | null;
    items: Array<{
      id: string;
      name: string;
      quantity: number;
      unitPriceKobo: number;
      lineTotalKobo: number;
    }>;
  }>;
};

export async function findAdminOrderById(
  orderId: string,
): Promise<AdminOrderDetail | null> {
  const order = await db.order.findUnique({
    where: { id: orderId },
    select: {
      id: true,
      orderNumber: true,
      status: true,
      subtotalKobo: true,
      deliveryFeeKobo: true,
      totalKobo: true,
      holdExpiresAt: true,
      requiresFraudReview: true,
      createdAt: true,
      user: { select: { name: true, email: true, phone: true } },
      address: {
        select: {
          label: true,
          area: true,
          street: true,
          landmark: true,
          phone: true,
          zone: { select: { name: true } },
          deliveryArea: { select: { name: true } },
        },
      },
      payment: {
        select: {
          method: true,
          status: true,
          amountKobo: true,
          flutterwaveTxRef: true,
          verifiedAt: true,
        },
      },
      subOrders: {
        select: {
          id: true,
          type: true,
          status: true,
          scheduledDate: true,
          subtotalKobo: true,
          notes: true,
          window: {
            select: { label: true, startTime: true, endTime: true },
          },
          items: {
            select: {
              id: true,
              quantity: true,
              unitPriceKobo: true,
              lineTotalKobo: true,
              dish: { select: { name: true } },
              product: { select: { name: true } },
              portion: { select: { label: true } },
            },
          },
        },
        orderBy: { createdAt: "asc" },
      },
    },
  });

  if (!order) return null;

  return {
    id: order.id,
    orderNumber: order.orderNumber,
    status: order.status,
    subtotalKobo: order.subtotalKobo,
    deliveryFeeKobo: order.deliveryFeeKobo,
    totalKobo: order.totalKobo,
    holdExpiresAt: order.holdExpiresAt,
    requiresFraudReview: order.requiresFraudReview,
    createdAt: order.createdAt,
    customerName: order.user.name,
    customerEmail: order.user.email,
    customerPhone: order.user.phone,
    address: {
      label: order.address.label,
      area: order.address.area,
      areaName: order.address.deliveryArea?.name ?? null,
      street: order.address.street,
      landmark: order.address.landmark,
      phone: order.address.phone,
      zoneName: order.address.zone.name,
    },
    payment: order.payment
      ? {
          method: order.payment.method,
          status: order.payment.status,
          amountKobo: order.payment.amountKobo,
          reference: order.payment.flutterwaveTxRef,
          verifiedAt: order.payment.verifiedAt,
        }
      : null,
    subOrders: order.subOrders.map((subOrder) => ({
      id: subOrder.id,
      type: subOrder.type,
      status: subOrder.status,
      scheduledDate: subOrder.scheduledDate,
      subtotalKobo: subOrder.subtotalKobo,
      notes: subOrder.notes,
      windowLabel: subOrder.window?.label ?? null,
      windowStart: subOrder.window
        ? subOrder.window.startTime.toISOString().slice(11, 16)
        : null,
      windowEnd: subOrder.window
        ? subOrder.window.endTime.toISOString().slice(11, 16)
        : null,
      items: subOrder.items.map((item) => ({
        id: item.id,
        name:
          item.dish?.name ??
          item.product?.name ??
          "Removed item",
        quantity: item.quantity,
        unitPriceKobo: item.unitPriceKobo,
        lineTotalKobo: item.lineTotalKobo,
      })),
    })),
  };
}

export type AdminAuditRow = {
  id: string;
  actorType: string;
  actorName: string | null;
  action: string;
  targetType: string;
  targetId: string;
  createdAt: Date;
};

export async function listRecentAuditLogs(
  limit = 50,
): Promise<AdminAuditRow[]> {
  const logs = await db.auditLog.findMany({
    select: {
      id: true,
      actorType: true,
      action: true,
      targetType: true,
      targetId: true,
      createdAt: true,
      actor: { select: { name: true } },
    },
    orderBy: { createdAt: "desc" },
    take: limit,
  });

  return logs.map((log) => ({
    id: log.id,
    actorType: log.actorType,
    actorName: log.actor?.name ?? null,
    action: log.action,
    targetType: log.targetType,
    targetId: log.targetId,
    createdAt: log.createdAt,
  }));
}

export type AdminIncident = {
  id: string;
  occurredAt: Date;
  description: string;
  actionTaken: string;
  createdAt: Date;
  reportedByName: string | null;
};

export async function listFoodIncidents(limit = 50): Promise<AdminIncident[]> {
  const incidents = await db.foodIncident.findMany({
    select: {
      id: true,
      occurredAt: true,
      description: true,
      actionTaken: true,
      createdAt: true,
      reportedBy: { select: { name: true } },
    },
    orderBy: { occurredAt: "desc" },
    take: limit,
  });

  return incidents.map((incident) => ({
    id: incident.id,
    occurredAt: incident.occurredAt,
    description: incident.description,
    actionTaken: incident.actionTaken,
    createdAt: incident.createdAt,
    reportedByName: incident.reportedBy.name,
  }));
}

export async function createFoodIncident(
  input: { occurredAt: Date; description: string; actionTaken: string },
  actorId: string,
): Promise<{ id: string }> {
  return db.$transaction(async (tx) => {
    const incident = await tx.foodIncident.create({
      data: {
        reportedById: actorId,
        occurredAt: input.occurredAt,
        description: input.description,
        actionTaken: input.actionTaken,
      },
      select: { id: true },
    });

    await writeAudit(
      {
        actorType: "USER",
        actorId,
        action: "INCIDENT_RECORDED",
        targetType: "FoodIncident",
        targetId: incident.id,
        after: { occurredAt: input.occurredAt.toISOString().slice(0, 10) },
      },
      tx,
    );

    return incident;
  });
}
