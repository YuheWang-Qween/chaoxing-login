'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import UserAvatar from '@/components/user-avatar';
import { StudentViewToggle } from '@/components/student-view-toggle';
import {
  ChartNoAxesCombined,
  Compass,
  FolderKanban,
  LayoutDashboard,
  LogOut,
  School,
  Workflow,
  type LucideIcon,
} from 'lucide-react';
import type { Role } from '@/lib/types';

type NavItem = { href: string; label: string; icon: LucideIcon };

const STUDENT_NAV: NavItem[] = [
  { href: '/home', label: '工作台', icon: LayoutDashboard },
  { href: '/square', label: '项目广场', icon: Compass },
  { href: '/projects', label: '我的项目', icon: FolderKanban },
  { href: '/profile', label: '学习档案', icon: ChartNoAxesCombined },
];

const TEACHER_NAV: NavItem[] = [
  { href: '/home', label: '工作台', icon: LayoutDashboard },
  { href: '/square', label: '项目广场', icon: Compass },
  { href: '/teacher', label: '教师中心', icon: School },
];

export function AppShell({
  role,
  displayName,
  avatarUrl,
  studentView = false,
  children,
}: {
  role: Role;
  displayName: string;
  avatarUrl?: string | null;
  studentView?: boolean;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const inStudentView = role === 'teacher' && studentView;
  const nav = inStudentView || role === 'student' ? STUDENT_NAV : TEACHER_NAV;

  const logout = async () => {
    await fetch('/api/auth/logout', { method: 'POST' });
    router.push('/');
    router.refresh();
  };

  const isActive = (href: string) => pathname === href || pathname.startsWith(`${href}/`);

  return (
    <div className="flex min-h-screen flex-col">
      <header className="sticky top-0 z-40 border-b border-slate-200/90 bg-white/95 backdrop-blur-md">
        <div className="mx-auto flex h-[68px] max-w-[1440px] items-center gap-5 px-4 lg:px-7">
          <Link href="/home" className="group flex shrink-0 items-center gap-3">
            <span className="relative flex h-10 w-10 items-center justify-center rounded-xl bg-[#16324f] text-white shadow-[0_5px_14px_rgba(22,50,79,0.18)] transition-transform group-hover:-translate-y-0.5">
              <Workflow className="h-[19px] w-[19px]" />
              <span className="absolute -right-1 -top-1 h-3 w-3 rounded-full border-2 border-white bg-[#f0a24a]" />
            </span>
            <span className="hidden sm:block">
              <span className="block text-[15px] font-semibold leading-5 tracking-tight text-slate-900">
                教育产品创新工坊
              </span>
              <span className="block font-mono text-[9px] uppercase tracking-[0.18em] text-slate-400">
                Learning Product Studio
              </span>
            </span>
          </Link>

          <nav className="hidden flex-1 items-center justify-center gap-1 lg:flex">
            {nav.map((item) => {
              const Icon = item.icon;
              const active = isActive(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`flex items-center gap-2 rounded-xl px-3.5 py-2 text-sm font-medium transition-all ${
                    active
                      ? 'bg-[#eaf0fb] text-[#2453b3] shadow-[inset_0_0_0_1px_rgba(40,89,197,0.06)]'
                      : 'text-slate-500 hover:bg-slate-100/80 hover:text-slate-900'
                  }`}
                >
                  <Icon className="h-4 w-4" strokeWidth={active ? 2.2 : 1.8} />
                  {item.label}
                </Link>
              );
            })}
          </nav>

          <div className="ml-auto flex items-center gap-2.5">
            <div className="hidden text-right md:block">
              <span className="block max-w-32 truncate text-xs font-medium text-slate-800">
                {displayName || '超星用户'}
              </span>
              <span className="block text-[10px] text-slate-400">
                {inStudentView ? '学生视角' : role === 'teacher' ? '教师账号' : '学生账号'}
              </span>
            </div>
            <UserAvatar avatarUrl={avatarUrl ?? ''} displayName={displayName} size="sm" />
            {inStudentView ? (
              <Badge className="hidden border-[#d79a49]/30 bg-[#fff6e8] text-[#8b5d1e] hover:bg-[#fff6e8] sm:inline-flex">
                体验中
              </Badge>
            ) : null}
            <Button
              variant="ghost"
              size="icon"
              onClick={logout}
              title="退出登录"
              className="text-slate-400 hover:text-slate-800"
            >
              <LogOut className="h-4 w-4" />
            </Button>
          </div>
        </div>

        <nav className="flex items-center gap-1 overflow-x-auto border-t border-slate-100 px-3 py-2 lg:hidden">
          {nav.map((item) => {
            const Icon = item.icon;
            const active = isActive(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex shrink-0 items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition-colors ${
                  active ? 'bg-[#eaf0fb] text-[#2453b3]' : 'text-slate-500'
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                {item.label}
              </Link>
            );
          })}
        </nav>
      </header>

      {inStudentView ? (
        <div className="border-b border-[#e8c993] bg-[#fff8ed]">
          <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-2 px-4 py-2 lg:px-6">
            <p className="text-xs text-[#865d24]">
              学生视角体验中：你看到的是完整学生创作流程，体验数据仍保留在教师账号中。
            </p>
            <StudentViewToggle mode="exit" />
          </div>
        </div>
      ) : null}

      <main className="flex-1">{children}</main>
    </div>
  );
}
