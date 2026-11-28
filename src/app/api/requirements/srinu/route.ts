import { NextRequest } from "next/server";
import { prisma } from "@/lib/db";
import { requireAuth, AuthError } from "@/lib/auth-helpers";
import { errorResponse, successResponse } from "@/lib/api-utils";
import { logActivity } from "@/lib/activity-log";
import { createLogger } from "@/lib/logger";

const log = createLogger("api:requirements:srinu");

export interface RecoveredSrinuRequirement {
  id: string;
  refCode: string;
  discussionDate: string;
  area:
    | "INBOUND_AND_STOCK"
    | "DELIVERIES_AND_OUTWARD"
    | "ACCOUNTS_AND_GST"
    | "ATTENDANCE_AND_PAYROLL";
  title: string;
  agreedScope: string;
  sourceEvidence: string;
  confirmedBy: string;
  status: "IMPLEMENTED_AND_VERIFIED" | "CONFIRMED_SCOPE";
  linkedTickets: string[];
  liveRoute: string;
  liveRouteLabel: string;
  signOffNote: string;
  updatedAt: string;
}

const SETTING_KEY = "srinu_8oct_recovered_requirements_v1";

const DEFAULT_REQUIREMENTS: RecoveredSrinuRequirement[] = [
  {
    id: "SRINU-8OCT-01",
    refCode: "SR-01 / R8–R9",
    discussionDate: "2026-10-08",
    area: "INBOUND_AND_STOCK",
    title: "Supplier Invoice Receiving, Put-Away & Shortage/Damage Issue Linking",
    agreedScope:
      "Receive supplier invoices (Hero, Cult, EMotorad, Stryder, TI, Aoki, Lucifer), verify physical count vs billed qty on /inbound/[id], and raise shortage/damage VendorIssue linked directly to brand credit claims.",
    sourceEvidence: "8 Oct Srinu & Owner Review + Chetan Task Export (INB-01..06, R8, R9)",
    confirmedBy: "Ibrahim (Owner) & Srinu (Store Operations Manager)",
    status: "IMPLEMENTED_AND_VERIFIED",
    linkedTickets: ["INV-037", "INV-038", "INV-043", "INV-067"],
    liveRoute: "/inbound",
    liveRouteLabel: "Inbound Shipments & Issue Intake",
    signOffNote: "Verified live with Zoho bill pull, put-away bin assignment, and vendor issue reporting.",
    updatedAt: "2026-11-16T10:00:00.000Z",
  },
  {
    id: "SRINU-8OCT-02",
    refCode: "SR-02 / R20 & ANA-06",
    discussionDate: "2026-10-08",
    area: "INBOUND_AND_STOCK",
    title: "High-Velocity Model & Accessory Stock-Out Watchlist + Demand Forecast",
    agreedScope:
      "Track 30d/90d outward sales velocity for fast-moving electric/geared cycles and accessories, alert leadership on location stock-outs (Hub, Godown, Centre), and provide an advisory 30d demand forecast.",
    sourceEvidence: "8 Oct Owner/Srinu Requirement List #20 (ACC-26, ANA-06)",
    confirmedBy: "Ibrahim (Owner) & Srinu (Store Operations Manager)",
    status: "IMPLEMENTED_AND_VERIFIED",
    linkedTickets: ["INV-012", "INV-078", "INV-093"],
    liveRoute: "/more/alerts",
    liveRouteLabel: "Leadership Stock-Out & Alert Hub",
    signOffNote: "Implemented per-warehouse stock-out watchlist and reorder forecast tab.",
    updatedAt: "2026-11-16T10:00:00.000Z",
  },
  {
    id: "SRINU-8OCT-03",
    refCode: "SR-03 / R27",
    discussionDate: "2026-10-08",
    area: "INBOUND_AND_STOCK",
    title: "Catalog HSN Code & Accountant-Approved GST Slab Maintenance",
    agreedScope:
      "Maintain 4–8 digit HSN codes and approved GST slabs (12% Bicycles, 5% E-Cycles, 18% Spares/Services) across product catalog items and surface them on POs and branch transfers.",
    sourceEvidence: "8 Oct Owner/Srinu Requirement List #27 (ACC-33)",
    confirmedBy: "Ibrahim (Owner) & CA Deekshith",
    status: "IMPLEMENTED_AND_VERIFIED",
    linkedTickets: ["INV-085"],
    liveRoute: "/stock",
    liveRouteLabel: "Stock Catalog & HSN Classification",
    signOffNote: "Verified preset buttons and audit trail on /stock/[id].",
    updatedAt: "2026-11-16T10:00:00.000Z",
  },
  {
    id: "SRINU-8OCT-04",
    refCode: "SR-04 / R14 & DEL-33",
    discussionDate: "2026-10-08",
    area: "DELIVERIES_AND_OUTWARD",
    title: "Outward E-Way Bills, Mixed-Class Checks, Sales Returns & Reverse Pickup",
    agreedScope:
      "Track E-Way bills across customer dispatches, branch transfers, and supplier returns; distinguish tracked bicycles from spares, services, and secondhand cycles; link customer sales returns to original invoices; and track 4-stage reverse pickups.",
    sourceEvidence: "8 Oct Owner/Srinu Requirement List #14 + Delivery Review (ACC-18, ACC-35, ACC-37, DEL-33)",
    confirmedBy: "Ibrahim (Owner) & Srinu (Store Operations Manager)",
    status: "IMPLEMENTED_AND_VERIFIED",
    linkedTickets: ["INV-052", "INV-054", "INV-056", "INV-057", "INV-071", "INV-087", "INV-089"],
    liveRoute: "/deliveries",
    liveRouteLabel: "Deliveries & Outward Compliance",
    signOffNote: "Verified E-Way bill badge, service non-stock guardrail, sales return disposition, and reverse-pickup stepper.",
    updatedAt: "2026-11-16T10:00:00.000Z",
  },
  {
    id: "SRINU-8OCT-05",
    refCode: "SR-05 / R12–R13",
    discussionDate: "2026-10-08",
    area: "ACCOUNTS_AND_GST",
    title: "Floor Spender Chat & Bank Expense Mining + 1-Tap Floor Entry",
    agreedScope:
      "Mine bank debit lines and the two primary floor spenders' WhatsApp chats (Iqbal Bhai logistics/Porter & Counter tea/stationery/cleaning) into 1-tap preset chips on /expenses/new mapped by store and payer.",
    sourceEvidence: "8 Oct Requirement List #12–#13 & CEO Voice Capture (INV-004)",
    confirmedBy: "Ibrahim (Owner) & Srinu (Store Operations Manager)",
    status: "IMPLEMENTED_AND_VERIFIED",
    linkedTickets: ["INV-004"],
    liveRoute: "/expenses/new",
    liveRouteLabel: "1-Tap Floor Expense Entry",
    signOffNote: "Verified 1-tap presets and mined spender insights card on /expenses.",
    updatedAt: "2026-11-16T10:00:00.000Z",
  },
  {
    id: "SRINU-8OCT-06",
    refCode: "SR-06 / R1–R7 & R16–R19",
    discussionDate: "2026-10-08",
    area: "ACCOUNTS_AND_GST",
    title: "Zoho Credit/Debit Notes, Brand Credits, 4-Bank Reconciliation & CD Priority",
    agreedScope:
      "Pull Zoho credit/debit notes with source IDs, verify expected EM/brand credits against receipts, reconcile 4 bank accounts weekly (ICICI, HDFC Hub, Centre HDFC, Dhanlaxmi), and track Hub vs Centre supplier ledgers and CD eligibility.",
    sourceEvidence: "8 Oct Requirement List #1–#7, #16–#19 (ACC-07, ACC-10)",
    confirmedBy: "Ibrahim (Owner) & Accounts Lead",
    status: "IMPLEMENTED_AND_VERIFIED",
    linkedTickets: ["INV-011", "INV-062", "INV-063", "INV-064", "INV-067", "INV-074", "INV-075", "INV-076", "INV-077"],
    liveRoute: "/accounts/vendor-ledger",
    liveRouteLabel: "Vendor Ledger & Zoho Credit/Debit Notes",
    signOffNote: "Verified CN/DN pull, brand credit verification, and 4-bank weekly upload.",
    updatedAt: "2026-11-16T10:00:00.000Z",
  },
  {
    id: "SRINU-8OCT-07",
    refCode: "SR-07 / R24–R26 & R28",
    discussionDate: "2026-10-08",
    area: "ACCOUNTS_AND_GST",
    title: "Hub & Centre GST Reconciliation (GSTR-1/2B/3B), ITC Summary, DRC-03 & Monthly TDS",
    agreedScope:
      "Reconcile Hub and Centre books with supplied GSTR-1, GSTR-2B, and GSTR-3B returns without overwriting filed values; prepare Output Liability vs Eligible ITC summaries; attach ARN/PMT-06/DRC-03 evidence; and maintain the monthly TDS & ITNS 281 challan register.",
    sourceEvidence: "8 Oct Requirement List #24–#26, #28 (ACC-30, ACC-31, ACC-32, ACC-34)",
    confirmedBy: "Ibrahim (Owner) & CA Deekshith",
    status: "IMPLEMENTED_AND_VERIFIED",
    linkedTickets: ["INV-082", "INV-083", "INV-084", "INV-086"],
    liveRoute: "/accounts/gst",
    liveRouteLabel: "GST Reconciliation & Filing Hub",
    signOffNote: "Verified Hub/Centre GSTR-1/2B/3B reconciliation, ITC summary, DRC-03 tracker, and /accounts/tds.",
    updatedAt: "2026-11-16T10:00:00.000Z",
  },
  {
    id: "SRINU-8OCT-08",
    refCode: "SR-08 / R15 & R21–R23",
    discussionDate: "2026-10-08",
    area: "ATTENDANCE_AND_PAYROLL",
    title: "Petpooja Biometric Attendance, Late/LOP Exceptions, OT/Incentives & Salary Sheet",
    agreedScope:
      "Import Petpooja login/logout timestamps mapped to staff, highlight late arrivals and unauthorised leaves, reconcile monthly working days/LOP/week-offs, compute OT and performance/hiring incentives with basis, and generate the monthly salary sheet with salary advances and Bank/UPI destinations.",
    sourceEvidence: "8 Oct Requirement List #15, #21–#23 (ACC-19, ACC-20, ACC-27, ACC-28, ACC-29)",
    confirmedBy: "Ibrahim (Owner) & Srinu (Store Operations Manager)",
    status: "IMPLEMENTED_AND_VERIFIED",
    linkedTickets: ["INV-072", "INV-073", "INV-079", "INV-080", "INV-081"],
    liveRoute: "/team/attendance",
    liveRouteLabel: "Petpooja Attendance & Payroll Hub",
    signOffNote: "Verified daily punches, late/LOP exceptions, monthly rollup, OT/incentives, and net salary sheet.",
    updatedAt: "2026-11-16T10:00:00.000Z",
  },
];

async function loadRequirements(): Promise<RecoveredSrinuRequirement[]> {
  const existing = await prisma.appSetting.findUnique({ where: { key: SETTING_KEY } });
  if (existing?.value) {
    try {
      const parsed = JSON.parse(existing.value) as RecoveredSrinuRequirement[];
      if (Array.isArray(parsed) && parsed.length > 0) return parsed;
    } catch {
      // Fall through
    }
  }
  await prisma.appSetting.upsert({
    where: { key: SETTING_KEY },
    update: { value: JSON.stringify(DEFAULT_REQUIREMENTS) },
    create: { key: SETTING_KEY, value: JSON.stringify(DEFAULT_REQUIREMENTS) },
  });
  return DEFAULT_REQUIREMENTS;
}

export async function GET(_request: NextRequest) {
  try {
    await requireAuth();
    const requirements = await loadRequirements();
    return successResponse({
      discussionReference: "8 Oct 2026 Srinu & Owner Operations + Accounts Review (docs/implementation/requiremnts/accounts-and-compliance-feature-map.md)",
      totalRecovered: requirements.length,
      totalLinkedTickets: requirements.reduce((s, r) => s + r.linkedTickets.length, 0),
      requirements,
    });
  } catch (error) {
    if (error instanceof AuthError) return errorResponse(error.message, error.status);
    log.error("srinu requirements GET failed", {
      message: error instanceof Error ? error.message : String(error),
    });
    return errorResponse("Failed to load recovered 8 Oct requirements registry", 500);
  }
}

export async function POST(request: NextRequest) {
  try {
    const user = await requireAuth();
    const body = await request.json();
    const requirementId = String(body.requirementId || "");
    const signOffNote = String(body.signOffNote || "").trim();
    const confirmedBy = String(body.confirmedBy || `${user.name} & Srinu`).trim();

    if (!requirementId || !signOffNote) {
      return errorResponse("Requirement ID and confirmation note are required", 400);
    }

    const requirements = await loadRequirements();
    const target = requirements.find((r) => r.id === requirementId);
    if (!target) return errorResponse("Requirement entry not found", 404);

    target.signOffNote = signOffNote;
    target.confirmedBy = confirmedBy;
    target.status = "IMPLEMENTED_AND_VERIFIED";
    target.updatedAt = new Date().toISOString();

    await prisma.appSetting.upsert({
      where: { key: SETTING_KEY },
      update: { value: JSON.stringify(requirements) },
      create: { key: SETTING_KEY, value: JSON.stringify(requirements) },
    });

    await logActivity(prisma, {
      module: "settings",
      action: "updated",
      entityType: "SrinuRequirement",
      entityId: target.id,
      entityRef: target.refCode,
      toValue: target.status,
      details: `Confirmed 8 Oct requirement ${target.refCode} (${target.title}): ${signOffNote}`,
      userId: user.id,
      userName: user.name,
    });

    return successResponse({
      updated: target,
      requirements,
    });
  } catch (error) {
    if (error instanceof AuthError) return errorResponse(error.message, error.status);
    log.error("srinu requirements POST failed", {
      message: error instanceof Error ? error.message : String(error),
    });
    return errorResponse("Failed to update requirement confirmation", 500);
  }
}
