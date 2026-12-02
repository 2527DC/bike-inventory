'use client';

// Client component on purpose. This page used to query Prisma as a server component with no
// per-request input, so Next prerendered it at BUILD time and `npm run build` needed a live
// Postgres. It now fetches from the same guarded endpoint the rest of the app uses.

import { useEffect, useState } from 'react';
import { AlertCircle } from 'lucide-react';
import { ProductList } from './product-list';
import { apiFetch } from '@/lib/api-client';
import { createLogger } from '@/lib/logger';
import { SkeletonList } from '@/components/ui/skeleton';
import { WorkbenchHeader } from '@/components/ui/workbench';
import { toClientProduct, byPriceThenName, type ApiLmsProduct } from '@/lib/staff-lms/to-client-product';
import type { LmsProduct } from '@/types/lms';

const log = createLogger('staff-lms:products');

export default function ProductsPage() {
  const [products, setProducts] = useState<LmsProduct[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    apiFetch<ApiLmsProduct[]>('/api/staff-lms/products')
      .then((rows) => setProducts(rows.map(toClientProduct).sort(byPriceThenName)))
      .catch((e: unknown) => {
        const message = e instanceof Error ? e.message : 'Failed to load products';
        log.error('product list load failed', { message });
        setError(message);
      })
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="space-y-4">
      <WorkbenchHeader
        backHref="/staff-lms"
        backLabel="Staff LMS"
        eyebrow="Product Academy"
        title="Product Knowledge"
        subtitle="Specifications, talking points, and objection responses across every bicycle model"
      />

      {loading ? (
        <SkeletonList count={5} type="card" />
      ) : error ? (
        // The server version could not fail visibly — a throw became a 500 page. These two states
        // are what docs/agents/frontend-engineer.md requires of any component that fetches.
        <div className="rounded-lg border border-red-200 bg-red-50 text-center py-10 px-4">
          <AlertCircle className="h-7 w-7 text-red-500 mx-auto mb-2" aria-hidden="true" />
          <p className="text-sm text-red-800">{error}</p>
        </div>
      ) : products.length === 0 ? (
        <div className="rounded-lg border border-slate-200 bg-white text-center py-10">
          <p className="text-sm text-slate-500">No products yet.</p>
        </div>
      ) : (
        <ProductList products={products} />
      )}
    </div>
  );
}
