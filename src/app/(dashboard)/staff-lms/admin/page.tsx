import { redirect } from 'next/navigation';
import { getCurrentUser } from '@/lib/auth';
import { prisma } from '@/lib/db';
import { getLevelTitle } from '@/lib/xp';
import Link from 'next/link';
import {
  Package,
  Video,
  BookOpen,
  Users,
  ArrowRight,
  BarChart3,
  Megaphone,
  Lightbulb,
  Settings,
  HelpCircle,
  Search,
  GraduationCap,
} from 'lucide-react';
import { WorkbenchHeader, KpiTile } from '@/components/ui/workbench';

export default async function AdminPage() {
  const user = await getCurrentUser();
  const { userCan } = await import('@/lib/rbac');
  if (!user || !(await userCan(user.id, 'staff_lms', 'approve'))) redirect('/staff-lms');

  const [userCount, productCount, videoCount, quizCount, teamProgress] = await Promise.all([
    prisma.user.count({ where: { isActive: true } }),
    prisma.lmsProduct.count({ where: { isActive: true } }),
    prisma.lmsVideo.count({ where: { isActive: true } }),
    prisma.lmsQuiz.count({ where: { isActive: true } }),
    prisma.lmsProgress.findMany({
      include: { user: { select: { name: true } } },
      orderBy: { xp: 'desc' },
    }),
  ]);

  const links = [
    { href: '/staff-lms/admin/courses', icon: GraduationCap, label: 'Training Modules', desc: 'Course, levels & modules' },
    { href: '/staff-lms/admin/products', icon: Package, label: 'Manage Products', desc: `${productCount} products` },
    { href: '/staff-lms/admin/videos', icon: Video, label: 'Manage Videos', desc: `${videoCount} videos` },
    { href: '/staff-lms/admin/scenarios', icon: BookOpen, label: 'Manage Scenarios', desc: 'Win-a-client playbooks' },
    { href: '/staff-lms/admin/team', icon: Users, label: 'Manage Team', desc: `${userCount} members` },
    { href: '/staff-lms/admin/dashboard', icon: BarChart3, label: 'Performance Dashboard', desc: 'Team analytics' },
    { href: '/staff-lms/admin/announcements', icon: Megaphone, label: 'Announcements', desc: 'Post updates to team' },
    { href: '/staff-lms/admin/tips', icon: Lightbulb, label: 'Daily Tips', desc: 'Manage tip of the day' },
    { href: '/staff-lms/admin/research', icon: Search, label: 'Product Research', desc: 'Add URLs, find videos' },
    { href: '/staff-lms/admin/settings', icon: Settings, label: 'Settings', desc: 'Brands, categories & more' },
  ];

  return (
    <div className="space-y-5">
      <WorkbenchHeader
        backHref="/staff-lms"
        backLabel="Staff LMS"
        eyebrow="LMS Administration"
        title="Content & Team Admin"
        subtitle="Manage training modules, product specs, playbooks, announcements, and team progress"
      />

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <KpiTile label="Employees" value={userCount} tone="neutral" icon={<Users className="h-4 w-4" />} />
        <KpiTile label="Products" value={productCount} tone="info" icon={<Package className="h-4 w-4" />} />
        <KpiTile label="Videos" value={videoCount} tone="neutral" icon={<Video className="h-4 w-4" />} />
        <KpiTile label="Quizzes" value={quizCount} tone="success" icon={<HelpCircle className="h-4 w-4" />} />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {links.map(({ href, icon: Icon, label, desc }) => (
          <Link
            key={href}
            href={href}
            className="group flex items-center gap-3.5 bg-white rounded-lg border border-slate-200 p-4 hover:border-slate-400 transition-colors focus-ring"
          >
            <div
              className="h-10 w-10 rounded-md bg-slate-100 text-slate-700 group-hover:bg-[#185ad8] group-hover:text-white flex items-center justify-center shrink-0 transition-colors"
              aria-hidden="true"
            >
              <Icon className="h-5 w-5" />
            </div>
            <div className="flex-1 min-w-0">
              <p className="font-bold text-slate-900 text-sm">{label}</p>
              <p className="text-xs text-slate-500 tabular-nums mt-0.5">{desc}</p>
            </div>
            <ArrowRight
              className="h-4 w-4 text-slate-400 group-hover:text-[#185ad8] group-hover:translate-x-0.5 transition-all shrink-0"
              aria-hidden="true"
            />
          </Link>
        ))}
      </div>

      <section className="space-y-2.5">
        <h2 className="text-xs font-bold uppercase tracking-[0.04em] text-slate-600 flex items-center gap-1.5">
          <BarChart3 className="h-4 w-4" aria-hidden="true" /> Team Performance
        </h2>
        <div className="bg-white rounded-lg border border-slate-200 divide-y divide-slate-100">
          {teamProgress.map((member) => {
            const daysAgo = Math.floor(
              (Date.now() - new Date(member.lastActiveDate).getTime()) / 86400000
            );
            return (
              <div key={member.userId} className="flex items-center gap-3 px-4 py-3">
                <div
                  className="w-8 h-8 bg-[#14243b] rounded-md flex items-center justify-center text-xs font-bold text-white shrink-0"
                  aria-hidden="true"
                >
                  {member.user.name.charAt(0).toUpperCase()}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-semibold text-slate-900 truncate">{member.user.name}</p>
                  <p className="text-[11px] text-slate-500 tabular-nums">
                    Lvl {member.level} · {getLevelTitle(member.level)} · 🔥 {member.streakDays}d
                  </p>
                </div>
                <div className="text-right tabular-nums shrink-0">
                  <p className="text-sm font-bold text-slate-900">{member.xp.toLocaleString()} XP</p>
                  <p className="text-[11px] text-slate-500">
                    {daysAgo === 0 ? 'Today' : `${daysAgo}d ago`}
                  </p>
                </div>
              </div>
            );
          })}
          {teamProgress.length === 0 && (
            <p className="px-4 py-8 text-center text-slate-500 text-sm">No team activity yet.</p>
          )}
        </div>
      </section>
    </div>
  );
}
