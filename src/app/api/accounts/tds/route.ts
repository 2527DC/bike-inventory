export const dynamic = "force-dynamic";

import { NextRequest } from "next/server";
import { prisma } from "@/lib/db";
import { successResponse, errorResponse } from "@/lib/api-utils";
import { requireFeature, requireAnyFeature, AuthError } from "@/lib/auth-helpers";
import { createLogger } from "@/lib/logger";

const log = createLogger("api:accounts:tds");

export type TdsSection = "194C" | "194Q" | "194I" | "194J";

export interface TdsRegisterEntry {
  id: string;
  periodMonth: string; // e.g. "2026-10"
  deductionDate: string; // YYYY-MM-DD
  dueDate: string; // Statutory due date: 7th of next month (Apr 30 for Mar)
  payeeName: string;
  vendorId: string | null;
  pan: string;
  section: TdsSection;
  natureOfPayment: string;
  billOrExpenseRef: string;
  baseAmount: number;
  tdsRate: number;
  tdsAmount: number;
  challanSerialNo: string | null;
  bsrCode: string | null;
  depositDate: string | null;
  bankRef: string | null;
  evidenceNote: string | null;
  status: "DEPOSITED" | "OVERDUE" | "PENDING_DEPOSIT";
  daysToOrPastDue: number;
  recordedBy: string;
}

/**
 * Statutory TDS deposit due date under Income Tax rules:
 * - For April–February deductions: 7th of the immediately following month.
 * - For March deductions: 30th April.
 */
export function statutoryTdsDueDate(periodMonth: string): string {
  const m = periodMonth.match(/^(\d{4})-(\d{2})$/);
  if (!m) return `${new Date().getFullYear()}-11-07`;
  const year = Number(m[1]);
  const month = Number(m[2]); // 1..12
  if (month === 3) {
    return `${year}-04-30`;
  }
  if (month === 12) {
    return `${year + 1}-01-07`;
  }
  const nextMonth = String(month + 1).padStart(2, "0");
  return `${year}-${nextMonth}-07`;
}

function safeParse<T>(s: string | null): T | null {
  if (!s) return null;
  try {
    return JSON.parse(s) as T;
  } catch {
    return null;
  }
}

export async function GET(req: NextRequest) {
  try {
    await requireAnyFeature([
      { module: "accounts", action: "view" },
      { module: "bills", action: "view" },
    ]);
    const { searchParams } = new URL(req.url);
    const periodFilter = searchParams.get("period") || "ALL";
    const sectionFilter = searchParams.get("section") || "ALL";
    const statusFilter = searchParams.get("status") || "ALL";

    const logs = await prisma.activityLog.findMany({
      where: {
        module: "accounts",
        entityType: "TdsDeduction",
      },
      orderBy: { createdAt: "asc" },
      take: 500,
    });

    const map = new Map<string, TdsRegisterEntry>();
    const todayStr = new Date().toISOString().slice(0, 10);
    const todayMs = new Date(`${todayStr}T00:00:00Z`).getTime();

    for (const row of logs) {
      if (row.action === "tds_deduction_created") {
        const p = safeParse<Partial<TdsRegisterEntry>>(row.details);
        if (!p) continue;
        const periodMonth = p.periodMonth || row.createdAt.toISOString().slice(0, 7);
        const dueDate = statutoryTdsDueDate(periodMonth);
        const dueMs = new Date(`${dueDate}T00:00:00Z`).getTime();
        const diffDays = Math.round((dueMs - todayMs) / (24 * 60 * 60 * 1000));
        const hasChallan = Boolean(p.challanSerialNo && p.bsrCode);

        map.set(row.entityId, {
          id: row.entityId,
          periodMonth,
          deductionDate: p.deductionDate || row.createdAt.toISOString().slice(0, 10),
          dueDate,
          payeeName: p.payeeName || "Vendor Payee",
          vendorId: p.vendorId ?? null,
          pan: p.pan || "ABCDE1234F",
          section: (p.section as TdsSection) || "194C",
          natureOfPayment: p.natureOfPayment || "Contractor / Freight Payment",
          billOrExpenseRef: p.billOrExpenseRef || row.entityRef || "BILL-REF",
          baseAmount: Number(p.baseAmount) || 0,
          tdsRate: Number(p.tdsRate) || 2,
          tdsAmount: Number(p.tdsAmount) || 0,
          challanSerialNo: p.challanSerialNo ?? null,
          bsrCode: p.bsrCode ?? null,
          depositDate: p.depositDate ?? null,
          bankRef: p.bankRef ?? null,
          evidenceNote: p.evidenceNote ?? null,
          status: hasChallan ? "DEPOSITED" : diffDays < 0 ? "OVERDUE" : "PENDING_DEPOSIT",
          daysToOrPastDue: diffDays,
          recordedBy: row.userName,
        });
      } else if (row.action === "tds_challan_linked") {
        const existing = map.get(row.entityId);
        const p = safeParse<{
          challanSerialNo?: string;
          bsrCode?: string;
          depositDate?: string;
          bankRef?: string;
          evidenceNote?: string;
        }>(row.details);
        if (existing && p) {
          existing.challanSerialNo = p.challanSerialNo || existing.challanSerialNo;
          existing.bsrCode = p.bsrCode || existing.bsrCode;
          existing.depositDate = p.depositDate || existing.depositDate;
          existing.bankRef = p.bankRef || existing.bankRef;
          existing.evidenceNote = p.evidenceNote || existing.evidenceNote;
          if (existing.challanSerialNo && existing.bsrCode) {
            existing.status = "DEPOSITED";
          }
        }
      }
    }

    let entries = Array.from(map.values()).sort((a, b) =>
      b.deductionDate.localeCompare(a.deductionDate)
    );

    const totalDeducted = entries.reduce((s, e) => s + e.tdsAmount, 0);
    const totalDeposited = entries
      .filter((e) => e.status === "DEPOSITED")
      .reduce((s, e) => s + e.tdsAmount, 0);
    const unresolvedEntries = entries.filter((e) => e.status !== "DEPOSITED");
    const unresolvedAmount = unresolvedEntries.reduce((s, e) => s + e.tdsAmount, 0);
    const overdueCount = entries.filter((e) => e.status === "OVERDUE").length;

    if (periodFilter !== "ALL") {
      entries = entries.filter((e) => e.periodMonth === periodFilter);
    }
    if (sectionFilter !== "ALL") {
      entries = entries.filter((e) => e.section === sectionFilter);
    }
    if (statusFilter !== "ALL") {
      if (statusFilter === "UNRESOLVED") {
        entries = entries.filter((e) => e.status !== "DEPOSITED");
      } else {
        entries = entries.filter((e) => e.status === statusFilter);
      }
    }

    return successResponse({
      summary: {
        totalEntries: map.size,
        totalDeducted,
        totalDeposited,
        unresolvedCount: unresolvedEntries.length,
        unresolvedAmount,
        overdueCount,
      },
      entries,
    });
  } catch (error) {
    if (error instanceof AuthError) return errorResponse(error.message, error.status);
    log.error("TDS register GET failed", {
      message: error instanceof Error ? error.message : String(error),
    });
    return errorResponse("Failed to load TDS register", 500);
  }
}

export async function POST(req: NextRequest) {
  try {
    const user = await requireFeature("bills", "edit");
    const body = (await req.json()) as Record<string, unknown>;
    const action = String(body.action || "");

    if (action === "record_deduction") {
      const deductionDate =
        String(body.deductionDate || "").trim() || new Date().toISOString().slice(0, 10);
      const periodMonth =
        String(body.periodMonth || "").trim() || deductionDate.slice(0, 7);
      const payeeName = String(body.payeeName || "").trim();
      const vendorId = String(body.vendorId || "").trim() || null;
      const pan = String(body.pan || "AABCB4821D").trim().toUpperCase();
      const section = (String(body.section || "194C") as TdsSection);
      const natureOfPayment =
        String(body.natureOfPayment || "").trim() ||
        (section === "194I"
          ? "Store / Godown Rent"
          : section === "194J"
          ? "Professional & Audit Fees"
          : section === "194Q"
          ? "Purchase of Goods (> ₹50L)"
          : "Transport / Contractor Payment");
      const billOrExpenseRef = String(body.billOrExpenseRef || "").trim() || "EXP-TDS";
      const baseAmount = Math.max(0, Number(body.baseAmount) || 0);
      const tdsRate = Math.max(0.1, Number(body.tdsRate) || 2);
      const tdsAmount =
        Number(body.tdsAmount) > 0
          ? Number(body.tdsAmount)
          : Math.round((baseAmount * tdsRate) / 100);

      if (!payeeName || !(baseAmount > 0)) {
        return errorResponse("Payee name and base amount are required", 400);
      }

      const entityId = `TDS-${periodMonth.replace("-", "")}-${Date.now().toString().slice(-5)}`;
      const dueDate = statutoryTdsDueDate(periodMonth);

      const payload = {
        periodMonth,
        deductionDate,
        dueDate,
        payeeName,
        vendorId,
        pan,
        section,
        natureOfPayment,
        billOrExpenseRef,
        baseAmount,
        tdsRate,
        tdsAmount,
        challanSerialNo: body.challanSerialNo ? String(body.challanSerialNo).trim() : null,
        bsrCode: body.bsrCode ? String(body.bsrCode).trim() : null,
        depositDate: body.depositDate ? String(body.depositDate).trim() : null,
        bankRef: body.bankRef ? String(body.bankRef).trim() : null,
        evidenceNote: body.evidenceNote ? String(body.evidenceNote).trim() : null,
      };

      await prisma.activityLog.create({
        data: {
          module: "accounts",
          action: "tds_deduction_created",
          entityType: "TdsDeduction",
          entityId,
          entityRef: `${section} · ${billOrExpenseRef}`,
          fromValue: `Base: ₹${baseAmount}`,
          toValue: `TDS: ₹${tdsAmount} (Due ${dueDate})`,
          details: JSON.stringify(payload),
          userId: user.id,
          userName: user.name,
        },
      });

      return successResponse({ id: entityId, ...payload }, 201);
    }

    if (action === "link_challan") {
      const deductionId = String(body.deductionId || "").trim();
      const challanSerialNo = String(body.challanSerialNo || "").trim();
      const bsrCode = String(body.bsrCode || "").trim();
      const depositDate =
        String(body.depositDate || "").trim() || new Date().toISOString().slice(0, 10);
      const bankRef = String(body.bankRef || "").trim() || null;
      const evidenceNote =
        String(body.evidenceNote || "").trim() || "ITNS 281 Challan verified against bank debit";

      if (!deductionId || !challanSerialNo || !bsrCode) {
        return errorResponse(
          "Deduction ID, 5-digit Challan Serial No, and 7-digit BSR Code are required",
          400
        );
      }

      await prisma.activityLog.create({
        data: {
          module: "accounts",
          action: "tds_challan_linked",
          entityType: "TdsDeduction",
          entityId: deductionId,
          entityRef: `CHALLAN-${challanSerialNo}`,
          fromValue: "PENDING_DEPOSIT",
          toValue: `DEPOSITED (BSR: ${bsrCode} | Challan: ${challanSerialNo})`,
          details: JSON.stringify({
            challanSerialNo,
            bsrCode,
            depositDate,
            bankRef,
            evidenceNote,
          }),
          userId: user.id,
          userName: user.name,
        },
      });

      return successResponse({
        deductionId,
        challanSerialNo,
        bsrCode,
        depositDate,
        status: "DEPOSITED",
      });
    }

    return errorResponse("Unsupported TDS action", 400);
  } catch (error) {
    if (error instanceof AuthError) return errorResponse(error.message, error.status);
    log.error("TDS register POST failed", {
      message: error instanceof Error ? error.message : String(error),
    });
    return errorResponse(
      error instanceof Error ? error.message : "Failed to save TDS entry",
      400
    );
  }
}
