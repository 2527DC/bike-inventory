import { getCurrentUser } from '@/lib/auth';
import { prisma } from '@/lib/db';
import { getLevelTitle, getXpForNextLevel } from '@/lib/xp';
import { LogoutButton } from './logout-button';
import { Zap, Flame, HelpCircle, Play, Video, Award, Calendar } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { WorkbenchHeader, KpiTile } from '@/components/ui/workbench';

export default async function ProfilePage() {
  const user = await getCurrentUser();
  if (!user) return null;

  const [progress, achievements, earned, quizCount, activities] = await Promise.all([
    prisma.lmsProgress.findUnique({ where: { userId: user.id } }),
    prisma.lmsAchievement.findMany({ orderBy: { criteriaValue: 'asc' } }),
    prisma.lmsUserAchievement.findMany({ where: { userId: user.id }, include: { achievement: true } }),
    prisma.lmsQuizAttempt.count({ where: { userId: user.id, passed: true } }),
    prisma.lmsActivityLog.findMany({ where: { userId: user.id }, orderBy: { createdAt: 'desc' }, take: 10 }),
  ]);
  const roleplayCount = 0;

  const xp = progress?.xp || 0;
  const level = progress?.level || 1;
  const streak = progress?.streakDays || 0;
  const videosWatched = progress?.videosWatched?.length || 0;
  const nextLevel = getXpForNextLevel(xp);
  const progressPercent = nextLevel.total > 0 ? Math.min((xp / nextLevel.total) * 100, 100) : 100;
  const earnedIds = new Set(earned.map((e) => e.achievementId));

  const ACHIEVEMENT_ICONS: Record<string, string> = {
    star: '⭐',
    trophy: '🏆',
    theater: '🎭',
    flame: '🔥',
    fire: '🔥',
    rocket: '🚀',
    play: '▶️',
    'trending-up': '📈',
    award: '🎖️',
    crown: '👑',
  };

  return (
    <div className="max-w-3xl space-y-5 pb-4">
      <WorkbenchHeader
        backHref="/staff-lms"
        backLabel="Staff LMS"
        eyebrow="Learner Standing"
        title="Training Profile"
        subtitle="Earned XP, daily streak, unlocked achievements, and training history"
      />

      <div className="bg-white rounded-lg border border-slate-200 border-l-4 border-l-[#14243b] p-5">
        <div className="flex items-center gap-4">
          <div className="w-14 h-14 bg-[#14243b] rounded-lg flex items-center justify-center text-xl font-bold text-white shrink-0">
            {(user.name || 'User').charAt(0).toUpperCase()}
          </div>
          <div className="flex-1 min-w-0">
            <h2 className="text-lg font-bold text-slate-900">{user.name || 'User'}</h2>
            {/* CurrentUser carries roleId/roleKey/roleName — there is no `role`, so this rendered
                blank. roleName is the display label an admin edits on /team/permissions. */}
            <div className="flex items-center gap-2 flex-wrap mt-1">
              <Badge variant="default">{user.roleName}</Badge>
              <Badge variant="info" className="tabular-nums">
                Level {level} · {getLevelTitle(level)}
              </Badge>
            </div>
          </div>
        </div>

        <div className="mt-4 pt-3.5 border-t border-slate-100">
          <div className="flex items-center justify-between text-xs font-medium text-slate-600 mb-1.5 tabular-nums">
            <span>{xp.toLocaleString()} XP earned</span>
            <span>
              {nextLevel.needed > 0 ? `${nextLevel.needed.toLocaleString()} XP to next level` : 'Max level!'}
            </span>
          </div>
          <div className="w-full bg-slate-100 rounded-full h-2 overflow-hidden">
            <div
              className="bg-[#185ad8] h-full rounded-full transition-all"
              style={{ width: `${progressPercent}%` }}
            />
          </div>
        </div>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
        <KpiTile label="Total XP" value={xp.toLocaleString()} tone="info" icon={<Zap className="h-4 w-4" />} />
        <KpiTile label="Streak" value={`${streak}d`} tone="warning" icon={<Flame className="h-4 w-4" />} />
        <KpiTile label="Quizzes" value={quizCount} tone="success" icon={<HelpCircle className="h-4 w-4" />} />
        <KpiTile label="Practice" value={roleplayCount} tone="neutral" icon={<Play className="h-4 w-4" />} />
        <KpiTile label="Videos" value={videosWatched} tone="neutral" icon={<Video className="h-4 w-4" />} />
        <KpiTile label="Badges" value={earned.length} tone="warning" icon={<Award className="h-4 w-4" />} />
      </div>

      <section className="space-y-2.5">
        <h3 className="text-xs font-bold uppercase tracking-[0.04em] text-slate-600">
          Achievements ({earned.length}/{achievements.length})
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          {achievements.map((ach) => {
            const isEarned = earnedIds.has(ach.id);
            return (
              <div
                key={ach.id}
                className={`rounded-lg p-3.5 border ${
                  isEarned
                    ? 'bg-white border-amber-300 border-l-4 border-l-amber-500'
                    : 'bg-slate-50 border-slate-200 opacity-55'
                }`}
              >
                <div className="flex items-center gap-3">
                  <span className="text-2xl shrink-0" aria-hidden="true">
                    {ACHIEVEMENT_ICONS[ach.icon] || '🏅'}
                  </span>
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-slate-900">{ach.name}</p>
                    <p className="text-[11px] text-slate-500 mt-0.5">{ach.description}</p>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {activities.length > 0 && (
        <section className="space-y-2.5">
          <h3 className="text-xs font-bold uppercase tracking-[0.04em] text-slate-600">Recent Activity</h3>
          <div className="bg-white rounded-lg border border-slate-200 divide-y divide-slate-100">
            {activities.map((a) => (
              <div key={a.id} className="flex items-center gap-3 px-4 py-3">
                <Calendar className="h-4 w-4 text-slate-400 shrink-0" aria-hidden="true" />
                <div className="flex-1 min-w-0">
                  <p className="text-xs sm:text-sm font-medium text-slate-800">
                    {a.activityType
                      .replace(/_/g, ' ')
                      .replace(/\b\w/g, (l: string) => l.toUpperCase())}
                  </p>
                  <p className="text-[11px] text-slate-500 tabular-nums">
                    {new Date(a.createdAt).toLocaleDateString('en-IN', {
                      day: 'numeric',
                      month: 'short',
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                  </p>
                </div>
                {a.xpEarned > 0 && (
                  <span className="text-xs font-bold text-green-700 tabular-nums shrink-0">
                    +{a.xpEarned} XP
                  </span>
                )}
              </div>
            ))}
          </div>
        </section>
      )}

      <LogoutButton />
    </div>
  );
}
