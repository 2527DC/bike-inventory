import { prisma } from '@/lib/db';
import { getCurrentUser } from '@/lib/auth';
import { getLevelTitle } from '@/lib/xp';
import { Crown, Flame, Zap, Trophy } from 'lucide-react';
import { WorkbenchHeader, KpiTile } from '@/components/ui/workbench';

export default async function LeaderboardPage() {
  const user = await getCurrentUser();

  const entries = await prisma.lmsProgress.findMany({
    include: { user: { select: { name: true } } },
    orderBy: { xp: 'desc' },
  });

  const ranked = entries.map((e, i) => ({
    rank: i + 1,
    userId: e.userId,
    name: e.user.name,
    xp: e.xp,
    level: e.level,
    streak: e.streakDays,
    isMe: e.userId === user?.id,
  }));

  const totalXp = ranked.reduce((sum, e) => sum + e.xp, 0);
  const longestStreak = Math.max(...ranked.map((e) => e.streak), 0);

  const RANK_ICONS = ['🥇', '🥈', '🥉'];

  return (
    <div className="max-w-3xl space-y-4">
      <WorkbenchHeader
        backHref="/staff-lms"
        backLabel="Staff LMS"
        eyebrow="Store Standings"
        title="Leaderboard"
        subtitle="Team XP rankings, certification levels, and active training streaks"
      />

      <div className="grid grid-cols-2 gap-3">
        <KpiTile
          label="Team Total XP"
          value={totalXp.toLocaleString()}
          tone="info"
          icon={<Zap className="h-4 w-4" />}
        />
        <KpiTile
          label="Best Streak"
          value={`${longestStreak}d`}
          tone="warning"
          icon={<Flame className="h-4 w-4" />}
        />
      </div>

      <div className="space-y-2">
        {ranked.map((entry) => {
          const borderClass = entry.isMe
            ? 'border-l-red-700 bg-red-50/30'
            : entry.rank === 1
              ? 'border-l-amber-500 bg-amber-50/20'
              : entry.rank <= 3
                ? 'border-l-slate-700 bg-white'
                : 'border-l-slate-300 bg-white';

          return (
            <div
              key={entry.userId}
              className={`rounded-lg p-3.5 sm:p-4 border border-slate-200 border-l-4 ${borderClass}`}
            >
              <div className="flex items-center gap-3">
                <div className="w-9 text-center shrink-0 tabular-nums">
                  {entry.rank <= 3 ? (
                    <span className="text-xl" aria-label={`Rank ${entry.rank}`}>
                      {RANK_ICONS[entry.rank - 1]}
                    </span>
                  ) : (
                    <span className="text-sm font-bold text-slate-500">#{entry.rank}</span>
                  )}
                </div>
                <div
                  className={`w-9 h-9 rounded-md flex items-center justify-center text-xs font-bold shrink-0 ${
                    entry.isMe ? 'bg-[#185ad8] text-white' : 'bg-[#14243b] text-white'
                  }`}
                  aria-hidden="true"
                >
                  {entry.name.charAt(0).toUpperCase()}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <p className="font-bold text-slate-900 text-sm truncate">
                      {entry.name}
                    </p>
                    {entry.isMe && (
                      <span className="px-1.5 py-0.5 rounded bg-red-100 text-red-800 text-[10px] font-semibold">
                        You
                      </span>
                    )}
                    {entry.rank === 1 && (
                      <Crown className="h-3.5 w-3.5 text-amber-500 shrink-0" aria-hidden="true" />
                    )}
                  </div>
                  <p className="text-xs text-slate-500 tabular-nums">
                    Lvl {entry.level} · {getLevelTitle(entry.level)}
                  </p>
                </div>
                <div className="text-right shrink-0 tabular-nums">
                  <p className="font-bold text-slate-900 text-sm">{entry.xp.toLocaleString()} XP</p>
                  {entry.streak > 0 && (
                    <p className="text-[11px] font-medium text-amber-700 flex items-center justify-end gap-0.5">
                      <span aria-hidden="true">🔥</span> {entry.streak}d
                    </p>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {ranked.length === 0 && (
        <div className="rounded-lg border border-slate-200 bg-white text-center py-14 px-4">
          <Trophy className="h-10 w-10 mx-auto text-slate-300 mb-3" aria-hidden="true" />
          <p className="text-sm font-medium text-slate-700">No one on the leaderboard yet.</p>
          <p className="text-xs text-slate-500 mt-0.5">Start training to claim the top spot!</p>
        </div>
      )}
    </div>
  );
}
