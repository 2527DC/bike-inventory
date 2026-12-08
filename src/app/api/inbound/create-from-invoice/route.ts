export const dynamic = "force-dynamic";
export const runtime = "nodejs";
export const maxDuration = 60;

import { NextRequest, NextResponse } from "next/server";
import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/db";
import { errorResponse, successResponse } from "@/lib/api-utils";
import { requireFeature, AuthError } from "@/lib/auth-helpers";
import { getBooks } from "@/lib/integrations";
import { getStorage } from "@/lib/storage";
import { buildKey } from "@/lib/storage/upload-policy";
import { nextSequence } from "@/lib/sequence";
import { ibSeedSql } from "@/lib/inbound/sequence";
import { createLogger } from "@/lib/logger";

const log = createLogger("inbound:create-from-invoice");
const SKU_KEY = "PRODUCT_SKU_NUMBER";

class ImportError extends Error {
  constructor(message: string, readonly status = 400) { super(message); }
}

interface InvoiceLine {
  id?: string;
  name: string;
  hsn?: string | null;
  quantity: number;
  rate: number;
  gstPercent?: number;
  taxAmount?: number;
  matchedProductId?: string | null;
  proposedSku?: string | null;
  sellingPrice?: number | null;
  brandId?: string | null;
  categoryId?: string | null;
}

interface Body {
  vendorId: string;
  invoiceNumber: string;
  invoiceDate: string;
  dueDate?: string | null;
  referenceNumber?: string | null;
  lineItems: InvoiceLine[];
  taxType?: "IGST" | "CGST_SGST";
  totals: { grandTotal: number };
  unit?: string;
  salesAccountId?: string;
  purchaseAccountId?: string;
  inventoryAccountId?: string;
  fileBase64?: string | null;
  fileName?: string | null;
}

function dateOnly(value: string, label: string): Date {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) throw new ImportError(`${label} must be a valid date`);
  const date = new Date(`${value}T00:00:00.000Z`);
  if (Number.isNaN(date.getTime()) || date.toISOString().slice(0, 10) !== value) {
    throw new ImportError(`${label} must be a valid date`);
  }
  return date;
}

export async function POST(req: NextRequest) {
  const resolvedDuringRun: Array<{
    id?: string;
    productId: string;
    productName: string;
    sku: string;
    zohoItemId: string;
  }> = [];

  try {
    const user = await requireFeature("inbound", "create");
    const body = (await req.json()) as Body;
    const invoiceNumber = body.invoiceNumber?.trim();
    if (!body.vendorId || !invoiceNumber) throw new ImportError("Select a vendor and enter the supplier invoice number");
    const billDate = dateOnly(body.invoiceDate, "Invoice date");
    const dueDate = body.dueDate ? dateOnly(body.dueDate, "Due date") : billDate;
    if (!Array.isArray(body.lineItems) || body.lineItems.length === 0) throw new ImportError("The invoice needs at least one item");
    for (const [i, li] of body.lineItems.entries()) {
      if (!li.name?.trim() || !Number.isInteger(li.quantity) || li.quantity < 1 || !Number.isFinite(li.rate) || li.rate < 0) {
        throw new ImportError(`Line ${i + 1}: enter a name, whole quantity and valid purchase rate`);
      }
    }

    const vendor = await prisma.vendor.findUnique({
      where: { id: body.vendorId },
      select: { id: true, name: true, gstin: true, zohoVendorId: true },
    });
    if (!vendor) throw new ImportError("Selected vendor no longer exists", 404);

    // A retry after local completion returns the same inbound; it never posts again to Zoho.
    const existingBill = await prisma.vendorBill.findUnique({
      where: { vendorId_billNo: { vendorId: vendor.id, billNo: invoiceNumber } },
      include: { inboundShipment: { select: { id: true, shipmentNo: true } } },
    });
    if (existingBill?.inboundShipment) {
      if (Math.abs(existingBill.amount - body.totals.grandTotal) > 1) {
        throw new ImportError(`Invoice ${invoiceNumber} already exists for ${vendor.name} with a different total`, 409);
      }
      return successResponse({
        inboundShipmentId: existingBill.inboundShipment.id,
        shipmentNo: existingBill.inboundShipment.shipmentNo,
        vendorBillId: existingBill.id,
        zohoBillId: existingBill.zohoBillId,
        zohoBillNumber: existingBill.zohoBillNumber,
        notice: "This supplier invoice was already imported to Inbound.",
      });
    }

    const books = await getBooks();
    if (!books) throw new ImportError("Zoho Books is not connected. Connect it in Settings → Integrations before syncing this invoice.", 409);
    const config = await prisma.integrationConfig.findUnique({
      where: { provider: "ZOHO_BOOKS" }, select: { organizationId: true },
    });
    const organizationId = config?.organizationId;
    if (!organizationId) throw new ImportError("Zoho Books organization ID is missing. Check Settings → Integrations.", 409);

    // Preserve the original invoice before any Zoho write. A failed storage setup must not
    // leave a remote bill that the user believes was never submitted.
    if (!body.fileBase64 || !body.fileName || !/\.(pdf|png|jpe?g|webp)$/i.test(body.fileName)) {
      throw new ImportError("Attach the original supplier invoice PDF or image");
    }
    const fileBytes = Buffer.from(body.fileBase64, "base64");
    if (!fileBytes.length || fileBytes.length > 15 * 1024 * 1024) throw new ImportError("Invoice file must be between 1 byte and 15 MB");
    const extension = body.fileName.split(".").pop()!.toLowerCase();
    const mime = extension === "pdf" ? "application/pdf" : extension === "png" ? "image/png" : extension === "webp" ? "image/webp" : "image/jpeg";
    const storage = await getStorage();
    const fileUrl = await storage.put(buildKey("inbound/invoices/", body.fileName), fileBytes, mime);

    let zohoVendorId = vendor.zohoVendorId;
    if (!zohoVendorId) {
      const result = await books.searchContacts(vendor.gstin || vendor.name, "vendor");
      const matched = (result.contacts || []).find((contact) =>
        (vendor.gstin && contact.gst_no?.trim().toLowerCase() === vendor.gstin.trim().toLowerCase()) ||
        contact.contact_name.trim().toLowerCase() === vendor.name.trim().toLowerCase()
      );
      zohoVendorId = matched?.contact_id || null;
      if (!zohoVendorId) {
        const created = await books.createContact({ name: vendor.name, gstin: vendor.gstin || undefined });
        zohoVendorId = created.contact?.contact_id || null;
      }
      if (!zohoVendorId) throw new ImportError(`Could not link vendor ${vendor.name} to Zoho Books`);
      await prisma.vendor.update({ where: { id: vendor.id }, data: { zohoVendorId } });
    }

    const needsCreation = body.lineItems.some((li) => !li.matchedProductId);
    const accounts = needsCreation ? await books.listItemAccounts() : [];
    const accountIds = new Set(accounts.map((a) => a.account_id));
    const itemAccounts = [body.salesAccountId, body.purchaseAccountId, body.inventoryAccountId];
    if (needsCreation && (!body.unit?.trim() || itemAccounts.some((id) => !id || !accountIds.has(id)))) {
      throw new ImportError("New items need a unit and valid Zoho Books sales, purchase, and inventory accounts");
    }

    const processed: Array<InvoiceLine & { productId: string; zohoItemId: string; sku: string; productName: string }> = [];
    const seenNewSkus = new Set<string>();
    const preloadedProducts = new Map<string, Awaited<ReturnType<typeof prisma.product.findUnique<{ where: { id: string }; include: { brand: true } }>>>>();
    const skusToLookup: string[] = [];

    for (const [index, li] of body.lineItems.entries()) {
      const local = li.matchedProductId
        ? await prisma.product.findUnique({ where: { id: li.matchedProductId }, include: { brand: true } })
        : null;
      if (li.matchedProductId && !local) throw new ImportError(`Line ${index + 1}: matched product no longer exists`, 409);
      if (local) preloadedProducts.set(local.id, local);

      if (!local?.zohoItemId) {
        const candidateSku = local?.sku || li.proposedSku?.trim() || "";
        if (candidateSku) {
          if (!local) {
            if (seenNewSkus.has(candidateSku)) {
              throw new ImportError(`Line ${index + 1}: duplicate SKU ${candidateSku} on this invoice`, 409);
            }
            seenNewSkus.add(candidateSku);
          }
          skusToLookup.push(candidateSku);
        }
      }
    }

    const zohoBySku = skusToLookup.length > 0 ? await books.findItemsByExactSkus(skusToLookup) : new Map();

    const resolvedDuringRun: Array<{
    id?: string;
    productId: string;
    productName: string;
    sku: string;
    zohoItemId: string;
  }> = [];

  try {
      for (const [index, li] of body.lineItems.entries()) {
        const local = li.matchedProductId ? (preloadedProducts.get(li.matchedProductId) ?? null) : null;
        let itemId = local?.zohoItemId || null;
        const sku = local?.sku || li.proposedSku?.trim() || "";

        if (itemId) {
          const detail = await books.getItem(itemId);
          if (String(detail.item?.status || "active").toLowerCase() !== "active") {
            throw new ImportError(`Line ${index + 1}: Zoho item ${sku} is inactive. Activate or choose another item.`, 409);
          }
        } else if (sku) {
          const sameSku = zohoBySku.get(sku) ?? [];
          if (sameSku.length > 1) throw new ImportError(`Line ${index + 1}: SKU ${sku} matches multiple Zoho items`, 409);
          if (sameSku.length === 1) {
            const found = sameSku[0];
            if (found.status?.toLowerCase() !== "active") {
              throw new ImportError(`Line ${index + 1}: SKU ${sku} belongs to inactive Zoho item ${found.name}`, 409);
            }
            if (found.name.trim().toLowerCase() !== (local?.name || li.name).trim().toLowerCase()) {
              throw new ImportError(`Line ${index + 1}: SKU ${sku} already belongs to Zoho item ${found.name}`, 409);
            }
            itemId = found.item_id;
          }
        }

        let productId = local?.id;
        let productName = local?.name || li.name.trim();

        // Retry safety: if an earlier attempt created both the Zoho item and local Product,
        // reuse that Product instead of crashing on Product.sku uniqueness.
        if (!productId && sku && itemId) {
          const existingLocal = await prisma.product.findUnique({
            where: { sku },
            select: { id: true, name: true, zohoItemId: true },
          });
          if (existingLocal) {
            if (
              existingLocal.zohoItemId === itemId &&
              existingLocal.name.trim().toLowerCase() === li.name.trim().toLowerCase()
            ) {
              productId = existingLocal.id;
              productName = existingLocal.name;
            } else {
              throw new ImportError(`Line ${index + 1}: SKU ${sku} already belongs to local product ${existingLocal.name}`, 409);
            }
          }
        }

        if (!itemId) {
          if (!/^[1-9][0-9]*$/.test(sku)) {
            throw new ImportError(`Line ${index + 1}: select an existing product or enter a numeric SKU from Settings → Product SKU`);
          }
          const sellingPrice = local?.sellingPrice || li.sellingPrice;
          if (!sellingPrice || !Number.isFinite(sellingPrice) || sellingPrice <= 0) {
            throw new ImportError(`Line ${index + 1}: enter a selling price for the new Zoho item`);
          }
          if (!local) {
            const skuOwner = await prisma.product.findUnique({ where: { sku }, select: { id: true, name: true } });
            if (skuOwner) throw new ImportError(`Line ${index + 1}: SKU ${sku} already belongs to local product ${skuOwner.name}`, 409);
            if (!li.brandId || !li.categoryId) throw new ImportError(`Line ${index + 1}: choose a brand and category for the new product`);
            const claimed = await prisma.counter.updateMany({
              where: { key: SKU_KEY, current: Number(sku) - 1 }, data: { current: Number(sku) },
            });
            if (claimed.count !== 1) throw new ImportError(`Line ${index + 1}: SKU ${sku} is no longer the next available number. Reload the review.`, 409);
          }
          const brand = local?.brand || (li.brandId
            ? await prisma.brand.findUnique({ where: { id: li.brandId } }) : null);
          if (!brand) throw new ImportError(`Line ${index + 1}: choose a valid brand`);
          const created = await books.createItem({
            name: local?.name || li.name.trim(), sku, unit: body.unit!.trim(),
            sellingPrice, costPrice: li.rate,
            salesAccountId: body.salesAccountId!,
            purchaseAccountId: body.purchaseAccountId!,
            inventoryAccountId: body.inventoryAccountId!,
            hsnCode: li.hsn, brand: brand.name,
            vendorId: zohoVendorId,
          });
          itemId = created.item?.item_id || null;
          if (!itemId) throw new ImportError(`Line ${index + 1}: Zoho did not return an item ID for ${sku}`, 502);
        }

        if (local && !local.zohoItemId) {
          await prisma.product.update({ where: { id: local.id }, data: { zohoItemId: itemId } });
        }
        if (!productId) {
          const [brand, category] = await Promise.all([
            prisma.brand.findUnique({ where: { id: li.brandId! }, select: { id: true } }),
            prisma.category.findUnique({ where: { id: li.categoryId! }, select: { id: true } }),
          ]);
          if (!brand || !category) throw new ImportError(`Line ${index + 1}: brand or category no longer exists`, 409);
          const product = await prisma.product.create({
            data: {
              name: li.name.trim(), sku, zohoItemId: itemId,
              brandId: brand.id, categoryId: category.id,
              costPrice: li.rate, sellingPrice: li.sellingPrice!, mrp: li.sellingPrice!,
              hsnCode: li.hsn || null, gstRate: li.gstPercent || 0,
              reorderVendorId: vendor.id,
            },
            select: { id: true, name: true },
          });
          productId = product.id;
          productName = product.name;
        }
        processed.push({ ...li, productId: productId!, zohoItemId: itemId!, sku, productName });
        resolvedDuringRun.push({
          id: li.id,
          productId: productId!,
          productName,
          sku,
          zohoItemId: itemId!,
        });
      }
    } catch (stepError) {
      throw stepError;
    }

    // Link an existing remote bill on retry, rather than posting it twice.
    const matches = await books.searchBills({ billNumber: invoiceNumber, vendorId: zohoVendorId });
    const existingRemote = (matches.bills || []).find((bill) =>
      bill.bill_number?.trim().toLowerCase() === invoiceNumber.toLowerCase() && bill.vendor_id === zohoVendorId
    );
    if (existingRemote?.total !== undefined && Math.abs(Number(existingRemote.total) - body.totals.grandTotal) > 1) {
      throw new ImportError(`Zoho bill ${invoiceNumber} exists for this vendor with a different total`, 409);
    }
    const createdBill = existingRemote ? null : await books.createBill({
      vendorId: zohoVendorId, vendorName: vendor.name,
      billNo: invoiceNumber, billDate: body.invoiceDate, dueDate: body.dueDate || body.invoiceDate,
      referenceNumber: body.referenceNumber || undefined,
      gstNo: vendor.gstin || undefined, taxType: body.taxType,
      lineItems: processed.map((li) => ({
        name: li.name.trim(), itemId: li.zohoItemId,
        quantity: li.quantity, rate: li.rate,
        gstPercent: li.gstPercent || 0, hsn: li.hsn || undefined,
      })),
    });
    const zohoBillId = existingRemote?.bill_id || createdBill?.bill?.bill_id;
    const zohoBillNumber = existingRemote?.bill_number || createdBill?.bill?.bill_number || invoiceNumber;
    if (!zohoBillId) throw new ImportError("Zoho Books did not return a bill ID. Check Zoho before retrying.", 502);

    const firstBrandId = await prisma.product.findUnique({ where: { id: processed[0].productId }, select: { brandId: true } });
    if (!firstBrandId) throw new ImportError("The first invoice product could not be found", 500);
    const brandIds = await prisma.product.findMany({
      where: { id: { in: processed.map((p) => p.productId) } }, select: { brandId: true },
    });
    let shipmentBrandId = firstBrandId.brandId;
    if (brandIds.some((p) => p.brandId !== shipmentBrandId)) {
      const placeholder = await prisma.brand.findFirst({ where: { name: { equals: "Unbranded", mode: "insensitive" } }, select: { id: true } });
      if (!placeholder) throw new ImportError("Mixed-brand invoice needs the seeded Unbranded brand", 409);
      shipmentBrandId = placeholder.id;
    }
    const brand = await prisma.brand.findUnique({ where: { id: shipmentBrandId }, select: { leadDays: true } });
    const expected = new Date(billDate);
    expected.setUTCDate(expected.getUTCDate() + (brand?.leadDays || 7));
    const prefix = `IB-${new Date().getFullYear()}${String(new Date().getMonth() + 1).padStart(2, "0")}`;
    const shipmentNo = `${prefix}-${await nextSequence(prisma, prefix, 4, ibSeedSql(prefix))}`;

    const result = await prisma.$transaction(async (tx) => {
      const vendorBill = existingBill
        ? await tx.vendorBill.update({ where: { id: existingBill.id }, data: {
            zohoBillId, zohoBillNumber, zohoOrganizationId: organizationId,
          } })
        : await tx.vendorBill.create({ data: {
            vendorId: vendor.id, billNo: invoiceNumber, billDate, dueDate,
            amount: body.totals.grandTotal,
            zohoBillId, zohoBillNumber, zohoOrganizationId: organizationId,
          } });
      const shipment = await tx.inboundShipment.create({
        data: {
          shipmentNo, brandId: shipmentBrandId, billNo: invoiceNumber,
          billDate, expectedDeliveryDate: expected,
          totalAmount: body.totals.grandTotal, totalItems: processed.length,
          createdById: user.id, vendorBillId: vendorBill.id, zohoBillId,
          billPdfUrl: extension === "pdf" ? fileUrl : null,
          billImageUrl: extension === "pdf" ? null : fileUrl,
          lineItems: { create: processed.map((li) => ({
            productName: li.name.trim(), productId: li.productId, sku: li.sku,
            quantity: li.quantity, rate: li.rate,
            gstPercent: li.gstPercent || 0, gstAmount: li.taxAmount || 0,
            amount: li.quantity * li.rate + (li.taxAmount || 0),
            hsn: li.hsn || null,
          })) },
        },
      });
      return { vendorBill, shipment };
    });

    if (createdBill && fileBytes.length) {
      const resolvedDuringRun: Array<{
    id?: string;
    productId: string;
    productName: string;
    sku: string;
    zohoItemId: string;
  }> = [];

  try { await books.attachFileToBill(zohoBillId, body.fileName, fileBytes); }
      catch (error) { log.warn("bill created but attachment failed", { zohoBillId, error: error instanceof Error ? error.message : String(error) }); }
    }
    log.info("invoice imported to inbound", { shipmentId: result.shipment.id, zohoBillId, vendorBillId: result.vendorBill.id });
    return successResponse({
      inboundShipmentId: result.shipment.id,
      shipmentNo: result.shipment.shipmentNo,
      vendorBillId: result.vendorBill.id,
      zohoBillId, zohoBillNumber,
      notice: existingRemote ? "Existing Zoho bill linked to Inbound." : null,
    }, 201);
  } catch (error) {
    if (error instanceof AuthError) return errorResponse(error.message, error.status);
    const resolvedLines = resolvedDuringRun.map((p) => ({
      id: p.id,
      matchedProductId: p.productId,
      matchedProductName: p.productName,
      matchedProductSku: p.sku,
      zohoItemId: p.zohoItemId,
    }));
    const withResolved = (message: string, status: number) =>
      resolvedLines.length > 0
        ? NextResponse.json({ error: message, resolvedLines }, { status })
        : errorResponse(message, status);
    if (error instanceof ImportError) return withResolved(error.message, error.status);
    log.error("invoice import failed", { error: error instanceof Error ? error.message : String(error) });
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
      return withResolved("The invoice, SKU, or Zoho bill is already linked. Reload Inbound and review the existing record.", 409);
    }
    return withResolved(error instanceof Error ? error.message : "Could not import the invoice", 502);
  }
}
