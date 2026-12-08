import { prisma } from "@/lib/db";
import { runAi, aiErrorKind } from "@/lib/ai";
import { createLogger } from "@/lib/logger";

const log = createLogger("invoice-extraction:match-products");

export interface ProductCandidate {
  id: string;
  name: string;
  sku: string;
}

export interface MatchedItemResult {
  matchedProductId: string | null;
  matchedProductName: string | null;
  matchedProductSku: string | null;
  matchStatus: "confirmed" | "uncertain" | "new";
}

/**
 * Matches extracted invoice line item names to existing products in DB
 * using exact SKU/name rules first, then semantic AI matching across candidate DB products.
 */
export async function matchLineItemsToProducts(
  lineItemNames: string[],
  vendorId?: string | null
): Promise<MatchedItemResult[]> {
  if (lineItemNames.length === 0) return [];

  try {
    // 1. Gather candidate products:
    // If vendorId is known, prioritize products linked to this vendor or its brands
    let vendorBrandIds: string[] = [];
    if (vendorId) {
      const brandVendors = await prisma.brandVendor.findMany({
        where: { vendorId },
        select: { brandId: true },
      });
      vendorBrandIds = brandVendors.map((bv) => bv.brandId);
    }

    // Search existing active products
    // We fetch products associated with vendor's brands or reorderVendorId, plus any matching tokens
    const tokens = lineItemNames
      .flatMap((name) => name.split(/[\s\-_/]+/))
      .map((t) => t.trim())
      .filter((t) => t.length >= 3 && !/^\d+$/.test(t))
      .slice(0, 30);

    const candidates = await prisma.product.findMany({
      where: {
        status: "ACTIVE",
        OR: [
          ...(vendorId ? [{ reorderVendorId: vendorId }] : []),
          ...(vendorBrandIds.length > 0 ? [{ brandId: { in: vendorBrandIds } }] : []),
          ...(tokens.length > 0
            ? tokens.map((token) => ({ name: { contains: token, mode: "insensitive" as const } }))
            : []),
        ],
      },
      select: { id: true, name: true, sku: true },
      take: 100,
    });

    // Also fetch products by any exact 4-10 char SKU/code matches in line item names
    const skuCandidates = lineItemNames
      .map((name) => {
        const match = name.match(/\b(10\d{3})\b/) || name.match(/\b([A-Z0-9]{4,10})\b/);
        return match ? match[1] : null;
      })
      .filter((s): s is string => Boolean(s));

    if (skuCandidates.length > 0) {
      const bySku = await prisma.product.findMany({
        where: { sku: { in: skuCandidates } },
        select: { id: true, name: true, sku: true },
      });
      for (const p of bySku) {
        if (!candidates.some((c) => c.id === p.id)) {
          candidates.push(p);
        }
      }
    }

    // 2. Pre-process rule-based exact / high-confidence matches
    const results: MatchedItemResult[] = lineItemNames.map(() => ({
      matchedProductId: null,
      matchedProductName: null,
      matchedProductSku: null,
      matchStatus: "new",
    }));

    const unmatchedIndices: number[] = [];

    lineItemNames.forEach((lineName, idx) => {
      const lowerLine = lineName.toLowerCase().trim();

      // Check exact SKU match in name
      const skuMatch = skuCandidates.find((sku) =>
        new RegExp(`\\b${sku}\\b`, "i").test(lineName)
      );
      if (skuMatch) {
        const found = candidates.find((c) => c.sku.toLowerCase() === skuMatch.toLowerCase());
        if (found) {
          results[idx] = {
            matchedProductId: found.id,
            matchedProductName: found.name,
            matchedProductSku: found.sku,
            matchStatus: "confirmed",
          };
          return;
        }
      }

      // Check exact name match or contained match
      const exact = candidates.find((c) => {
        const cLower = c.name.toLowerCase().trim();
        return cLower === lowerLine || lowerLine.startsWith(cLower) || cLower.startsWith(lowerLine);
      });

      if (exact) {
        results[idx] = {
          matchedProductId: exact.id,
          matchedProductName: exact.name,
          matchedProductSku: exact.sku,
          matchStatus: exact.name.toLowerCase().trim() === lowerLine ? "confirmed" : "uncertain",
        };
        return;
      }

      unmatchedIndices.push(idx);
    });

    // If all matched or no candidates available, return early
    if (unmatchedIndices.length === 0 || candidates.length === 0) {
      return results;
    }

    // 3. AI Semantic Matching for remaining unmatched items
    const unmatchedItems = unmatchedIndices.map((idx) => ({
      index: idx,
      name: lineItemNames[idx],
    }));

    const candidateList = candidates.slice(0, 60).map((c) => ({
      id: c.id,
      name: c.name,
      sku: c.sku,
    }));

    const prompt = `You are an inventory matching expert for a bicycle retail & service business.
Match each invoice item from the supplier with the best matching product from our existing catalog.
Suppliers often abbreviate or format names differently (e.g., "DTR LITHIUM - RED (10190)" vs "EMotorad Doodle Red 10190", "ZOOM FORK 29" vs "Zoom Suspension Fork 29-Inch").

Invoice Items to Match:
${JSON.stringify(unmatchedItems, null, 2)}

Our Existing Products Catalog:
${JSON.stringify(candidateList, null, 2)}

Rules:
1. Only match if you are confident it represents the SAME underlying product (model, variant, color/specification).
2. If an invoice item has no true match in the catalog, set "matchedProductId": null.
3. Return a JSON array of matches adhering to this schema:
[
  {
    "index": number,
    "matchedProductId": string | null
  }
]
Return ONLY valid JSON.`;

    try {
      const aiResponse = await runAi({
        purpose: "purchase_orders.invoice_extract",
        prompt,
        json: true,
      });

      const parsedMatches: Array<{ index: number; matchedProductId: string | null }> =
        (aiResponse.json as any) || JSON.parse(aiResponse.text);

      if (Array.isArray(parsedMatches)) {
        for (const m of parsedMatches) {
          if (m.matchedProductId && typeof m.index === "number" && results[m.index]) {
            const matchedProd = candidates.find((c) => c.id === m.matchedProductId);
            if (matchedProd) {
              results[m.index] = {
                matchedProductId: matchedProd.id,
                matchedProductName: matchedProd.name,
                matchedProductSku: matchedProd.sku,
                matchStatus: "uncertain",
              };
            }
          }
        }
      }
    } catch (aiErr) {
      log.warn("AI product matching skipped or failed", {
        kind: aiErrorKind(aiErr),
        error: aiErr instanceof Error ? aiErr.message : String(aiErr),
      });
    }

    return results;
  } catch (error) {
    log.error("matchLineItemsToProducts error", {
      error: error instanceof Error ? error.message : String(error),
    });
    return lineItemNames.map(() => ({
      matchedProductId: null,
      matchedProductName: null,
      matchedProductSku: null,
      matchStatus: "new",
    }));
  }
}
