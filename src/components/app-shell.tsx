'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import UserAvatar from '@/components/user-avatar';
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
  children,
}: {
  role: Role;
  displayName: string;
  avatarUrl?: string | null;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const nav = role === 'teacher' ? TEACHER_NAV : STUDENT_NAV;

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
            <Badge variant={role === 'teacher' ? 'default' : 'secondary'}>
              {role === 'teacher' ? '教师' : '学生'}
            </Badge>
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

      <main className="flex-1">{children}</main>
    </div>
  );
}
