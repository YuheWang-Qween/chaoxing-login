import { redirect } from 'next/navigation';
import { getServerSession } from '@/lib/session';
import { AppShell } from '@/components/app-shell';

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const session = await getServerSession();
  if (!session) redirect('/');

  return (
    <AppShell
      role={session.profile.role}
      displayName={session.profile.displayName ?? ''}
      avatarUrl={session.profile.avatarUrl}
    >
      {children}
    </AppShell>
  );
}
