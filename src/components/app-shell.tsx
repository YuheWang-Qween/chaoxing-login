'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import UserAvatar from '@/components/user-avatar';
import { StudentViewToggle } from '@/components/student-view-toggle';
import { Workflow, LogOut } from 'lucide-react';
import type { Role } from '@/lib/types';

const STUDENT_NAV = [
  { href: '/home', label: '工作台' },
  { href: '/square', label: '项目广场' },
  { href: '/projects', label: '我的项目' },
  { href: '/knowledge', label: '知识中心' },
  { href: '/exercises', label: '习题练习' },
  { href: '/profile', label: '学习档案' },
];

const TEACHER_NAV = [
  { href: '/home', label: '工作台' },
  { href: '/square', label: '项目广场' },
  { href: '/teacher', label: '教师中心' },
  { href: '/knowledge', label: '知识中心' },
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
      <header className="sticky top-0 z-40 border-b bg-card/95 backdrop-blur">
        <div className="mx-auto flex h-14 max-w-7xl items-center gap-6 px-4 lg:px-6">
          <Link href="/home" className="flex items-center gap-2">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary text-primary-foreground">
              <Workflow className="h-4.5 w-4.5" />
            </span>
            <span className="text-[15px] font-semibold tracking-tight">教育产品创新工坊</span>
          </Link>

          <nav className="hidden flex-1 items-center gap-1 md:flex">
            {nav.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className={`rounded-lg px-3 py-1.5 text-sm font-medium transition-colors ${
                  isActive(item.href)
                    ? 'bg-secondary text-secondary-foreground'
                    : 'text-muted-foreground hover:bg-muted hover:text-foreground'
                }`}
              >
                {item.label}
              </Link>
            ))}
          </nav>

          <div className="ml-auto flex items-center gap-3">
            <UserAvatar avatarUrl={avatarUrl ?? ''} displayName={displayName} size="sm" />
            {inStudentView ? (
              <Badge className="border-[#b07c2a]/40 bg-[#b07c2a]/10 text-[#8a5f1e] hover:bg-[#b07c2a]/10">
                学生视角
              </Badge>
            ) : (
              <Badge variant={role === 'teacher' ? 'default' : 'secondary'}>
                {role === 'teacher' ? '教师' : '学生'}
              </Badge>
            )}
            <span className="hidden max-w-32 truncate text-sm text-muted-foreground sm:inline">
              {displayName}
            </span>
            <Button variant="ghost" size="icon" onClick={logout} title="退出登录">
              <LogOut className="h-4 w-4" />
            </Button>
          </div>
        </div>

        <nav className="flex items-center gap-1 overflow-x-auto border-t px-4 py-2 md:hidden">
          {nav.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className={`shrink-0 rounded-lg px-3 py-1.5 text-sm font-medium transition-colors ${
                isActive(item.href)
                  ? 'bg-secondary text-secondary-foreground'
                  : 'text-muted-foreground'
              }`}
            >
              {item.label}
            </Link>
          ))}
        </nav>
      </header>

      {inStudentView ? (
        <div className="border-b border-[#b07c2a]/30 bg-[#b07c2a]/10">
          <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-2 px-4 py-1.5 lg:px-6">
            <p className="text-xs text-[#8a5f1e]">
              学生视角体验中 —— 正以学生身份浏览与创作，体验数据保留在你的教师账号下，可随时退出。
            </p>
            <StudentViewToggle mode="exit" />
          </div>
        </div>
      ) : null}

      <main className="flex-1">{children}</main>
    </div>
  );
}
