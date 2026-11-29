import { prisma } from '@/lib/db';
import { getCurrentUser } from '@/lib/auth';
import Link from 'next/link';
import { HelpCircle, Check, RotateCcw, ChevronRight, Zap } from 'lucide-react';
import { getDifficultyColor } from '@/lib/utils';
import { WorkbenchHeader } from '@/components/ui/workbench';

export default async function QuizzesPage() {
  const user = await getCurrentUser();

  const [quizzes, attempts, questions] = await Promise.all([
    prisma.lmsQuiz.findMany({
      where: { isActive: true },
      orderBy: [{ difficulty: 'asc' }, { title: 'asc' }],
    }),
    prisma.lmsQuizAttempt.findMany({
      where: { userId: user!.id },
      select: { quizId: true, score: true, total: true, passed: true },
    }),
    prisma.lmsQuizQuestion.findMany({ select: { quizId: true } }),
  ]);

  const bestAttempts = new Map<string, { score: number; total: number; passed: boolean }>();
  attempts.forEach((a) => {
    const existing = bestAttempts.get(a.quizId);
    if (!existing || a.score > existing.score) {
      bestAttempts.set(a.quizId, { score: a.score, total: a.total, passed: a.passed });
    }
  });

  const qCounts = new Map<string, number>();
  questions.forEach((q) => {
    qCounts.set(q.quizId, (qCounts.get(q.quizId) || 0) + 1);
  });

  const sorted = [...quizzes].sort(
    (a, b) => (bestAttempts.has(a.id) ? 1 : 0) - (bestAttempts.has(b.id) ? 1 : 0)
  );

  return (
    <div className="space-y-4">
      <WorkbenchHeader
        backHref="/staff-lms"
        backLabel="Staff LMS"
        eyebrow="Floor Compliance"
        title="Daily Quizzes"
        subtitle="Test your product and sales knowledge to earn XP"
      />

      {quizzes.length === 0 ? (
        <div className="rounded-lg border border-slate-200 bg-white text-center py-14 px-4">
          <HelpCircle className="h-10 w-10 mx-auto text-slate-300 mb-3" aria-hidden="true" />
          <p className="text-sm text-slate-500">No quizzes available yet.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {sorted.map((quiz) => {
            const best = bestAttempts.get(quiz.id);
            const numQuestions = qCounts.get(quiz.id) || 0;
            const borderClass = best?.passed
              ? 'border-l-green-600'
              : best
                ? 'border-l-amber-500'
                : 'border-l-slate-900';

            return (
              <Link
                key={quiz.id}
                href={`/staff-lms/quizzes/${quiz.id}`}
                className={`group block bg-white rounded-lg border border-slate-200 border-l-4 ${borderClass} p-4 hover:border-slate-400 transition-colors focus-ring`}
              >
                <div className="flex items-start gap-3.5">
                  <div
                    className={`h-10 w-10 rounded-md flex items-center justify-center shrink-0 ${
                      best?.passed
                        ? 'bg-green-50 text-green-700'
                        : 'bg-slate-100 text-slate-700 group-hover:bg-[#185ad8] group-hover:text-white transition-colors'
                    }`}
                    aria-hidden="true"
                  >
                    {best?.passed ? <Check className="h-5 w-5" /> : <HelpCircle className="h-5 w-5" />}
                  </div>
                  <div className="flex-1 min-w-0">
                    <h2 className="font-bold text-slate-900 text-sm">{quiz.title}</h2>
                    {quiz.description && (
                      <p className="text-xs text-slate-500 mt-0.5 line-clamp-2">{quiz.description}</p>
                    )}
                    <div className="flex flex-wrap items-center gap-2 mt-2.5">
                      <span
                        className={`text-[10px] px-2 py-0.5 rounded font-semibold uppercase tracking-wide ${getDifficultyColor(quiz.difficulty)}`}
                      >
                        {quiz.difficulty}
                      </span>
                      <span className="text-[11px] text-slate-500 tabular-nums">
                        {numQuestions} questions
                      </span>
                      <span className="text-[11px] font-semibold text-blue-700 inline-flex items-center gap-0.5 tabular-nums">
                        <Zap className="h-3 w-3" aria-hidden="true" /> {quiz.xpReward} XP
                      </span>
                    </div>
                    {best && (
                      <div className="mt-2 flex items-center gap-2.5 tabular-nums">
                        <span
                          className={`text-xs font-semibold ${
                            best.passed ? 'text-green-700' : 'text-amber-700'
                          }`}
                        >
                          Best: {Math.round((best.score / best.total) * 100)}%
                        </span>
                        {!best.passed && (
                          <span className="text-[11px] font-semibold text-amber-700 inline-flex items-center gap-1">
                            <RotateCcw className="h-3 w-3" aria-hidden="true" /> Retry
                          </span>
                        )}
                      </div>
                    )}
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
