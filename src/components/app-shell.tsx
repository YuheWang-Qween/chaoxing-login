'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import UserAvatar from '@/components/user-avatar';
import { StudentViewToggle } from '@/components/student-view-toggle';
import {
  ChartNoAxesCombined,
  ClipboardList,
  Compass,
  FolderKanban,
  GraduationCap,
  LayoutDashboard,
  LogOut,
  Users,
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
  { href: '/teacher/students', label: '学生管理', icon: GraduationCap },
  { href: '/teacher', label: '项目批阅', icon: Users },
  { href: '/teacher/publish', label: '发布任务', icon: ClipboardList },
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

  const isActive = (href: string) => {
    if (!pathname.startsWith(href)) return false;
    const longerMatch = nav.some(
      (n) => n.href !== href && n.href.startsWith(`${href}/`) && pathname.startsWith(n.href),
    );
    return !longerMatch;
  };

  return (
    <div className="flex min-h-screen flex-col">
      <header className="sticky top-0 z-40 border-b border-border/90 bg-card/95 backdrop-blur-md">
        <div className="mx-auto flex h-[68px] max-w-[1440px] items-center gap-5 px-4 lg:px-7">
          <Link href="/home" className="group flex shrink-0 items-center gap-3">
            <span className="studio-brand-c" aria-hidden="true">C</span>
            <span>
              <span className="block text-[15px] font-semibold leading-6 tracking-wide text-foreground">从 C 到产品</span>
              <span className="hidden text-[10px] tracking-wide text-muted-foreground sm:block">C 语言教育产品开发工坊</span>
            </span>
          </Link>

          <nav aria-label="主导航" className="hidden flex-1 items-center justify-center gap-1 lg:flex">
            {nav.map((item) => {
              const Icon = item.icon;
              const active = isActive(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-current={active ? 'page' : undefined}
                  className={`studio-nav flex items-center gap-2 rounded-full px-3.5 py-2 text-sm font-medium transition-all ${
                    active
                      ? 'text-primary'
                      : 'text-muted-foreground hover:bg-muted/80 hover:text-foreground'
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
              <span className="block max-w-32 truncate text-xs font-medium text-foreground">
                {displayName || '超星用户'}
              </span>
              <span className="block text-[10px] text-muted-foreground">
                {inStudentView ? '学生视角' : role === 'teacher' ? '教师账号' : '学生账号'}
              </span>
            </div>
            <UserAvatar avatarUrl={avatarUrl ?? ''} displayName={displayName} size="sm" />
            {inStudentView ? (
              <Badge className="hidden border-warning/30 bg-warning-soft text-warning hover:bg-warning-soft sm:inline-flex">
                体验中
              </Badge>
            ) : null}
            <Button
              variant="ghost"
              size="icon"
              onClick={logout}
              title="退出登录"
              aria-label="退出登录"
              className="text-muted-foreground hover:text-foreground"
            >
              <LogOut className="h-4 w-4" />
            </Button>
          </div>
        </div>

        <nav aria-label="主导航" className="flex items-center gap-1 overflow-x-auto border-t border-border px-3 py-2 lg:hidden">
          {nav.map((item) => {
            const Icon = item.icon;
            const active = isActive(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                  aria-current={active ? 'page' : undefined}
                className={`studio-nav flex shrink-0 items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium transition-colors ${
                  active ? 'bg-accent text-primary' : 'text-muted-foreground'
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
        <div className="border-b border-warning/25 bg-warning-soft">
          <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-2 px-4 py-2 lg:px-6">
            <p className="text-xs text-warning">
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
