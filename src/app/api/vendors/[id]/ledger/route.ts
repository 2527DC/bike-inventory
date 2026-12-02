export const dynamic = "force-dynamic";

import { NextRequest } from "next/server";
import { prisma } from "@/lib/db";
import { successResponse, errorResponse } from "@/lib/api-utils";
import { requireFeature, AuthError } from "@/lib/auth-helpers";

export async function GET(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    await requireFeature("vendors", "view");
    const { id } = await params;
    const billedToParam = req.nextUrl.searchParams.get("billedTo");
    const billedTo = billedToParam === "HUB" || billedToParam === "CENTRE" ? billedToParam : null;

    const vendor = await prisma.vendor.findUnique({
      where: { id },
      select: { id: true, name: true, code: true, openingBalance: true },
    });
    if (!vendor) return errorResponse("Vendor not found", 404);

    // Fetch all bills, payments, credit notes, and debit notes for this vendor
    const [bills, payments, credits, debitNotes] = await Promise.all([
      prisma.vendorBill.findMany({
        where: { vendorId: id, ...(billedTo ? { billedTo } : {}) },
        orderBy: { billDate: "asc" },
        take: 500,
        select: {
          id: true, billNo: true, billDate: true, amount: true,
          paidAmount: true, status: true, dueDate: true, billedTo: true,
        },
      }),
      prisma.vendorPayment.findMany({
        where: {
          vendorId: id,
          ...(billedTo ? { bill: { billedTo } } : {}),
        },
        orderBy: { paymentDate: "asc" },
        take: 500,
        select: {
          id: true, amount: true, paymentDate: true, paymentMode: true,
          referenceNo: true, notes: true, cdDiscountAmount: true,
          bill: { select: { billNo: true, billedTo: true } },
        },
      }),
      prisma.vendorCredit.findMany({
        where: { vendorId: id },
        orderBy: { creditDate: "asc" },
        take: 200,
      }),
      prisma.brandLedgerEntry.findMany({
        where: { vendorId: id, type: "DEBIT_NOTE" },
        orderBy: { entryDate: "asc" },
        take: 200,
      }),
    ]);

    // Merge into a single timeline sorted by date asc
    type LedgerEntry = {
      id: string;
      date: string;
      type: "BILL" | "PAYMENT" | "CREDIT_NOTE" | "DEBIT_NOTE";
      description: string;
      debit: number;  // bill / debit note amount
      credit: number; // payment / credit note amount
      reference: string;
      status?: string;
    };

    const entries: LedgerEntry[] = [];

    for (const bill of bills) {
      entries.push({
        id: bill.id,
        date: bill.billDate.toISOString(),
        type: "BILL",
        description: `Bill ${bill.billNo} (${bill.billedTo === "CENTRE" ? "BCC" : "BCH"})`,
        debit: bill.amount,
        credit: 0,
        reference: bill.billNo,
        status: bill.status,
      });
    }

    for (const payment of payments) {
      entries.push({
        id: payment.id,
        date: payment.paymentDate.toISOString(),
        type: "PAYMENT",
        description: `Payment${payment.bill ? ` for ${payment.bill.billNo} (${payment.bill.billedTo === "CENTRE" ? "BCC" : "BCH"})` : ""} via ${payment.paymentMode}`,
        debit: 0,
        credit: payment.amount + payment.cdDiscountAmount,
        reference: payment.referenceNo || payment.paymentMode,
      });
    }

    if (!billedTo) {
      for (const cn of credits) {
        entries.push({
          id: cn.id,
          date: cn.creditDate.toISOString(),
          type: "CREDIT_NOTE",
          description: `Credit Note ${cn.creditNoteNo}${cn.reason ? ` — ${cn.reason}` : ""}`,
          debit: 0,
          credit: cn.amount,
          reference: cn.creditNoteNo,
        });
      }
      for (const dn of debitNotes) {
        entries.push({
          id: dn.id,
          date: dn.entryDate.toISOString(),
          type: "DEBIT_NOTE",
          description: `Debit Note ${dn.ref || ""}${dn.note ? ` — ${dn.note}` : ""}`,
          debit: dn.amount,
          credit: 0,
          reference: dn.ref || "DEBIT_NOTE",
        });
      }
    }

    // Sort by date ascending (chronological from opening balance)
    entries.sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());

    // Calculate running balance (from opening balance forward when viewing ALL, or 0 for entity-scoped slice)
    const effectiveOpening = billedTo ? 0 : vendor.openingBalance;
    let runningBalance = effectiveOpening;
    const withBalance = entries.map((entry) => {
      runningBalance += entry.debit - entry.credit;
      return { ...entry, balance: runningBalance };
    });

    // Summary
    const totalDebitNotes = billedTo ? 0 : debitNotes.reduce((s, d) => s + d.amount, 0);
    const totalCreditNotes = billedTo ? 0 : credits.reduce((s, c) => s + c.amount, 0);
    const totalBills = bills.reduce((s, b) => s + b.amount, 0) + totalDebitNotes;
    const totalPayments = payments.reduce((s, p) => s + p.amount + p.cdDiscountAmount, 0) + totalCreditNotes;
    const currentBalance = effectiveOpening + totalBills - totalPayments;

    return successResponse({
      vendor: { id: vendor.id, name: vendor.name, code: vendor.code },
      openingBalance: effectiveOpening,
      totalBills,
      totalPayments,
      currentBalance,
      entries: withBalance.slice(-20),
      totalEntries: withBalance.length,
    });
  } catch (error) {
    if (error instanceof AuthError) return errorResponse(error.message, error.status);
    return errorResponse(error instanceof Error ? error.message : "Failed to fetch ledger", 500);
  }
}
