import type { Metadata } from 'next';
import { Inspector } from 'react-dev-inspector';
import { SupabaseConfigProvider } from '@/lib/supabase-config-inject';
import './globals.css';

export const metadata: Metadata = {
  title: {
    default: '教育产品创新工坊',
    template: '%s | 教育产品创新工坊',
  },
  description:
    '基于 C 语言课程知识的教育产品可视化开发与计算思维培养平台：像搭积木一样设计教育产品，在真实任务中掌握程序设计思想。',
  keywords: [
    '教育产品创新工坊',
    'C语言',
    '计算思维',
    '项目式学习',
    '可视化任务流',
    '教育产品开发',
  ],
  authors: [{ name: '超星课程内容部' }],
  openGraph: {
    title: '教育产品创新工坊',
    description: '像搭积木一样设计教育产品，在真实任务中掌握程序设计思想。',
    siteName: '教育产品创新工坊',
    locale: 'zh_CN',
    type: 'website',
  },
  robots: {
    index: true,
    follow: true,
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const isDev = process.env.COZE_PROJECT_ENV === 'DEV';

  return (
    <html lang="zh-CN" suppressHydrationWarning>
      <body className={`antialiased`} suppressHydrationWarning>
        <SupabaseConfigProvider>
          {isDev && <Inspector />}
          {children}
        </SupabaseConfigProvider>
      </body>
    </html>
  );
}
