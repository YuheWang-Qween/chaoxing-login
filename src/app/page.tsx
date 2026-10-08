import { redirect } from 'next/navigation';
import { getServerSession } from '@/lib/session';
import { LoginForm } from '@/components/login-form';

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const session = await getServerSession();
  if (session) redirect('/home');

  const params = await searchParams;
  const passcodeError = params.error === 'teacher_passcode';

  return (
    <main className="flex min-h-screen items-center justify-center bg-[#eef1f5] px-4 py-8 sm:px-6">
      <LoginForm passcodeError={passcodeError} />
    </main>
  );
}
