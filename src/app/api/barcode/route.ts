import { NextRequest, NextResponse } from "next/server";
import { generateBarcodePng } from "@/lib/barcode";
import type { BarcodeType } from "@/lib/barcode";
import { requireFeature, AuthError } from "@/lib/auth-helpers";
import { successResponse, errorResponse } from "@/lib/api-utils";

function normalizeBarcodeType(raw?: string | null): BarcodeType {
  const lower = (raw || "code128").toLowerCase();
  if (lower === "qrcode" || lower === "qr") return "qrcode";
  if (lower === "ean13") return "ean13";
  return "code128";
}

export async function GET(req: NextRequest) {
  try {
    await requireFeature("barcode", "view");
    const text = req.nextUrl.searchParams.get("text")?.trim();
    const type = normalizeBarcodeType(req.nextUrl.searchParams.get("type"));
    const format = req.nextUrl.searchParams.get("format");

    if (!text) {
      return errorResponse("Text is required", 400);
    }

    const image = await generateBarcodePng({
      text,
      type,
      scale: type === "qrcode" ? 5 : 3,
      height: type === "qrcode" ? 5 : 12,
    });

    if (format === "json") {
      return successResponse({ image, text, type });
    }

    const base64Data = image.replace(/^data:image\/png;base64,/, "");
    const buffer = Buffer.from(base64Data, "base64");
    return new NextResponse(buffer, {
      status: 200,
      headers: {
        "Content-Type": "image/png",
        "Cache-Control": "public, max-age=3600",
      },
    });
  } catch (error) {
    if (error instanceof AuthError) return errorResponse(error.message, error.status);
    return errorResponse(
      error instanceof Error ? error.message : "Barcode generation failed",
      500
    );
  }
}

export async function POST(req: NextRequest) {
  try {
    await requireFeature("barcode", "create");
    const body = await req.json();
    const { text, type: rawType } = body as {
      text: string;
      type?: string;
    };
    const type = normalizeBarcodeType(rawType);

    if (!text) {
      return errorResponse("Text is required", 400);
    }

    const image = await generateBarcodePng({
      text,
      type,
      scale: type === "qrcode" ? 5 : 3,
      height: type === "qrcode" ? 5 : 12,
    });

    return successResponse({ image, text, type });
  } catch (error) {
    if (error instanceof AuthError) return errorResponse(error.message, error.status);
    return errorResponse(
      error instanceof Error ? error.message : "Barcode generation failed",
      500
    );
  }
}
