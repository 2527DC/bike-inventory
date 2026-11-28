/**
 * Outward Item Classification Rules (INV-089 — Bicycle-First Inventory Rollout)
 *
 * Every invoice line on an outward delivery falls into one of four approved classes:
 *   1. BICYCLE         — New bicycle tracked by unit sticker (U-xxxxxx) and floor StockLevel.
 *   2. SECOND_HAND     — Pre-owned / trade-in cycle tracked via SecondHandCycle (SH-xxxx).
 *   3. SPARE_ACCESSORY — Spares & accessories (quantity-tracked when in catalog; no invented stock if untracked).
 *   4. SERVICE         — Non-stock labour, fitting, tuning, or delivery charge (never holds or deducts stock).
 */

export type OutwardItemClass = "BICYCLE" | "SECOND_HAND" | "SPARE_ACCESSORY" | "SERVICE";

export interface ClassifiedInvoiceLine {
  itemClass: OutwardItemClass;
  label: string;
  checkRule: string;
  requiresFloorStockHold: boolean;
  requiresUnitStickerCheck: boolean;
}

const SERVICE_PATTERN =
  /\b(service|servicing|labour|labor|fitting|installation|delivery\s*charge|shipping\s*charge|freight|tuning|alignment|wash|cleaning|repair|inspection|amc|warranty\s*claim)\b|^svc[-_]|^srv[-_]/i;

const SECOND_HAND_PATTERN =
  /\b(second[\s-]*hand|pre[\s-]*owned|used\s*cycle|refurbished|exchange\s*cycle|trade[\s-]*in)\b|^sh[-_]\d/i;

const SPARE_ACCESSORY_PATTERN =
  /\b(helmet|lock|bell|light|horn|pump|mudguard|fender|bottle|cage|stand|kickstand|tube|tyre|tire|chain|brake|pad|cable|pedal|seat|saddle|cover|glove|carrier|pannier|basket|mirror|grip|tape|spoke|freewheel|cassette|derailleur|shifter|crank|bottom\s*bracket|headset|fork|rim|hub|axle|nut|bolt|washer|lubricant|oil|grease|degreaser|tool|patch|kit|charger|battery\s*pack|adapter|spare|accessory|accessories)\b|^acc[-_]|^spr[-_]/i;

export function classifyInvoiceLine(input: {
  name?: string | null;
  sku?: string | null;
  rate?: number | null;
}): ClassifiedInvoiceLine {
  const name = (input.name ?? "").trim();
  const sku = (input.sku ?? "").trim();
  const text = `${name} ${sku}`;

  if (SERVICE_PATTERN.test(text)) {
    return {
      itemClass: "SERVICE",
      label: "Service · Non-Stock",
      checkRule: "Non-stock service/labour — excluded from floor stock holds; verify job completion only.",
      requiresFloorStockHold: false,
      requiresUnitStickerCheck: false,
    };
  }

  if (SECOND_HAND_PATTERN.test(text)) {
    return {
      itemClass: "SECOND_HAND",
      label: "Second-Hand · SH-Tracked",
      checkRule: "Tracked in Second-Hand Cycle registry (SH code) — verify physical tag & buyer handover.",
      requiresFloorStockHold: false,
      requiresUnitStickerCheck: false,
    };
  }

  if (SPARE_ACCESSORY_PATTERN.test(text)) {
    return {
      itemClass: "SPARE_ACCESSORY",
      label: "Spare / Accessory · Qty Check",
      checkRule: "Quantity-checked accessory/spare — deducts catalog StockLevel if mapped; never invents stock.",
      requiresFloorStockHold: true,
      requiresUnitStickerCheck: false,
    };
  }

  return {
    itemClass: "BICYCLE",
    label: "Bicycle · Frame Sticker (U-xxxxxx)",
    checkRule: "Tracked bicycle — requires floor stock reservation, Ready-for-Sale build check & U-xxxxxx scan.",
    requiresFloorStockHold: true,
    requiresUnitStickerCheck: true,
  };
}
