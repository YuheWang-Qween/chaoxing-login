import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { getServerSession } from '@/lib/session';
import { LoginForm } from '@/components/login-form';
import styles from '@/components/login-form.module.css';

export const metadata: Metadata = {
  title: { absolute: '从 C 到产品 · C 语言教育产品开发工坊' },
  description: '用 C 语言开发教育产品，在问题分析、逻辑建模与程序实现中培养计算思维。',
  openGraph: {
    title: '从 C 到产品',
    description: 'C 语言教育产品开发工坊：从产品构想到逻辑设计、代码实现与运行验证。',
  },
};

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
    <main className={styles.page}>
      <LoginForm passcodeError={passcodeError} />
    </main>
  );
}
