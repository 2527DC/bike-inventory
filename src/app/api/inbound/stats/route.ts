export const dynamic = "force-dynamic";

import { prisma } from "@/lib/db";
import { successResponse, errorResponse } from "@/lib/api-utils";
import { requireFeature, AuthError } from "@/lib/auth-helpers";
import { INBOUND_NOT_APPROVED_WHERE, inboundQuickFilterWhere, inboundWeekEnd } from "@/lib/inbound/filters";

export async function GET() {
  try {
    await requireFeature("inbound", "view");

    const now = new Date();
    const weekEnd = inboundWeekEnd(now);
    const weekStart = new Date(now);
    weekStart.setDate(now.getDate() - 7);

    const [
      inTransit,
      arrivingThisWeek,
      preBookingsWaiting,
      deliveredThisMonth,
      notApprovedCount,
      labelsReadyCount,
      partialCount,
      zohoPushErrorCount,
      completedThisWeek,
    ] = await Promise.all([
      prisma.inboundShipment.aggregate({
        where: { status: "IN_TRANSIT" },
        _sum: { totalItems: true },
        _count: true,
      }),
      prisma.inboundShipment.aggregate({
        where: {
          status: "IN_TRANSIT",
          expectedDeliveryDate: { lte: weekEnd },
        },
        _sum: { totalItems: true },
        _count: true,
      }),
      prisma.preBooking.count({
        where: { status: "WAITING" },
      }),
      prisma.inboundShipment.count({
        where: {
          status: "DELIVERED",
          deliveredAt: { gte: new Date(now.getFullYear(), now.getMonth(), 1) },
        },
      }),
      prisma.inboundShipment.count({ where: INBOUND_NOT_APPROVED_WHERE }),
      prisma.inboundShipment.count({ where: inboundQuickFilterWhere("labels_ready", now) }),
      prisma.inboundShipment.count({ where: { status: "PARTIALLY_DELIVERED" } }),
      prisma.inboundShipment.count({ where: { zohoPushStatus: { in: ["FAILED", "NOT_CONNECTED"] } } }),
      prisma.inboundShipment.count({
        where: { status: "DELIVERED", deliveredAt: { gte: weekStart } },
      }),
    ]);

    return successResponse({
      inTransit: {
        shipments: inTransit._count,
        items: inTransit._sum.totalItems || 0,
      },
      arrivingThisWeek: {
        shipments: arrivingThisWeek._count,
        items: arrivingThisWeek._sum.totalItems || 0,
      },
      preBookingsWaiting,
      deliveredThisMonth,
      notApprovedCount,
      labelsReadyCount,
      partialCount,
      zohoPushErrorCount,
      completedThisWeek,
    });
  } catch (error) {
    if (error instanceof AuthError) return errorResponse(error.message, error.status);
    return errorResponse(error instanceof Error ? error.message : "Failed", 500);
  }
}
