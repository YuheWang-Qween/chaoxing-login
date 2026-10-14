import { getServerSession } from '@/lib/session';
import { redirect } from 'next/navigation';
import Link from 'next/link';
import { listAllProjects, listStudentRoster } from '@/lib/data';
import { Card, CardContent } from '@/components/ui/card';
import type { StudentProjectInfo } from '@/lib/types';
import { AddStudentsForm } from '@/components/teacher/add-students-form';
import { ArrowRight } from 'lucide-react';

export const metadata = { title: '学生管理' };

function fmtDate(iso: string) {
  return new Date(iso).toLocaleDateString('zh-CN', { month: 'short', day: 'numeric' });
}

export default async function TeacherStudentsPage() {
  const session = (await getServerSession())!;
  if (session.profile.role !== 'teacher') redirect('/home');

  const [roster, projects] = await Promise.all([listStudentRoster(), listAllProjects()]);
  const byStudent = new Map<string, StudentProjectInfo[]>();
  for (const p of projects) {
    const list = byStudent.get(p.studentId) ?? [];
    list.push(p);
    byStudent.set(p.studentId, list);
  }

  const stats = [
    { label: '学生总数', value: roster.length },
    { label: '参与创作', value: roster.filter((r) => byStudent.has(r.id)).length },
    { label: '项目总数', value: projects.length },
    { label: '待评价作品', value: projects.filter((p) => p.status === 'submitted').length },
  ];

  return (
    <div className="app-page max-w-6xl">
      <p className="page-kicker">教学管理</p>
      <h1 className="page-title mt-2">学生管理</h1>
      <p className="page-lede">查看班级学生名单与学情总览，点击学生进入学情详情。</p>

      <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {stats.map((s) => (
          <Card key={s.label}>
            <CardContent className="p-5">
              <p className="text-xs text-muted-foreground">{s.label}</p>
              <p className="mt-1 text-2xl font-semibold text-foreground">{s.value}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="mt-8 grid gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
        <div className="min-w-0">
          {roster.length === 0 ? (
            <p className="text-sm text-muted-foreground">还没有学生账号加入班级，可在右侧添加学生。</p>
          ) : (
            <div className="space-y-3">
              {roster.map((student) => {
            const list = byStudent.get(student.id) ?? [];
            const active = list.filter(
              (p) => p.status === 'idea' || p.status === 'analysis' || p.status === 'build',
            ).length;
            const graded = list.filter((p) => p.status === 'graded').length;
            const lastActive = list.reduce<string | null>(
              (acc, p) => (!acc || p.updatedAt > acc ? p.updatedAt : acc),
              null,
            );
            return (
              <Link
                key={student.id}
                href={`/teacher/students/${student.id}`}
                className="surface-panel flex items-center justify-between gap-4 rounded-2xl p-4 transition-colors hover:border-primary/40"
              >
                <div className="flex min-w-0 items-center gap-3">
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-primary/10 text-sm font-semibold text-primary">
                    {student.displayName.slice(0, 1)}
                  </span>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-foreground">{student.displayName}</p>
                    <p className="text-xs text-muted-foreground">{student.studentNumber ?? '未填写学号'}</p>
                  </div>
                </div>
                <div className="flex shrink-0 items-center gap-4 text-xs text-muted-foreground sm:gap-6">
                  <span>{list.length} 个项目</span>
                  <span>进行中 {active}</span>
                  <span>已评价 {graded}</span>
                  <span className="hidden sm:inline">最近活跃 {lastActive ? fmtDate(lastActive) : '—'}</span>
                  <ArrowRight className="h-4 w-4" />
                </div>
              </Link>
            );
          })}
            </div>
          )}
        </div>
        <div className="lg:sticky lg:top-24 lg:self-start">
          <AddStudentsForm />
        </div>
      </div>
    </div>
  );
}
