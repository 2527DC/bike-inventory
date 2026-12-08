export const dynamic = "force-dynamic";

import { prisma } from "@/lib/db";
import { requireFeature, AuthError } from "@/lib/auth-helpers";
import { errorResponse, successResponse } from "@/lib/api-utils";
import { getBooks } from "@/lib/integrations";

export async function GET() {
  try {
    await requireFeature("inbound", "create");
    const books = await getBooks();
    if (!books) return errorResponse("Zoho Books is not connected. Connect it in Settings → Integrations before uploading an invoice.", 409);
    const [accountsResult, brands, categories, counter] = await Promise.all([
      books.listItemAccounts().then(
        (list) => ({ ok: true as const, list }),
        (err: unknown) => ({ ok: false as const, message: err instanceof Error ? err.message : String(err) })
      ),
      prisma.brand.findMany({ where: { isActive: true }, select: { id: true, name: true }, orderBy: { name: "asc" } }),
      prisma.category.findMany({ where: { isActive: true }, select: { id: true, name: true }, orderBy: { name: "asc" } }),
      prisma.counter.findUnique({ where: { key: "PRODUCT_SKU_NUMBER" }, select: { current: true } }),
    ]);

    if (!accountsResult.ok) {
      const msg = accountsResult.message;
      const isScopeError = /not authorized|unauthorized|permission|scope/i.test(msg);
      return errorResponse(
        isScopeError
          ? `Zoho Books token lacks permission to read Chart of Accounts (${msg}). Reconnect Zoho Books in Settings → Integrations with scope ZohoBooks.fullaccess.all.`
          : `Zoho Books error while loading accounts: ${msg}`,
        isScopeError ? 403 : 502
      );
    }

    return successResponse({
      accounts: accountsResult.list.map((a) => ({ id: a.account_id, name: a.account_name, type: a.account_type })),
      brands,
      categories,
      nextSku: counter ? String(counter.current + 1) : null,
    });
  } catch (error) {
    if (error instanceof AuthError) return errorResponse(error.message, error.status);
    return errorResponse(error instanceof Error ? error.message : "Could not load Zoho item settings", 502);
  }
}
