import { redirect } from 'next/navigation';
import { getCurrentUser } from '@/lib/auth';
import { prisma } from '@/lib/db';
import { userCan } from '@/lib/rbac';
import { getLevelTitle } from '@/lib/xp';
import { Trophy, Users, Activity, Zap, CheckCircle2 } from 'lucide-react';
import { WorkbenchHeader, KpiTile } from '@/components/ui/workbench';

export default async function AdminDashboardPage() {
  const user = await getCurrentUser();
  if (!user || !(await userCan(user.id, 'staff_lms', 'approve'))) redirect('/staff-lms');

  const sevenDaysAgo = new Date();
  sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);

  const [allProgress, quizAttempts, recentActivities, productLogs] =
    await Promise.all([
      prisma.lmsProgress.findMany({
        include: { user: { select: { id: true, name: true } } },
        orderBy: { xp: 'desc' },
      }),
      prisma.lmsQuizAttempt.findMany({
        select: { userId: true, passed: true },
      }),
      prisma.lmsActivityLog.findMany({
        where: { createdAt: { gte: sevenDaysAgo } },
        select: { userId: true, createdAt: true },
      }),
      prisma.lmsActivityLog.findMany({
        where: { activityType: 'product_learned' },
        select: { userId: true },
      }),
    ]);
  const roleplaySessions: { userId: string; completed: boolean }[] = [];

  // Build per-user stats
  const quizByUser = new Map<string, { passed: number; failed: number }>();
  for (const a of quizAttempts) {
    const entry = quizByUser.get(a.userId) || { passed: 0, failed: 0 };
    a.passed ? entry.passed++ : entry.failed++;
    quizByUser.set(a.userId, entry);
  }

  const roleplayByUser = new Map<string, number>();
  for (const s of roleplaySessions) {
    if (s.completed) {
      roleplayByUser.set(s.userId, (roleplayByUser.get(s.userId) || 0) + 1);
    }
  }

  const activeUserIds = new Set(recentActivities.map((a) => a.userId));

  const productsByUser = new Map<string, number>();
  for (const l of productLogs) {
    productsByUser.set(l.userId, (productsByUser.get(l.userId) || 0) + 1);
  }

  // Last active per user from recent activities
  const lastActiveByUser = new Map<string, Date>();
  for (const a of recentActivities) {
    const existing = lastActiveByUser.get(a.userId);
    if (!existing || a.createdAt > existing) {
      lastActiveByUser.set(a.userId, a.createdAt);
    }
  }

  // Weekly chart data (last 7 days)
  const dailyCounts: { label: string; count: number }[] = [];
  for (let i = 6; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    const dayStr = d.toLocaleDateString('en-IN', { weekday: 'short' });
    const count = recentActivities.filter((a) => {
      const ad = new Date(a.createdAt);
      return (
        ad.getDate() === d.getDate() &&
        ad.getMonth() === d.getMonth() &&
        ad.getFullYear() === d.getFullYear()
      );
    }).length;
    dailyCounts.push({ label: dayStr, count });
  }
  const maxCount = Math.max(...dailyCounts.map((d) => d.count), 1);

  const totalMembers = allProgress.length;
  const activeThisWeek = activeUserIds.size;
  const avgXp =
    totalMembers > 0
      ? Math.round(allProgress.reduce((s, p) => s + p.xp, 0) / totalMembers)
      : 0;
  const totalQuizPassed = quizAttempts.filter((a) => a.passed).length;

  const members = allProgress.map((p) => ({
    id: p.user.id,
    name: p.user.name,
    level: p.level,
    xp: p.xp,
    streak: p.streakDays,
    quizzesPassed: quizByUser.get(p.user.id)?.passed || 0,
    practicesDone: roleplayByUser.get(p.user.id) || 0,
    productsStudied: productsByUser.get(p.user.id) || 0,
    lastActive: lastActiveByUser.get(p.user.id) || p.lastActiveDate,
    isActiveThisWeek: activeUserIds.has(p.user.id),
  }));

  return (
    <div className="space-y-5">
      <WorkbenchHeader
        backHref="/staff-lms/admin"
        backLabel="LMS Admin"
        eyebrow="LMS Analytics"
        title="Team Performance"
        subtitle="7-day training engagement, average XP, quiz pass volume, and per-member breakdown"
      />

      {/* Stats row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <KpiTile
          label="Team Members"
          value={totalMembers}
          tone="neutral"
          icon={<Users className="h-4 w-4" />}
        />
        <KpiTile
          label="Active This Week"
          value={activeThisWeek}
          tone="info"
          icon={<Activity className="h-4 w-4" />}
        />
        <KpiTile
          label="Avg XP"
          value={avgXp.toLocaleString()}
          tone="warning"
          icon={<Zap className="h-4 w-4" />}
        />
        <KpiTile
          label="Quizzes Passed"
          value={totalQuizPassed}
          tone="success"
          icon={<CheckCircle2 className="h-4 w-4" />}
        />
      </div>

      {/* Weekly activity chart */}
      <section className="bg-white rounded-lg border border-slate-200 p-4 sm:p-5">
        <h2 className="text-xs font-bold uppercase tracking-[0.04em] text-slate-600 mb-4">
          Weekly Activity (Last 7 Days)
        </h2>
        <div className="flex items-end gap-2.5 h-32">
          {dailyCounts.map((d, i) => (
            <div key={i} className="flex-1 flex flex-col items-center gap-1.5 h-full justify-end">
              <span className="text-[11px] font-semibold text-slate-600 tabular-nums">{d.count}</span>
              <div
                className="w-full bg-[#185ad8] rounded-t transition-all"
                style={{
                  height: `${(d.count / maxCount) * 80}%`,
                  minHeight: d.count > 0 ? '4px' : '0',
                }}
              />
              <span className="text-[11px] text-slate-500">{d.label}</span>
            </div>
          ))}
        </div>
      </section>

      {/* Per-member cards */}
      <section className="space-y-2.5">
        <h2 className="text-xs font-bold uppercase tracking-[0.04em] text-slate-600">
          Team Members ({members.length})
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {members.map((m, idx) => (
            <div
              key={m.id}
              className={`bg-white rounded-lg border border-slate-200 border-l-4 p-4 relative ${
                m.isActiveThisWeek ? 'border-l-green-600' : 'border-l-slate-300'
              }`}
            >
              {idx === 0 && members.length > 1 && (
                <span className="absolute top-3.5 right-3.5 inline-flex items-center gap-1 text-[10px] font-bold text-amber-800 bg-amber-50 border border-amber-200 px-2 py-0.5 rounded">
                  <Trophy className="h-3 w-3" aria-hidden="true" /> Most Active
                </span>
              )}
              <div className="flex items-center gap-3 mb-3.5">
                <div
                  className="w-9 h-9 rounded-md bg-[#14243b] flex items-center justify-center text-white font-bold text-xs shrink-0"
                  aria-hidden="true"
                >
                  {m.name.charAt(0).toUpperCase()}
                </div>
                <div className="min-w-0 pr-20">
                  <p className="font-bold text-slate-900 text-sm truncate">{m.name}</p>
                  <p className="text-xs text-slate-500 tabular-nums">
                    Level {m.level} · {getLevelTitle(m.level)}
                  </p>
                </div>
              </div>
              <div className="grid grid-cols-3 gap-2 pt-3 border-t border-slate-100 text-center">
                {[
                  { label: 'XP', value: m.xp.toLocaleString() },
                  { label: 'Streak', value: `${m.streak}d` },
                  { label: 'Quizzes', value: m.quizzesPassed },
                  { label: 'Practice', value: m.practicesDone },
                  { label: 'Products', value: m.productsStudied },
                  {
                    label: 'Last Active',
                    value: new Date(m.lastActive).toLocaleDateString('en-IN', {
                      day: 'numeric',
                      month: 'short',
                    }),
                  },
                ].map(({ label, value }) => (
                  <div key={label} className="rounded-md bg-slate-50 py-1.5 px-1">
                    <p className="text-xs sm:text-sm font-bold text-slate-900 tabular-nums">{value}</p>
                    <p className="text-[10px] font-medium uppercase tracking-wide text-slate-500">{label}</p>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
