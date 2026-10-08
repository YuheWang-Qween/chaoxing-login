import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { getServerSession } from '@/lib/session';
import { AppShell } from '@/components/app-shell';
import { STUDENT_VIEW_COOKIE, isStudentViewCookie } from '@/lib/student-view';

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const session = await getServerSession();
  if (!session) redirect('/');

  const studentView =
    session.profile.role === 'teacher' &&
    isStudentViewCookie((await cookies()).get(STUDENT_VIEW_COOKIE)?.value);

  return (
    <AppShell
      role={session.profile.role}
      displayName={session.profile.displayName ?? ''}
      avatarUrl={session.profile.avatarUrl}
      studentView={studentView}
    >
      {children}
    </AppShell>
  );
}
