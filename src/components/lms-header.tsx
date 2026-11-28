'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { User, Settings } from 'lucide-react';

export function LmsHeader({ userName, isAdmin }: { userName: string; isAdmin: boolean }) {
  const pathname = usePathname();
  const normalizedPath = pathname.replace(/^\/staff-lms/, '') || '/';

  const titles: Record<string, string> = {
    '/': 'BCH Training',
    '/learning': 'Structured Learning',
    '/learn': 'Structured Learning',
    '/products': 'Product Academy',
    '/product-learning': 'Product Academy',
    '/playbooks': 'Win-a-Client',
    '/practice': 'AI Practice',
    '/videos': 'Video Training',
    '/quizzes': 'Quizzes',
    '/leaderboard': 'Leaderboard',
    '/rank': 'Leaderboard',
    '/profile': 'My Profile',
    '/admin/research': 'Product Research',
    '/admin/dashboard': 'Performance Dashboard',
    '/admin': 'Admin Panel',
    '/compare': 'Compare Products',
    '/flashcards': 'Objection Flashcards',
    '/showroom': 'Showroom',
  };

  const title =
    Object.entries(titles).find(([path]) =>
      path === '/' ? normalizedPath === '/' : normalizedPath.startsWith(path)
    )?.[1] || 'BCH Training';

  return (
    <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-xs border-b border-slate-200">
      <div className="flex items-center justify-between h-14 px-4 max-w-5xl mx-auto gap-3">
        <div className="min-w-0">
          <p className="text-[10px] font-semibold uppercase tracking-[0.06em] text-slate-400 leading-none mb-0.5">
            Staff Learning Console
          </p>
          <h1 className="text-sm sm:text-base font-bold tracking-tight text-slate-900 leading-tight">
            {title}
          </h1>
        </div>
        <div className="flex items-center gap-1.5 shrink-0">
          {isAdmin && (
            <Link
              href="/staff-lms/admin"
              aria-label="LMS Admin Panel"
              className="min-h-[44px] min-w-[44px] sm:min-h-[36px] sm:min-w-[36px] inline-flex items-center justify-center rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-600 hover:text-slate-900 transition-colors focus-ring"
            >
              <Settings className="h-4 w-4" aria-hidden="true" />
            </Link>
          )}
          <Link
            href="/staff-lms/profile"
            aria-label={userName ? `${userName} training profile` : 'My training profile'}
            className="min-h-[44px] min-w-[44px] sm:min-h-[36px] sm:min-w-[36px] inline-flex items-center justify-center rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-600 hover:text-slate-900 transition-colors focus-ring"
          >
            <User className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>
      </div>
    </header>
  );
}
