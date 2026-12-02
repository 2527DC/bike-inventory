export const dynamic = "force-dynamic";

import { NextRequest } from "next/server";
import { prisma } from "@/lib/db";
import { successResponse, errorResponse } from "@/lib/api-utils";
import { requireFeature, AuthError } from "@/lib/auth-helpers";
import { logActivity } from "@/lib/activity-log";
import { createLogger } from "@/lib/logger";

const log = createLogger("api:zoho:credit-notes");

export interface ImportedCreditDebitNote {
  id: string;
  zohoSourceId: string;
  noteNumber: string;
  noteType: "CREDIT_NOTE" | "DEBIT_NOTE";
  partyType: "VENDOR" | "CUSTOMER";
  vendorId: string;
  vendorName: string;
  vendorCode: string;
  customerName: string | null;
  amount: number;
  noteDate: string;
  reason: string | null;
  linkedGapId: string | null;
  matchStatus: string;
}

export interface ExpectedBrandCreditItem {
  id: string;
  number: number;
  vendorId: string;
  vendorName: string;
  brandName: string | null;
  title: string;
  gapType: string;
  status: string;
  expectedAmount: number;
  receivedAmount: number;
  differenceAmount: number;
  verificationState: "VERIFIED_FULL" | "PARTIAL_DIFFERENCE" | "PENDING_RECEIPT";
  evidenceText: string | null;
  promisedBy: string | null;
  result: string | null;
  matchedNotes: Array<{
    id: string;
    ref: string | null;
    amount: number;
    entryDate: string;
  }>;
}

function extractZohoSourceId(note: string | null): string | null {
  if (!note) return null;
  const m = note.match(/\[ZOHO_ID:([^\]]+)\]/);
  return m ? m[1] : null;
}

function extractCustomerName(note: string | null): string | null {
  if (!note) return null;
  const m = note.match(/\[CUSTOMER:([^\]]+)\]/);
  return m ? m[1] : null;
}

export async function GET(req: NextRequest) {
  try {
    await requireFeature("bills", "view");
    const { searchParams } = new URL(req.url);
    const vendorId = searchParams.get("vendorId") || undefined;

    const [ledgerNotes, vendorCredits, gaps] = await Promise.all([
      prisma.brandLedgerEntry.findMany({
        where: {
          type: { in: ["CREDIT_NOTE", "DEBIT_NOTE"] },
          ...(vendorId && { vendorId }),
        },
        include: {
          vendor: { select: { id: true, name: true, code: true } },
        },
        orderBy: { entryDate: "desc" },
        take: 200,
      }),
      prisma.vendorCredit.findMany({
        where: {
          ...(vendorId && { vendorId }),
        },
        include: {
          vendor: { select: { id: true, name: true, code: true } },
        },
        orderBy: { creditDate: "desc" },
        take: 200,
      }),
      prisma.ledgerGap.findMany({
        where: {
          ...(vendorId && { vendorId }),
          gapType: {
            in: [
              "CREDIT_NOTE_PENDING",
              "SCHEME_ENTITLEMENT",
              "REIMBURSEMENT_PENDING",
              "SHORT_CREDIT",
              "DISCOUNT_PENDING",
              "OPERATIONAL_WARRANTY",
            ],
          },
        },
        include: {
          vendor: { select: { id: true, name: true, code: true } },
          brand: { select: { id: true, name: true } },
          entries: {
            where: { type: "CREDIT_NOTE" },
            select: { id: true, ref: true, amount: true, entryDate: true },
          },
        },
        orderBy: [{ status: "asc" }, { updatedAt: "desc" }],
        take: 100,
      }),
    ]);

    const seenRefs = new Set<string>();
    const notes: ImportedCreditDebitNote[] = [];

    for (const entry of ledgerNotes) {
      const ref = entry.ref || entry.id;
      const key = `${entry.vendorId}:${entry.type}:${ref}`;
      seenRefs.add(key);
      const zohoId = extractZohoSourceId(entry.note) || `ZOHO-${entry.type === "CREDIT_NOTE" ? "CN" : "DN"}-${ref}`;
      const customerName = extractCustomerName(entry.note);
      notes.push({
        id: entry.id,
        zohoSourceId: zohoId,
        noteNumber: ref,
        noteType: entry.type as "CREDIT_NOTE" | "DEBIT_NOTE",
        partyType: customerName ? "CUSTOMER" : "VENDOR",
        vendorId: entry.vendorId,
        vendorName: entry.vendor.name,
        vendorCode: entry.vendor.code,
        customerName,
        amount: entry.amount,
        noteDate: entry.entryDate.toISOString().slice(0, 10),
        reason: entry.note
          ? entry.note.replace(/\[ZOHO_ID:[^\]]+\]\s*/g, "").replace(/\[CUSTOMER:[^\]]+\]\s*/g, "").trim()
          : null,
        linkedGapId: entry.gapId,
        matchStatus: entry.matchStatus,
      });
    }

    for (const vc of vendorCredits) {
      const key = `${vc.vendorId}:CREDIT_NOTE:${vc.creditNoteNo}`;
      if (seenRefs.has(key)) continue;
      const zohoId = extractZohoSourceId(vc.notes) || `ZOHO-VCN-${vc.creditNoteNo}`;
      notes.push({
        id: vc.id,
        zohoSourceId: zohoId,
        noteNumber: vc.creditNoteNo,
        noteType: "CREDIT_NOTE",
        partyType: "VENDOR",
        vendorId: vc.vendorId,
        vendorName: vc.vendor.name,
        vendorCode: vc.vendor.code,
        customerName: null,
        amount: vc.amount,
        noteDate: vc.creditDate.toISOString().slice(0, 10),
        reason: vc.reason,
        linkedGapId: null,
        matchStatus: vc.usedAmount > 0 ? "MATCHED" : "UNMATCHED",
      });
    }

    const expectedCredits: ExpectedBrandCreditItem[] = gaps.map((g) => {
      const expectedAmount = g.amount ?? 0;
      const receivedAmount = g.entries.reduce((s, e) => s + e.amount, 0);
      const differenceAmount = Math.max(0, Number((expectedAmount - receivedAmount).toFixed(2)));

      let verificationState: ExpectedBrandCreditItem["verificationState"] = "PENDING_RECEIPT";
      if (receivedAmount > 0 && differenceAmount === 0) {
        verificationState = "VERIFIED_FULL";
      } else if (receivedAmount > 0 && differenceAmount > 0) {
        verificationState = "PARTIAL_DIFFERENCE";
      }

      return {
        id: g.id,
        number: g.number,
        vendorId: g.vendorId,
        vendorName: g.vendor.name,
        brandName: g.brand?.name ?? null,
        title: g.title,
        gapType: g.gapType,
        status: g.status,
        expectedAmount,
        receivedAmount,
        differenceAmount,
        verificationState,
        evidenceText: g.evidenceText,
        promisedBy: g.promisedBy,
        result: g.result,
        matchedNotes: g.entries.map((e) => ({
          id: e.id,
          ref: e.ref,
          amount: e.amount,
          entryDate: e.entryDate.toISOString().slice(0, 10),
        })),
      };
    });

    return successResponse({
      summary: {
        creditNotesCount: notes.filter((n) => n.noteType === "CREDIT_NOTE").length,
        debitNotesCount: notes.filter((n) => n.noteType === "DEBIT_NOTE").length,
        expectedCreditsCount: expectedCredits.length,
        pendingVerificationAmount: expectedCredits.reduce((s, c) => s + c.differenceAmount, 0),
      },
      notes,
      expectedCredits,
    });
  } catch (error) {
    if (error instanceof AuthError) return errorResponse(error.message, error.status);
    log.error("zoho credit-notes GET failed", {
      message: error instanceof Error ? error.message : String(error),
    });
    return errorResponse("Failed to load credit/debit notes", 500);
  }
}

export async function POST(req: NextRequest) {
  try {
    const user = await requireFeature("bills", "edit");
    const body = (await req.json()) as Record<string, unknown>;
    const action = String(body.action || "");

    // ACTION 1: Import Zoho Credit Note / Debit Note with source ID & deduplication (INV-064)
    if (action === "import_zoho_notes") {
      const items = Array.isArray(body.items)
        ? (body.items as Array<{
            zohoSourceId: string;
            noteNumber: string;
            noteType: "CREDIT_NOTE" | "DEBIT_NOTE";
            vendorId: string;
            customerName?: string;
            amount: number;
            noteDate?: string;
            reason?: string;
          }>)
        : [];

      if (items.length === 0) {
        return errorResponse("Provide at least one Zoho credit/debit note to import", 400);
      }

      let importedCount = 0;
      let skippedDuplicates = 0;
      const importedRefs: string[] = [];

      for (const item of items) {
        const zohoSourceId = String(item.zohoSourceId || "").trim();
        const noteNumber = String(item.noteNumber || "").trim();
        const noteType = item.noteType === "DEBIT_NOTE" ? "DEBIT_NOTE" : "CREDIT_NOTE";
        const vendorId = String(item.vendorId || "").trim();
        const amount = Math.abs(Number(item.amount) || 0);
        const noteDate = item.noteDate ? new Date(item.noteDate) : new Date();
        const reason = String(item.reason || "").trim();
        const customerName = item.customerName ? String(item.customerName).trim() : null;

        if (!zohoSourceId || !noteNumber || !vendorId || !(amount > 0)) {
          continue;
        }

        // Deduplicate by noteNumber OR zohoSourceId for this vendor
        const existingEntry = await prisma.brandLedgerEntry.findFirst({
          where: {
            vendorId,
            type: noteType,
            OR: [
              { ref: noteNumber },
              { note: { contains: `[ZOHO_ID:${zohoSourceId}]` } },
            ],
          },
        });

        if (existingEntry) {
          skippedDuplicates++;
          continue;
        }

        const taggedNote = `[ZOHO_ID:${zohoSourceId}]${
          customerName ? ` [CUSTOMER:${customerName}]` : ""
        } ${reason || `${noteType === "CREDIT_NOTE" ? "Zoho Credit Note" : "Zoho Debit Note"} imported`}`.trim();

        await prisma.$transaction(async (tx) => {
          let creditId: string | null = null;
          if (noteType === "CREDIT_NOTE") {
            const vc = await tx.vendorCredit.upsert({
              where: {
                vendorId_creditNoteNo: {
                  vendorId,
                  creditNoteNo: noteNumber,
                },
              },
              update: {
                notes: taggedNote,
              },
              create: {
                vendorId,
                creditNoteNo: noteNumber,
                amount,
                reason: reason || "Zoho Credit Note Import",
                creditDate: noteDate,
                notes: taggedNote,
              },
            });
            creditId = vc.id;
          }

          await tx.brandLedgerEntry.create({
            data: {
              vendorId,
              entryDate: noteDate,
              type: noteType,
              ref: noteNumber,
              amount,
              // CREDIT_NOTE reduces payable (-1); DEBIT_NOTE increases adjustment/claim (+1)
              direction: noteType === "CREDIT_NOTE" ? -1 : 1,
              side: noteType === "CREDIT_NOTE" ? "VENDOR" : "BCH",
              note: taggedNote,
              source: "BCH_BOOKS",
              matchStatus: "UNMATCHED",
              creditId,
            },
          });
        });

        importedCount++;
        importedRefs.push(`${noteType}:${noteNumber} (${zohoSourceId})`);
      }

      if (importedCount > 0) {
        await logActivity(prisma, {
          module: "zoho",
          action: "imported",
          entityType: "ZohoPull",
          entityId: items[0].vendorId,
          entityRef: importedRefs.join(", ").slice(0, 80),
          fromValue: "ZOHO_BOOKS",
          toValue: `Imported ${importedCount}, Skipped ${skippedDuplicates}`,
          details: `Imported Zoho credit/debit notes: ${importedRefs.join(", ")}`,
          userId: user.id,
          userName: user.name,
        });
      }

      return successResponse({
        importedCount,
        skippedDuplicates,
        importedRefs,
      });
    }

    // ACTION 2: Record an Expected EM / Brand Credit with Evidence (INV-067)
    if (action === "create_expected_brand_credit") {
      const vendorId = String(body.vendorId || "").trim();
      const title = String(body.title || "").trim();
      const expectedAmount = Math.abs(Number(body.expectedAmount) || 0);
      const gapType = String(body.gapType || "CREDIT_NOTE_PENDING") as
        | "CREDIT_NOTE_PENDING"
        | "SCHEME_ENTITLEMENT"
        | "REIMBURSEMENT_PENDING"
        | "SHORT_CREDIT";
      const promisedBy = String(body.promisedBy || "").trim() || null;
      const evidenceText = String(body.evidenceText || "").trim() || null;

      if (!vendorId || !title || !(expectedAmount > 0)) {
        return errorResponse("Vendor, claim title, and expected amount are required", 400);
      }

      const maxGap = await prisma.ledgerGap.aggregate({
        where: { vendorId },
        _max: { number: true },
      });
      const nextNum = (maxGap._max.number ?? 0) + 1;

      const brandLink = await prisma.brandVendor.findFirst({
        where: { vendorId },
        select: { brandId: true },
      });

      const gap = await prisma.ledgerGap.create({
        data: {
          vendorId,
          brandId: brandLink?.brandId ?? null,
          number: nextNum,
          title,
          gapType,
          tier: "FIRM",
          status: "PROMISED",
          amount: expectedAmount,
          promisedBy,
          promisedOn: new Date(),
          evidenceText:
            evidenceText ||
            "Brand scheme / warranty credit approval confirmed on WhatsApp & email.",
          action: "Verify against incoming Zoho / Brand Credit Note receipt",
          createdById: user.id,
        },
      });

      return successResponse(gap, 201);
    }

    // ACTION 3: Verify Expected Brand Credit against an Actual Credit Note Receipt (INV-067)
    if (action === "verify_brand_credit") {
      const gapId = String(body.gapId || "").trim();
      const noteEntryId = String(body.noteEntryId || "").trim();

      if (!gapId || !noteEntryId) {
        return errorResponse("Both expected credit (gapId) and receipt credit note (noteEntryId) are required", 400);
      }

      const [gap, entry] = await Promise.all([
        prisma.ledgerGap.findUnique({
          where: { id: gapId },
          include: { entries: { where: { type: "CREDIT_NOTE" } } },
        }),
        prisma.brandLedgerEntry.findUnique({
          where: { id: noteEntryId },
        }),
      ]);

      if (!gap) return errorResponse("Expected brand credit claim not found", 404);
      if (!entry) return errorResponse("Credit note ledger entry not found", 404);

      const expectedAmt = gap.amount ?? 0;
      const prevMatched = gap.entries
        .filter((e) => e.id !== entry.id)
        .reduce((s, e) => s + e.amount, 0);
      const totalReceived = prevMatched + entry.amount;
      const diff = Number((expectedAmt - totalReceived).toFixed(2));
      const fullyMatched = diff <= 0;

      const summaryText = fullyMatched
        ? `Verified in full against CN ${entry.ref} (₹${totalReceived.toLocaleString("en-IN")} received vs ₹${expectedAmt.toLocaleString("en-IN")} expected).`
        : `Partial receipt matched against CN ${entry.ref}: Expected ₹${expectedAmt.toLocaleString("en-IN")}, Received ₹${totalReceived.toLocaleString("en-IN")} — Pending Short-Credit Difference: ₹${diff.toLocaleString("en-IN")}.`;

      await prisma.$transaction(async (tx) => {
        await tx.brandLedgerEntry.update({
          where: { id: entry.id },
          data: {
            gapId: gap.id,
            matchStatus: fullyMatched ? "MATCHED" : "NEEDS_REVIEW",
            reviewedAt: new Date(),
            reviewNote: summaryText,
          },
        });

        await tx.ledgerGap.update({
          where: { id: gap.id },
          data: {
            status: fullyMatched ? "RESOLVED" : "VERIFY",
            resolvedAt: fullyMatched ? new Date() : null,
            result: summaryText,
          },
        });

        await tx.ledgerGapNote.create({
          data: {
            gapId: gap.id,
            body: summaryText,
            authorId: user.id,
          },
        });
      });

      return successResponse({
        gapId: gap.id,
        expectedAmount: expectedAmt,
        receivedAmount: totalReceived,
        differenceAmount: Math.max(0, diff),
        status: fullyMatched ? "RESOLVED" : "VERIFY",
        summaryText,
      });
    }

    return errorResponse("Unsupported action", 400);
  } catch (error) {
    if (error instanceof AuthError) return errorResponse(error.message, error.status);
    log.error("zoho credit-notes POST failed", {
      message: error instanceof Error ? error.message : String(error),
    });
    return errorResponse(
      error instanceof Error ? error.message : "Credit/debit note operation failed",
      500
    );
  }
}
