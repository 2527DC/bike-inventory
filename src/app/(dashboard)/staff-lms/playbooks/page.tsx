'use client';

// Client component on purpose. This page used to query Prisma as a server component with no
// per-request input, so Next prerendered it at BUILD time and `npm run build` needed a live
// Postgres. It now fetches from GET /api/staff-lms/learning/playbooks, which is already
// guarded by staff_lms_learning / view.
//
// No shape adapter is needed here: this screen reads only id, type, title, description,
// difficulty and checklist, which are spelled identically in the API row and the old
// Prisma row.

import { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  DoorOpen,
  Phone,
  RefreshCw,
  PartyPopper,
  Baby,
  Scale,
  Wrench,
  ChevronRight,
  AlertCircle,
} from 'lucide-react';
import { getDifficultyColor } from '@/lib/utils';
import { apiFetch } from '@/lib/api-client';
import { createLogger } from '@/lib/logger';
import { SkeletonList } from '@/components/ui/skeleton';
import { WorkbenchHeader } from '@/components/ui/workbench';
import type { SerializedLmsScenario } from '@/lib/staff-lms/serialize';

const log = createLogger('staff-lms:playbooks');

const SCENARIO_ICONS: Record<string, typeof DoorOpen> = {
  'walk-in': DoorOpen,
  'phone': Phone,
  'repeat': RefreshCw,
  'festival': PartyPopper,
  'parent': Baby,
  'comparison': Scale,
  'service-upsell': Wrench,
};

export default function PlaybooksPage() {
  const [scenarios, setScenarios] = useState<SerializedLmsScenario[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    apiFetch<SerializedLmsScenario[]>('/api/staff-lms/learning/playbooks')
      .then(setScenarios)
      .catch((e: unknown) => {
        const message = e instanceof Error ? e.message : 'Failed to load playbooks';
        log.error('playbook list load failed', { message });
        setError(message);
      })
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="space-y-4">
      <WorkbenchHeader
        backHref="/staff-lms"
        backLabel="Staff LMS"
        eyebrow="Win-a-Client"
        title="Sales Playbooks"
        subtitle="Master every customer scenario with step-by-step floor checklists"
      />

      {loading ? (
        <SkeletonList count={4} type="card" />
      ) : error ? (
        // The server version could not fail visibly — a throw became a 500 page.
        <div className="rounded-lg border border-red-200 bg-red-50 text-center py-10 px-4">
          <AlertCircle className="h-7 w-7 text-red-500 mx-auto mb-2" aria-hidden="true" />
          <p className="text-sm text-red-800">{error}</p>
        </div>
      ) : scenarios.length === 0 ? (
        <div className="rounded-lg border border-slate-200 bg-white text-center py-10">
          <p className="text-sm text-slate-500">No playbooks yet.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {scenarios.map((scenario) => {
            const Icon = SCENARIO_ICONS[scenario.type] || DoorOpen;
            const checklist = scenario.checklist || [];
            return (
              <Link
                key={scenario.id}
                href={`/staff-lms/playbooks/${scenario.id}`}
                className="group block bg-white rounded-lg border border-slate-200 border-l-4 border-l-slate-900 p-4 hover:border-slate-400 transition-colors focus-ring"
              >
                <div className="flex items-start gap-3.5">
                  <div
                    className="h-10 w-10 rounded-md bg-slate-100 text-slate-700 group-hover:bg-slate-900 group-hover:text-white flex items-center justify-center shrink-0 transition-colors"
                    aria-hidden="true"
                  >
                    <Icon className="h-5 w-5" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <h2 className="font-bold text-slate-900 text-sm">{scenario.title}</h2>
                    <p className="text-xs text-slate-500 mt-0.5 line-clamp-2 leading-relaxed">
                      {scenario.description}
                    </p>
                    <div className="flex items-center gap-2 mt-2.5">
                      <span
                        className={`text-[10px] px-2 py-0.5 rounded font-semibold uppercase tracking-wide ${getDifficultyColor(scenario.difficulty)}`}
                      >
                        {scenario.difficulty}
                      </span>
                      <span className="text-[11px] text-slate-500 tabular-nums">
                        {checklist.length} steps
                      </span>
                    </div>
                  </div>
                  <ChevronRight
                    className="h-4 w-4 text-slate-400 group-hover:text-slate-900 mt-1 shrink-0"
                    aria-hidden="true"
                  />
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
