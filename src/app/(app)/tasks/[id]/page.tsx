import Link from 'next/link';
import { cookies } from 'next/headers';
import { notFound } from 'next/navigation';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { JoinTaskButton } from '@/components/join-task-button';
import { getTask, listStudentProjects } from '@/lib/data';
import { getServerSession } from '@/lib/session';
import { STUDENT_VIEW_COOKIE, isStudentViewCookie } from '@/lib/student-view';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  ListChecks,
  Target,
  Users,
} from 'lucide-react';

export const metadata = { title: '任务详情' };

export default async function TaskDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const task = await getTask(id);
  if (!task) notFound();

  const session = (await getServerSession())!;
  const studentView =
    session.profile.role === 'teacher' &&
    isStudentViewCookie((await cookies()).get(STUDENT_VIEW_COOKIE)?.value);
  const canJoin = session.profile.role === 'student' || studentView;

  let joinedProjectId: string | null = null;
  if (canJoin) {
    const projects = await listStudentProjects(session.userId);
    joinedProjectId = projects.find((project) => project.taskId === task.id)?.id ?? null;
  }

  const sections = [
    { icon: BookOpen, title: '任务背景', content: task.background },
    { icon: Target, title: '要解决的问题', content: task.problem },
    { icon: ListChecks, title: '任务要求', content: task.requirements },
    { icon: CheckCircle2, title: '完成标准', content: task.completionCriteria },
  ];

  return (
    <div className="app-page max-w-6xl">
      <Link href="/square" className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground transition-colors hover:text-foreground">
        <ArrowLeft className="h-3.5 w-3.5" /> 返回项目广场
      </Link>

      <header className="blueprint-grid studio-cover relative mt-5 overflow-hidden rounded-2xl border border-border px-6 py-8 shadow-none md:px-9 md:py-10">
        <div className="relative max-w-3xl">
          <div className="flex flex-wrap items-center gap-2">
            <Badge className="border-0 bg-primary text-primary-foreground hover:bg-primary/85">{task.scene}</Badge>
            {task.deadline ? (
              <Badge variant="outline" className="bg-card/80 text-muted-foreground">截止 {new Date(task.deadline).toLocaleDateString('zh-CN')}</Badge>
            ) : null}
          </div>
          <p className="mt-7 text-[11px] tracking-wide text-primary">项目任务</p>
          <h1 className="mt-2 text-2xl font-semibold leading-tight tracking-[-0.025em] text-foreground md:text-[34px]">{task.title}</h1>
          <p className="mt-4 flex items-center gap-2 text-sm text-secondary-foreground"><Users className="h-4 w-4 text-primary" />面向用户：{task.targetUsers || '教育场景用户'}</p>
        </div>
      </header>

      <div className="mt-6 grid gap-6 lg:grid-cols-[minmax(0,1fr)_300px]">
        <main className="surface-panel overflow-hidden rounded-2xl bg-card">
          <div className="border-b border-border px-6 py-5 md:px-8">
            <p className="text-[11px] tracking-wide text-muted-foreground">阅读任务</p>
            <h2 className="mt-1 text-base font-semibold text-foreground">任务说明</h2>
          </div>
          <div className="divide-y divide-border">
            {sections.map((section, index) => {
              const Icon = section.icon;
              return (
                <section key={section.title} className="grid gap-4 px-6 py-7 md:grid-cols-[52px_minmax(0,1fr)] md:px-8">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-accent text-primary">
                    <Icon className="h-[18px] w-[18px]" />
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-[10px] text-muted-foreground">0{index + 1}</span>
                      <h3 className="text-sm font-semibold text-foreground">{section.title}</h3>
                    </div>
                    <p className="mt-3 whitespace-pre-wrap text-sm leading-7 text-secondary-foreground">{section.content}</p>
                  </div>
                </section>
              );
            })}
          </div>
        </main>

        <aside className="space-y-4 lg:sticky lg:top-24 lg:self-start">
          <div className="surface-panel rounded-2xl p-5">
            <p className="page-kicker">开始创作</p>
            <h2 className="mt-2 text-lg font-semibold text-foreground">准备好开始了吗？</h2>
            <p className="mt-2 text-xs leading-5 text-muted-foreground">领取后先完成自己的产品构想，再进入需求分析和流程搭建。</p>
            <div className="mt-5">
              {canJoin ? (
                joinedProjectId ? (
                  <Button asChild className="w-full"><Link href={`/workshop/${joinedProjectId}`}>继续做这个项目 <ArrowRight className="h-4 w-4" /></Link></Button>
                ) : (
                  <JoinTaskButton taskId={task.id} />
                )
              ) : (
                <p className="rounded-xl bg-muted px-3 py-2.5 text-xs leading-5 text-muted-foreground">教师可在教师中心查看学生参与和完成情况。</p>
              )}
            </div>
            {canJoin && joinedProjectId ? <p className="mt-2 text-center text-[10px] text-muted-foreground">你已经领取过这个任务</p> : null}
          </div>

          {task.recommendedFeatures.length > 0 ? (
            <div className="rounded-2xl border border-warning/25 bg-warning-soft p-5">
              <h2 className="text-sm font-semibold text-warning">功能方向</h2>
              <p className="mt-1 text-[11px] text-warning">可以自行增减，不是固定答案。</p>
              <ul className="mt-4 space-y-3">
                {task.recommendedFeatures.map((feature) => (
                  <li key={feature} className="flex items-start gap-2 text-xs leading-5 text-warning">
                    <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-warning" />{feature}
                  </li>
                ))}
              </ul>
            </div>
          ) : null}
        </aside>
      </div>

      {task.rubric.length > 0 ? (
        <section className="mt-6 surface-panel rounded-2xl p-6 md:p-8">
          <div>
            <p className="text-[11px] tracking-wide text-muted-foreground">评价标准</p>
            <h2 className="mt-1 section-heading">作品如何被评价</h2>
          </div>
          <div className="mt-5 grid gap-px overflow-hidden rounded-xl border border-border bg-muted sm:grid-cols-2 lg:grid-cols-3">
            {task.rubric.map((item, index) => (
              <div key={item.name} className="bg-card p-4">
                <span className="font-mono text-[10px] text-primary">{(index + 1).toString().padStart(2, '0')}</span>
                <p className="mt-2 text-sm font-semibold text-foreground">{item.name}</p>
                <p className="mt-1.5 text-xs leading-5 text-muted-foreground">{item.description}</p>
              </div>
            ))}
          </div>
        </section>
      ) : null}
    </div>
  );
}
