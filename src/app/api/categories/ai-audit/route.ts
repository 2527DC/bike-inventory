export const dynamic = "force-dynamic";
export const maxDuration = 60;

import { NextRequest } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { errorResponse, successResponse } from "@/lib/api-utils";
import { AuthError, requireFeature } from "@/lib/auth-helpers";
import { runAi, toAiErrorResponse } from "@/lib/ai";
import { createLogger } from "@/lib/logger";

const log = createLogger("categories:ai-audit");

const auditRequestSchema = z.object({
  categoryId: z.string().min(1, "Select a category to audit"),
  offset: z.number().int().min(0).optional(),
  limit: z.number().int().min(5).max(80).optional(),
});

const AUDIT_RESPONSE_SCHEMA = {
  type: "object",
  additionalProperties: false,
  required: ["findings"],
  properties: {
    findings: {
      type: "array",
      items: {
        type: "object",
        additionalProperties: false,
        required: ["productId", "action", "suggestedCategoryName", "confidence", "reason"],
        properties: {
          productId: { type: "string" },
          action: { type: "string", enum: ["KEEP", "MOVE", "DEACTIVATE"] },
          suggestedCategoryName: { type: "string" },
          confidence: { type: "string", enum: ["HIGH", "MEDIUM", "LOW"] },
          reason: { type: "string" },
        },
      },
    },
  },
} as const;

interface RawAuditFinding {
  productId: string;
  action: "KEEP" | "MOVE" | "DEACTIVATE";
  suggestedCategoryName: string;
  confidence: "HIGH" | "MEDIUM" | "LOW";
  reason: string;
}

/**
 * POST /api/categories/ai-audit
 * Scans active products inside one category in batches and asks AI to flag:
 * - misplaced products (e.g. Electric Cycle sitting in regular `16`/`20` instead of `16 E CYCLE`/`20 E CYCLE`,
 *   or Spare Parts sitting inside cycle wheel sizes)
 * - non-inventory / hardware / expense items that should be marked INACTIVE.
 * Never mutates the DB — returns reviewable suggestions for explicit user approval.
 */
export async function POST(req: NextRequest) {
  try {
    await requireFeature("categories", "edit");
    const parsed = auditRequestSchema.safeParse(await req.json().catch(() => null));
    if (!parsed.success) {
      return errorResponse(parsed.error.issues[0]?.message ?? "Invalid audit request", 400);
    }

    const { categoryId, offset = 0, limit = 50 } = parsed.data;

    const [targetCategory, allCategories, totalInCategory, products] = await Promise.all([
      prisma.category.findUnique({
        where: { id: categoryId },
        select: { id: true, name: true, description: true, parent: { select: { name: true } } },
      }),
      prisma.category.findMany({
        where: { isActive: true },
        select: { id: true, name: true, parentId: true },
        orderBy: { name: "asc" },
      }),
      prisma.product.count({ where: { categoryId, status: "ACTIVE" } }),
      prisma.product.findMany({
        where: { categoryId, status: "ACTIVE" },
        select: {
          id: true,
          sku: true,
          name: true,
          hsnCode: true,
          currentStock: true,
          brand: { select: { name: true } },
        },
        orderBy: { name: "asc" },
        skip: offset,
        take: limit,
      }),
    ]);

    if (!targetCategory) return errorResponse("Category not found", 404);
    if (products.length === 0) {
      return successResponse({
        categoryId,
        categoryName: targetCategory.name,
        totalInCategory,
        auditedCount: 0,
        nextOffset: null,
        issues: [],
      });
    }

    const categoryCatalog = allCategories.map((c) => c.name);
    const categoryByName = new Map(allCategories.map((c) => [c.name.trim().toLowerCase(), c]));

    const productRows = products.map((p) => ({
      productId: p.id,
      sku: p.sku,
      name: p.name,
      brand: p.brand?.name ?? "",
      hsn: p.hsnCode ?? "",
    }));

    const aiRes = await runAi({
      purpose: "category.cleanliness_audit",
      system:
        "You audit a bicycle & e-bike retail store catalog (Bharath Cycle Hub). Categories include wheel sizes (12, 14, 16, 20, 24, 26, 27.5, 29, 700C), electric cycle sizes (16 E CYCLE, 20 E CYCLE, E-Cycle), Kids Cycles, MTB, Hybrid, RC Cars, Spare Parts, Accessories, and Uncategorized. Flag ONLY items that clearly do NOT belong in the target category or are store expenses / renovation / hardware / irrelevant dummy items that should be DEACTIVATE.",
      prompt: [
        `Target Category being audited: "${targetCategory.name}"${targetCategory.parent ? ` (Parent: "${targetCategory.parent.name}")` : ""}`,
        `Valid Active Categories in system: ${JSON.stringify(categoryCatalog)}`,
        `Analyze these ${productRows.length} active products currently filed inside "${targetCategory.name}".`,
        `For each product, return action = "KEEP" (fits cleanly), "MOVE" (fits better in a different active category — pick exact name from Valid Active Categories, especially catching E-Cycles inside plain 16/20 that belong in "16 E CYCLE"/"20 E CYCLE", or spares/accessories inside bicycle wheel categories), or "DEACTIVATE" (hardware/expense/service/non-product item). Only suggest moves to exact names in Valid Active Categories.`,
        `Products: ${JSON.stringify(productRows)}`,
      ].join("\n\n"),
      jsonSchema: AUDIT_RESPONSE_SCHEMA as unknown as Record<string, unknown>,
      maxTokens: 6000,
    });

    const rawFindings =
      aiRes.json && typeof aiRes.json === "object" && "findings" in aiRes.json && Array.isArray(aiRes.json.findings)
        ? (aiRes.json.findings as RawAuditFinding[])
        : [];

    const productMap = new Map(products.map((p) => [p.id, p]));
    const issues = rawFindings
      .filter((f) => f.action === "MOVE" || f.action === "DEACTIVATE")
      .map((f) => {
        const prod = productMap.get(f.productId);
        if (!prod) return null;
        const targetCat =
          f.action === "MOVE"
            ? categoryByName.get((f.suggestedCategoryName || "").trim().toLowerCase()) ?? null
            : null;
        // Skip spurious KEEP-disguised-as-MOVE pointing back to same category
        if (f.action === "MOVE" && targetCat?.id === categoryId) return null;
        return {
          productId: prod.id,
          sku: prod.sku,
          name: prod.name,
          brandName: prod.brand?.name ?? null,
          currentStock: prod.currentStock,
          action: f.action,
          suggestedCategoryId: targetCat?.id ?? null,
          suggestedCategoryName: targetCat?.name ?? f.suggestedCategoryName,
          confidence: f.confidence,
          reason: f.reason,
        };
      })
      .filter((x): x is NonNullable<typeof x> => x !== null);

    const nextOffset = offset + products.length < totalInCategory ? offset + products.length : null;
    log.info("category AI audit finished", {
      categoryId,
      auditedCount: products.length,
      flaggedCount: issues.length,
    });

    return successResponse({
      categoryId,
      categoryName: targetCategory.name,
      totalInCategory,
      auditedCount: products.length,
      nextOffset,
      issues,
    });
  } catch (error) {
    if (error instanceof AuthError) return errorResponse(error.message, error.status);
    const aiResp = toAiErrorResponse(error);
    if (aiResp) return aiResp;
    log.error("category AI audit failed", { message: error instanceof Error ? error.message : String(error) });
    return errorResponse("Category AI audit failed", 500);
  }
}
