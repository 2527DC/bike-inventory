import { getCurrentUser } from '@/lib/auth';
import { prisma } from '@/lib/db';
import { userCan } from '@/lib/rbac';
import { getLevelTitle, getXpForNextLevel } from '@/lib/xp';
import {
  Flame,
  Zap,
  BookOpen,
  Trophy,
  Swords,
  Bike,
  CheckCircle2,
  ChevronRight,
  ArrowRight,
  Lightbulb,
  Megaphone,
  GraduationCap,
  Settings,
  Clock,
  Play,
  FileText,
  HelpCircle,
  Video,
  Scale,
} from 'lucide-react';
import Link from 'next/link';
import { Badge } from '@/components/ui/badge';
import { WorkbenchHeader, KpiTile } from '@/components/ui/workbench';

export default async function StaffLmsDashboardPage() {
  const user = await getCurrentUser();
  if (!user) return null;

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const [
    progress,
    quizPassedCount,
    totalQuizAttempts,
    activities,
    dailyTip,
    announcements,
    completedLessonsCount,
    totalLessonsCount,
    topLearners,
  ] = await Promise.all([
    prisma.lmsProgress.findUnique({ where: { userId: user.id } }),
    prisma.lmsQuizAttempt.count({ where: { userId: user.id, passed: true } }),
    prisma.lmsQuizAttempt.count({ where: { userId: user.id } }),
    prisma.lmsActivityLog.findMany({
      where: { userId: user.id },
      orderBy: { createdAt: 'desc' },
      take: 6,
    }),
    prisma.lmsDailyTip.findFirst({
      where: {
        isActive: true,
        OR: [{ scheduledFor: today }, { scheduledFor: null }],
      },
      orderBy: { scheduledFor: 'desc' },
    }),
    prisma.lmsAnnouncement.findMany({
      where: {
        isActive: true,
        OR: [{ expiresAt: null }, { expiresAt: { gt: new Date() } }],
      },
      orderBy: { createdAt: 'desc' },
      take: 3,
    }),
    prisma.lmsLessonProgress.count({ where: { userId: user.id, completed: true } }),
    prisma.lmsLesson.count({ where: { isActive: true } }),
    prisma.lmsProgress.findMany({
      orderBy: [{ xp: 'desc' }, { streakDays: 'desc' }],
      take: 5,
    }),
  ]);

  const xp = progress?.xp || 0;
  const level = progress?.level || 1;
  const streak = progress?.streakDays || 0;
  const longestStreak = progress?.longestStreak || 0;
  const nextLevel = getXpForNextLevel(xp);
  const progressPercent = nextLevel.total > 0 ? Math.min((xp / nextLevel.total) * 100, 100) : 100;
  const coursePercent = totalLessonsCount > 0 ? Math.round((completedLessonsCount / totalLessonsCount) * 100) : 0;
  const firstName = (user.name || 'Staff').split(' ')[0];
  const isAdmin = await userCan(user.id, 'staff_lms', 'approve');

  // Find user's rank
  const allRankCount = await prisma.lmsProgress.count({
    where: { xp: { gt: xp } },
  });
  const userRank = allRankCount + 1;

  const activityIcons: Record<string, string> = {
    login: '👋',
    quiz_passed: '✅',
    quiz_failed: '❌',
    roleplay_completed: '🎭',
    video_watched: '📹',
    scenario_completed: '📋',
    product_learned: '📦',
    achievement_earned: '🏆',
  };

  return (
    <div className="space-y-5">
      {/* ─── Top Operational Bar (S103 W) ─── */}
      <WorkbenchHeader
        eyebrow="Console Module · /staff-lms"
        title="Staff LMS"
        badge={
          <div className="flex items-center gap-1.5 flex-wrap">
            <Badge variant="default" className="tabular-nums">
              Lvl {level} · {getLevelTitle(level)}
            </Badge>
            {streak > 0 && (
              <Badge variant="warning" className="tabular-nums">
                <Flame className="h-3 w-3 mr-1" aria-hidden="true" />
                {streak}d Streak
              </Badge>
            )}
          </div>
        }
        subtitle={`Welcome back, ${firstName}! Sharpen product knowledge, master objection handling, and climb the team ranks.`}
        actions={
          <Link
            href="/staff-lms/quizzes"
            className="min-h-[44px] px-4 rounded-lg bg-[#185ad8] hover:bg-[#1047b3] text-white text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors focus-ring"
          >
            <Play className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
            <span>Start Daily Training</span>
          </Link>
        }
      />

      {/* ─── Current Standing (5-Metric Strip — S103 W) ─── */}
      <section aria-labelledby="current-standing-heading" className="space-y-2">
        <div className="flex items-center justify-between gap-2">
          <h2
            id="current-standing-heading"
            className="text-[11px] font-semibold uppercase tracking-[0.06em] text-slate-500"
          >
            Current Standing
          </h2>
          <span className="text-[11px] text-slate-500 tabular-nums">
            {nextLevel.needed > 0
              ? `${nextLevel.needed.toLocaleString()} XP to Level ${level + 1} (${Math.round(progressPercent)}%)`
              : 'Max Level Reached'}
          </span>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
          <KpiTile
            label="Total XP"
            value={`${xp.toLocaleString()} XP`}
            hint={`Lvl ${level} · ${getLevelTitle(level)}`}
            tone="info"
            icon={<Zap className="h-4 w-4" />}
          />
          <KpiTile
            label="Training Streak"
            value={`${streak} Days`}
            hint={`Best: ${longestStreak} days`}
            tone={streak > 0 ? 'warning' : 'neutral'}
            icon={<Flame className="h-4 w-4" />}
          />
          <KpiTile
            label="Course Progress"
            value={`${coursePercent}%`}
            hint={`${completedLessonsCount}/${totalLessonsCount} Lessons Done`}
            tone="neutral"
            icon={<BookOpen className="h-4 w-4" />}
          />
          <KpiTile
            label="Quizzes Passed"
            value={quizPassedCount}
            hint={`${totalQuizAttempts} total attempts`}
            tone="success"
            icon={<CheckCircle2 className="h-4 w-4" />}
          />
          <KpiTile
            label="Team Rank"
            value={`#${userRank}`}
            hint="Top Performer Board"
            tone="danger"
            icon={<Trophy className="h-4 w-4" />}
            className="col-span-2 md:col-span-1"
          />
        </div>
      </section>

      {/* ─── Main 8/4 Two-Column LMS Grid (S103 W) ─── */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* LEFT COLUMN (Span 8) */}
        <div className="lg:col-span-8 space-y-5">
          {/* Core Modules Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <Link
              href="/staff-lms/learning"
              className="group rounded-lg border border-slate-200 bg-white p-4 sm:p-5 hover:border-slate-400 transition-colors flex flex-col justify-between gap-4 focus-ring"
            >
              <div className="space-y-2.5">
                <div className="flex items-center justify-between">
                  <span
                    className="h-9 w-9 rounded-md bg-slate-100 text-slate-700 group-hover:bg-[#185ad8] group-hover:text-white inline-flex items-center justify-center transition-colors"
                    aria-hidden="true"
                  >
                    <GraduationCap className="h-4 w-4" />
                  </span>
                  <ArrowRight
                    className="h-4 w-4 text-slate-400 group-hover:text-[#185ad8] group-hover:translate-x-0.5 transition-all"
                    aria-hidden="true"
                  />
                </div>
                <div>
                  <h3 className="font-bold text-slate-900 text-sm">Structured Learning</h3>
                  <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                    Structured course tracks, module lessons, and weekly test certifications.
                  </p>
                </div>
              </div>
              <span className="text-xs font-semibold text-[#185ad8] inline-flex items-center gap-1">
                Start Learning <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
              </span>
            </Link>

            <Link
              href="/staff-lms/product-learning"
              className="group rounded-lg border border-slate-200 bg-white p-4 sm:p-5 hover:border-[#185ad8] transition-colors flex flex-col justify-between gap-4 focus-ring"
            >
              <div className="space-y-2.5">
                <div className="flex items-center justify-between">
                  <span
                    className="h-9 w-9 rounded-md bg-slate-100 text-slate-700 group-hover:bg-[#185ad8] group-hover:text-white inline-flex items-center justify-center transition-colors"
                    aria-hidden="true"
                  >
                    <Bike className="h-4 w-4" />
                  </span>
                  <ArrowRight
                    className="h-4 w-4 text-slate-400 group-hover:text-[#185ad8] group-hover:translate-x-0.5 transition-all"
                    aria-hidden="true"
                  />
                </div>
                <div>
                  <h3 className="font-bold text-slate-900 text-sm">Product Knowledge</h3>
                  <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                    E-Cycles, MTBs, specifications, talking points, customer objections &amp; showroom view.
                  </p>
                </div>
              </div>
              <span className="text-xs font-semibold text-[#185ad8] inline-flex items-center gap-1">
                Explore Bikes <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
              </span>
            </Link>

            <Link
              href="/staff-lms/practice"
              className="group rounded-lg border border-slate-200 bg-white p-4 sm:p-5 hover:border-[#185ad8] transition-colors flex flex-col justify-between gap-4 focus-ring"
            >
              <div className="space-y-2.5">
                <div className="flex items-center justify-between">
                  <span
                    className="h-9 w-9 rounded-md bg-slate-100 text-slate-700 group-hover:bg-[#185ad8] group-hover:text-white inline-flex items-center justify-center transition-colors"
                    aria-hidden="true"
                  >
                    <Swords className="h-4 w-4" />
                  </span>
                  <ArrowRight
                    className="h-4 w-4 text-slate-400 group-hover:text-[#185ad8] group-hover:translate-x-0.5 transition-all"
                    aria-hidden="true"
                  />
                </div>
                <div>
                  <h3 className="font-bold text-slate-900 text-sm">Practice &amp; Scenarios</h3>
                  <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                    Interactive customer simulations, parent objections, price negotiations &amp; instant feedback.
                  </p>
                </div>
              </div>
              <span className="text-xs font-semibold text-[#185ad8] inline-flex items-center gap-1">
                Practice Selling <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
              </span>
            </Link>

            <Link
              href="/staff-lms/rank"
              className="group rounded-lg border border-slate-200 bg-white p-4 sm:p-5 hover:border-[#185ad8] transition-colors flex flex-col justify-between gap-4 focus-ring"
            >
              <div className="space-y-2.5">
                <div className="flex items-center justify-between">
                  <span
                    className="h-9 w-9 rounded-md bg-slate-100 text-slate-700 group-hover:bg-[#185ad8] group-hover:text-white inline-flex items-center justify-center transition-colors"
                    aria-hidden="true"
                  >
                    <Trophy className="h-4 w-4" />
                  </span>
                  <ArrowRight
                    className="h-4 w-4 text-slate-400 group-hover:text-[#185ad8] group-hover:translate-x-0.5 transition-all"
                    aria-hidden="true"
                  />
                </div>
                <div>
                  <h3 className="font-bold text-slate-900 text-sm">Leaderboard &amp; Rank</h3>
                  <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                    Team rankings, earned achievement badges, and monthly performance standings.
                  </p>
                </div>
              </div>
              <span className="text-xs font-semibold text-slate-900 inline-flex items-center gap-1">
                View Rankings <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
              </span>
            </Link>
          </div>

          {/* Quick Training Utilities */}
          <section className="rounded-lg border border-slate-200 bg-white p-4 sm:p-5 space-y-3.5">
            <div>
              <h2 className="text-sm font-bold text-slate-900">Quick Training Utilities</h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Core operational tracks, assessment tools, and quick-reference floor aids
              </p>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {[
                {
                  href: '/staff-lms/playbooks',
                  title: 'Sales Playbooks',
                  sub: 'Checklists & flows',
                  icon: FileText,
                },
                {
                  href: '/staff-lms/quizzes',
                  title: 'Daily Quizzes',
                  sub: 'Test knowledge',
                  icon: HelpCircle,
                },
                {
                  href: '/staff-lms/videos',
                  title: 'Video Modules',
                  sub: 'Watch & learn',
                  icon: Video,
                },
                {
                  href: '/staff-lms/compare',
                  title: 'Bike Comparison',
                  sub: 'Side-by-side specs',
                  icon: Scale,
                },
              ].map((u) => {
                const Icon = u.icon;
                return (
                  <Link
                    key={u.href}
                    href={u.href}
                    className="group min-h-[68px] p-3.5 rounded-lg bg-slate-50 hover:bg-slate-100 border border-slate-200 hover:border-slate-300 transition-colors flex items-center gap-3 focus-ring"
                  >
                    <span
                      className="h-9 w-9 rounded-md bg-white border border-slate-200 text-slate-700 group-hover:bg-slate-900 group-hover:border-slate-900 group-hover:text-white flex items-center justify-center shrink-0 transition-colors"
                      aria-hidden="true"
                    >
                      <Icon className="h-4 w-4" />
                    </span>
                    <div className="flex-1 min-w-0">
                      <p className="text-xs sm:text-sm font-semibold text-slate-900">{u.title}</p>
                      <p className="text-[11px] text-slate-500">{u.sub}</p>
                    </div>
                    <ChevronRight
                      className="h-4 w-4 text-slate-400 group-hover:text-slate-900 shrink-0"
                      aria-hidden="true"
                    />
                  </Link>
                );
              })}
            </div>
          </section>

          {/* Daily Sales Tip */}
          {dailyTip && (
            <div className="rounded-lg border border-amber-200 border-l-4 border-l-amber-500 bg-amber-50/50 p-4">
              <div className="flex items-start gap-3">
                <div
                  className="h-8 w-8 rounded-md bg-amber-100 text-amber-800 flex items-center justify-center shrink-0"
                  aria-hidden="true"
                >
                  <Lightbulb className="h-4 w-4" />
                </div>
                <div className="flex-1 min-w-0">
                  <span className="text-[11px] font-bold uppercase tracking-[0.04em] text-amber-800">
                    Daily Sales Trigger · {dailyTip.category}
                  </span>
                  <p className="text-xs sm:text-sm text-slate-900 font-medium mt-1 leading-relaxed">
                    {dailyTip.content}
                  </p>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* RIGHT COLUMN (Span 4): Leaderboard, Announcements, Activity & Admin Shortcut */}
        <div className="lg:col-span-4 space-y-5">
          {/* Top 5 Team Leaderboard */}
          <section className="rounded-lg border border-slate-200 bg-white p-4 sm:p-5 space-y-3.5">
            <div className="flex items-center justify-between gap-2">
              <div>
                <h2 className="text-sm font-bold text-slate-900 flex items-center gap-1.5">
                  <Trophy className="h-4 w-4 text-[#185ad8]" aria-hidden="true" />
                  Team Top Performers
                </h2>
                <p className="text-[11px] text-slate-500">Store XP Standings</p>
              </div>
              <Link
                href="/staff-lms/rank"
                className="text-xs font-semibold text-[#185ad8] hover:underline focus-ring rounded"
              >
                View all
              </Link>
            </div>
            <div className="space-y-2">
              {topLearners.map((item, idx) => {
                const isMe = item.userId === user.id;
                return (
                  <div
                    key={item.id}
                    className={`flex items-center justify-between p-2.5 rounded-lg text-xs border ${
                      isMe
                        ? 'bg-[#edf4ff] border-[#9cbeff] font-semibold'
                        : 'bg-slate-50 border-slate-100'
                    }`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span
                        className={`h-6 w-6 rounded-full flex items-center justify-center font-bold text-[11px] tabular-nums shrink-0 ${
                          isMe
                            ? 'bg-[#185ad8] text-white'
                            : idx === 0
                              ? 'bg-[#14243b] text-white'
                              : 'bg-slate-200 text-slate-700'
                        }`}
                      >
                        {idx + 1}
                      </span>
                      <span className="truncate text-slate-900">
                        {isMe ? 'You' : `Learner ${item.userId.slice(0, 4)}`}
                      </span>
                    </div>
                    <span className="font-bold text-slate-900 tabular-nums shrink-0">
                      {item.xp.toLocaleString()} XP
                    </span>
                  </div>
                );
              })}
            </div>
          </section>

          {/* Store & Training Announcements */}
          {announcements.length > 0 && (
            <section className="rounded-lg border border-slate-200 bg-white p-4 sm:p-5 space-y-3">
              <h2 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                <Megaphone className="h-4 w-4 text-slate-700" aria-hidden="true" />
                Store &amp; Training Announcements
              </h2>
              <div className="space-y-2">
                {announcements.map((a) => (
                  <div key={a.id} className="p-3 rounded-lg bg-slate-50 border border-slate-200">
                    <p className="text-xs font-bold text-slate-900">{a.title}</p>
                    <p className="text-xs text-slate-600 mt-0.5 leading-relaxed">{a.content}</p>
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* Recent Training Activity */}
          <section className="rounded-lg border border-slate-200 bg-white p-4 sm:p-5 space-y-3">
            <h2 className="text-sm font-bold text-slate-900 flex items-center gap-1.5">
              <Clock className="h-4 w-4 text-slate-500" aria-hidden="true" />
              Recent Activity
            </h2>
            {activities.length === 0 ? (
              <div className="py-6 px-3 bg-slate-50 border border-slate-100 rounded-lg text-center">
                <p className="text-xs font-semibold text-slate-700">No activity logged yet today.</p>
                <p className="text-[11px] text-slate-500 mt-0.5">
                  Start a quiz or view a module to record training points.
                </p>
              </div>
            ) : (
              <div className="divide-y divide-slate-100">
                {activities.map((act) => (
                  <div
                    key={act.id}
                    className="flex items-center justify-between text-xs py-2 first:pt-0 last:pb-0"
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <span aria-hidden="true">{activityIcons[act.activityType] || '⚡'}</span>
                      <span className="text-slate-700 truncate capitalize">
                        {act.activityType.replace(/_/g, ' ')}
                      </span>
                    </div>
                    {act.xpEarned > 0 && (
                      <span className="text-green-700 font-bold text-[11px] tabular-nums shrink-0">
                        +{act.xpEarned} XP
                      </span>
                    )}
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* Administration Shortcut */}
          {isAdmin && (
            <section className="rounded-lg border border-slate-200 border-l-4 border-l-slate-900 bg-white p-4">
              <p className="text-[11px] font-semibold uppercase tracking-[0.06em] text-slate-500 mb-2">
                Administration Shortcut
              </p>
              <Link
                href="/staff-lms/admin"
                className="group flex items-center justify-between gap-3 p-3 rounded-lg bg-slate-50 hover:bg-slate-100 border border-slate-200 transition-colors focus-ring"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <span
                    className="h-9 w-9 rounded-md bg-[#14243b] text-white flex items-center justify-center shrink-0"
                    aria-hidden="true"
                  >
                    <Settings className="h-4 w-4" />
                  </span>
                  <div className="min-w-0">
                    <span className="text-xs font-bold text-slate-900 block">
                      Staff LMS Content Management
                    </span>
                    <span className="text-[11px] text-slate-500 block">
                      Manage curriculum, lessons, playbooks &amp; videos
                    </span>
                  </div>
                </div>
                <ArrowRight
                  className="h-4 w-4 text-slate-400 group-hover:text-slate-900 group-hover:translate-x-0.5 transition-all shrink-0"
                  aria-hidden="true"
                />
              </Link>
            </section>
          )}
        </div>
      </div>
    </div>
  );
}
