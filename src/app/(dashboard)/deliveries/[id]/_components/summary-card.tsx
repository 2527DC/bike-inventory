"use client";

// The top of the one-screen delivery detail (plan 1609 R23, R26, R28, A25, A31, A32): what was
// invoiced, paid and still owed, when it goes, where, and from which floor. Replaces the old
// "Payment Pending" strip, which only appeared when something was owed.

import Link from "next/link";
import { CalendarDays, IndianRupee, MessageSquare, Phone, Truck } from "lucide-react";
import { zoneLabel } from "@/lib/deliveries/zone";
import { whatsappDigits } from "@/lib/phone";
import { DeliveryData, HOLD_STATUSES, formatINR } from "./types";

interface SummaryCardProps {
  data: DeliveryData;
  /** The walk-out screen needs only the money; the schedule, zone and floor rows are left out. */
  paymentOnly?: boolean;
}

/** "partially_paid" / "PARTIALLY_PAID" → "Partially paid". */
export function humanisePaymentStatus(status: string): string {
  const words = status.trim().toLowerCase().replace(/[_-]+/g, " ");
  return words.charAt(0).toUpperCase() + words.slice(1);
}

const IST = "Asia/Kolkata";

/** "Thu 18 Sep, 6 PM" in IST; the time is left off when the date is a whole day (IST midnight). */
export function formatScheduled(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "—";
  const parts = new Intl.DateTimeFormat("en-US", { weekday: "short", day: "numeric", month: "short", timeZone: IST })
    .formatToParts(d)
    .reduce<Record<string, string>>((acc, p) => ({ ...acc, [p.type]: p.value }), {});
  const day = `${parts.weekday} ${parts.day} ${parts.month}`;

  const time = new Intl.DateTimeFormat("en-GB", { hour: "2-digit", minute: "2-digit", hourCycle: "h23", timeZone: IST })
    .format(d);
  if (time === "00:00") return day;
  const [h, m] = time.split(":").map(Number);
  const hour12 = h % 12 === 0 ? 12 : h % 12;
  return `${day}, ${hour12}${m ? `:${String(m).padStart(2, "0")}` : ""} ${h < 12 ? "AM" : "PM"}`;
}

function PaymentBlock({ data }: { data: DeliveryData }) {
  const p = data.payment;
  if (!p) {
    return (
      <div className="space-y-1">
        <div className="flex items-baseline justify-between gap-2">
          <span className="text-xs text-slate-500">Invoice amount</span>
          <span className="text-sm font-semibold text-slate-900 tabular-nums">{formatINR(data.invoiceAmount)}</span>
        </div>
        <p className="text-xs text-slate-500">Payment: not available</p>
      </div>
    );
  }

  return (
    <div className="space-y-1.5">
      <div className="grid grid-cols-3 gap-2">
        <div className="min-w-0">
          <p className="text-[11px] text-slate-500">Invoice</p>
          <p className="text-sm font-semibold text-slate-900 tabular-nums truncate" title={formatINR(data.invoiceAmount)}>
            {formatINR(data.invoiceAmount)}
          </p>
        </div>
        <div className="min-w-0">
          <p className="text-[11px] text-slate-500">Paid</p>
          <p className="text-sm font-semibold text-green-700 tabular-nums truncate" title={formatINR(p.paid)}>
            {formatINR(p.paid)}
          </p>
        </div>
        <div className="min-w-0">
          <p className="text-[11px] text-slate-500">Balance</p>
          <p
            className={`text-sm font-semibold tabular-nums truncate ${p.hasPending ? "text-red-600" : "text-slate-900"}`}
            title={formatINR(p.balance)}
          >
            {formatINR(p.balance)}
          </p>
        </div>
      </div>
      <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px]">
        <span className={`inline-flex items-center gap-1 font-semibold ${p.hasPending ? "text-red-700" : "text-green-700"}`}>
          <IndianRupee className="h-3 w-3" />
          {p.status ? humanisePaymentStatus(p.status) : p.hasPending ? "Balance due" : "Paid"}
        </span>
        <span className="text-slate-400">
          {p.source === "receivables" ? "from receivables" : "from Zoho at import"}
        </span>
        {p.source === "receivables" && (
          <Link href="/receivables" className="text-blue-600 underline ml-auto">
            View
          </Link>
        )}
      </div>
    </div>
  );
}

function scheduleText(data: DeliveryData): { text: string; note: string | null } {
  if (data.scheduledDate) {
    return { text: formatScheduled(data.scheduledDate), note: data.selfFillCompletedAt ? "chosen by customer" : null };
  }
  // Scheduled (or further along) without a day: staff schedule without one (A28) and an
  // outstation customer's submit carries none (A27b).
  if (HOLD_STATUSES.includes(data.status)) return { text: "Date to be confirmed", note: null };
  return { text: "Not scheduled", note: null };
}

export function SummaryCard({ data, paymentOnly = false }: SummaryCardProps) {
  const schedule = scheduleText(data);
  const waDigits = whatsappDigits(data.customerPhone);
  const isOutstation = data.deliveryZone === "OUTSTATION";
  const destinationLine = [
    data.customerArea || (isOutstation ? "Outstation" : "Bengaluru"),
    zoneLabel(data.deliveryZone),
    data.warehouse?.name || (data.isDummy ? "Unmatched" : null),
  ]
    .filter(Boolean)
    .join(" · ");

  const quickWaUrl = waDigits
    ? `https://api.whatsapp.com/send?phone=${waDigits}&text=${encodeURIComponent(
        `Hello ${data.customerName}, update on your Bharath Cycle Hub order ${data.invoiceNo}.`,
      )}`
    : null;

  return (
    <div
      className={`rounded-xl border bg-white p-4 space-y-3 ${
        data.payment?.hasPending ? "border-red-200" : "border-slate-200"
      }`}
    >
      {!paymentOnly && (
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-baseline justify-between gap-x-2 gap-y-0.5">
            <p className="text-[15px] font-bold text-slate-900 leading-snug">
              {data.customerName}
            </p>
            {data.customerPhone && (
              <span className="font-mono text-xs font-semibold text-slate-600 tabular-nums">
                {data.customerPhone}
              </span>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-slate-600">
            <Truck className="h-3.5 w-3.5 text-slate-400 shrink-0" aria-hidden="true" />
            <span className="min-w-0 truncate">{destinationLine}</span>
          </div>

          <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-slate-600">
            <CalendarDays className="h-3.5 w-3.5 text-slate-400 shrink-0" aria-hidden="true" />
            <span className={data.scheduledDate ? "font-medium text-slate-900 tabular-nums" : "text-slate-500"}>
              {schedule.text}
            </span>
            {schedule.note && (
              <span className="text-[11px] font-medium text-blue-600">{schedule.note}</span>
            )}
          </div>
        </div>
      )}

      <div className={!paymentOnly ? "border-t border-slate-100 pt-2.5" : ""}>
        <PaymentBlock data={data} />
      </div>

      {!paymentOnly && data.customerPhone && (
        <div className="grid grid-cols-2 gap-2 pt-0.5">
          <a
            href={`tel:${data.customerPhone}`}
            className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 text-sm font-semibold text-slate-800 hover:bg-slate-50 active:bg-slate-100 whitespace-nowrap"
          >
            <Phone className="h-4 w-4 text-slate-500 shrink-0" aria-hidden="true" />
            Call
          </a>
          {quickWaUrl ? (
            <a
              href={quickWaUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 text-sm font-semibold text-slate-800 hover:bg-slate-50 active:bg-slate-100 whitespace-nowrap"
            >
              <MessageSquare className="h-4 w-4 text-emerald-600 shrink-0" aria-hidden="true" />
              WhatsApp
            </a>
          ) : null}
        </div>
      )}
    </div>
  );
}
