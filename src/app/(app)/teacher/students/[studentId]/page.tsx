import { getServerSession } from '@/lib/session';
import { redirect } from 'next/navigation';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { listAllProjects, listLearningEvents, listStudentRoster } from '@/lib/data';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { ArrowLeft, ArrowRight } from 'lucide-react';

export const metadata = { title: '学情详情' };

const EVENT_LABELS: Record<string, string> = {
  task_join: '领取任务',
  idea_submit: '提交产品构想',
  requirement_confirm: '确认需求清单',
  workflow_save: '保存任务流',
  submit: '提交作品',
  teacher_feedback: '收到教师评价',
  revision_start: '开始优化迭代',
  ai_request: '与 AI 导师交流',
};

const PHASE_LABELS: Record<string, string> = {
  idea: '独立构想',
  analysis: '需求分析',
  build: '搭建实现',
};

function fmtDateTime(iso: string) {
  return new Date(iso).toLocaleString('zh-CN', {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export default async function StudentDetailPage({
  params,
}: {
  params: Promise<{ studentId: string }>;
}) {
  const session = (await getServerSession())!;
  if (session.profile.role !== 'teacher') redirect('/home');
  const { studentId } = await params;

  const [roster, allProjects, events] = await Promise.all([
    listStudentRoster(),
    listAllProjects(),
    listLearningEvents(studentId, 30),
  ]);
  const student = roster.find((r) => r.id === studentId);
  if (!student) notFound();

  const projects = allProjects.filter((p) => p.studentId === studentId);
  const active = projects.filter(
    (p) => p.status === 'idea' || p.status === 'analysis' || p.status === 'build',
  ).length;
  const submitted = projects.filter((p) => p.status === 'submitted').length;
  const graded = projects.filter((p) => p.status === 'graded').length;
  const lastActive = projects.reduce<string | null>(
    (acc, p) => (!acc || p.updatedAt > acc ? p.updatedAt : acc),
    null,
  );

  return (
    <div className="app-page max-w-6xl">
      <Link
        href="/teacher/students"
        className="inline-flex items-center gap-1 text-xs text-muted-foreground transition-colors hover:text-foreground"
      >
        <ArrowLeft className="h-3.5 w-3.5" /> 返回学生管理
      </Link>

      <div className="mt-4 flex items-center gap-3">
        <span className="flex h-12 w-12 items-center justify-center rounded-full bg-primary/10 text-lg font-semibold text-primary">
          {student.displayName.slice(0, 1)}
        </span>
        <div>
          <h1 className="page-title">{student.displayName}</h1>
          <p className="mt-1 text-xs text-muted-foreground">
            {student.studentNumber ?? '未填写学号'}
            {lastActive ? ` · 最近活跃 ${fmtDateTime(lastActive)}` : ' · 暂无创作记录'}
          </p>
        </div>
      </div>

      <div className="mt-6 grid gap-4 sm:grid-cols-4">
        {[
          { label: '项目总数', value: projects.length },
          { label: '进行中', value: active },
          { label: '已提交待评价', value: submitted },
          { label: '已评价', value: graded },
        ].map((s) => (
          <div key={s.label} className="surface-panel rounded-2xl p-4">
            <p className="text-xs text-muted-foreground">{s.label}</p>
            <p className="mt-1 text-xl font-semibold text-foreground">{s.value}</p>
          </div>
        ))}
      </div>

      <h2 className="mt-10 text-sm font-semibold text-foreground">创作项目</h2>
      {projects.length === 0 ? (
        <p className="mt-3 text-sm text-muted-foreground">该学生还没有从项目广场领取任务。</p>
      ) : (
        <div className="mt-3 space-y-3">
          {projects.map((p) => (
            <div
              key={p.id}
              className="surface-panel flex flex-col gap-3 rounded-2xl p-4 sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge variant="outline" className="rounded-full border-primary/40 text-primary">
                    {p.taskScene}
                  </Badge>
                  {p.status === 'submitted' && <Badge className="rounded-full">已提交待评价</Badge>}
                  {p.status === 'graded' && <Badge className="rounded-full">已评价{p.grade ? ` · ${p.grade}` : ''}</Badge>}
                  {(p.status === 'idea' || p.status === 'analysis' || p.status === 'build') && (
                    <Badge variant="secondary" className="rounded-full">
                      进行中 · {PHASE_LABELS[p.currentPhase] ?? p.currentPhase}
                    </Badge>
                  )}
                </div>
                <p className="mt-2 truncate text-sm font-medium text-foreground">
                  {p.productName ?? p.taskTitle}
                </p>
                <p className="text-xs text-muted-foreground">
                  {p.taskTitle} · 更新于 {fmtDateTime(p.updatedAt)}
                </p>
              </div>
              <Button asChild size="sm" variant="outline" className="shrink-0">
                <Link href={`/workshop/${p.id}`}>
                  打开工坊 <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </Button>
            </div>
          ))}
        </div>
      )}

      <h2 className="mt-10 text-sm font-semibold text-foreground">学习轨迹</h2>
      {events.length === 0 ? (
        <p className="mt-3 text-sm text-muted-foreground">暂无学习记录。</p>
      ) : (
        <ul className="mt-3 space-y-3">
          {events.map((e) => (
            <li key={e.id} className="flex items-start gap-3">
              <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-primary" />
              <div>
                <p className="text-xs text-foreground">
                  {EVENT_LABELS[e.eventType] ?? e.eventType}
                  {e.projectName ? ` · ${e.projectName}` : ''}
                </p>
                <p className="text-[11px] text-muted-foreground">{fmtDateTime(e.createdAt)}</p>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
