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
      <Link href="/square" className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 transition-colors hover:text-slate-900">
        <ArrowLeft className="h-3.5 w-3.5" /> 返回项目广场
      </Link>

      <header className="blueprint-grid relative mt-5 overflow-hidden rounded-2xl border border-slate-200 px-6 py-8 shadow-[0_18px_45px_rgba(26,46,72,0.06)] md:px-9 md:py-10">
        <div className="relative max-w-3xl">
          <div className="flex flex-wrap items-center gap-2">
            <Badge className="border-0 bg-[#16324f] text-white hover:bg-[#16324f]">{task.scene}</Badge>
            {task.deadline ? (
              <Badge variant="outline" className="bg-white/80 text-slate-500">截止 {new Date(task.deadline).toLocaleDateString('zh-CN')}</Badge>
            ) : null}
          </div>
          <p className="mt-7 font-mono text-[10px] uppercase tracking-[0.2em] text-primary">Open design brief</p>
          <h1 className="mt-2 text-2xl font-semibold leading-tight tracking-[-0.025em] text-slate-900 md:text-[34px]">{task.title}</h1>
          <p className="mt-4 flex items-center gap-2 text-sm text-slate-600"><Users className="h-4 w-4 text-primary" />面向用户：{task.targetUsers || '教育场景用户'}</p>
        </div>
        <div className="absolute -bottom-7 right-8 hidden font-mono text-[92px] font-semibold leading-none tracking-[-0.08em] text-primary/[0.055] md:block">TASK</div>
      </header>

      <div className="mt-6 grid gap-6 lg:grid-cols-[minmax(0,1fr)_300px]">
        <main className="surface-panel overflow-hidden rounded-2xl bg-white">
          <div className="border-b border-slate-100 px-6 py-5 md:px-8">
            <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-slate-400">Brief details</p>
            <h2 className="mt-1 text-base font-semibold text-slate-900">任务说明</h2>
          </div>
          <div className="divide-y divide-slate-100">
            {sections.map((section, index) => {
              const Icon = section.icon;
              return (
                <section key={section.title} className="grid gap-4 px-6 py-7 md:grid-cols-[52px_minmax(0,1fr)] md:px-8">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#edf2fb] text-primary">
                    <Icon className="h-[18px] w-[18px]" />
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-[10px] text-slate-400">0{index + 1}</span>
                      <h3 className="text-sm font-semibold text-slate-900">{section.title}</h3>
                    </div>
                    <p className="mt-3 whitespace-pre-wrap text-sm leading-7 text-slate-600">{section.content}</p>
                  </div>
                </section>
              );
            })}
          </div>
        </main>

        <aside className="space-y-4 lg:sticky lg:top-24 lg:self-start">
          <div className="surface-panel rounded-2xl p-5">
            <p className="page-kicker">Start here</p>
            <h2 className="mt-2 text-lg font-semibold text-slate-900">准备好开始了吗？</h2>
            <p className="mt-2 text-xs leading-5 text-slate-500">领取后先完成自己的产品构想，再进入需求分析和流程搭建。</p>
            <div className="mt-5">
              {canJoin ? (
                joinedProjectId ? (
                  <Button asChild className="w-full"><Link href={`/workshop/${joinedProjectId}`}>继续做这个项目 <ArrowRight className="h-4 w-4" /></Link></Button>
                ) : (
                  <JoinTaskButton taskId={task.id} />
                )
              ) : (
                <p className="rounded-xl bg-slate-50 px-3 py-2.5 text-xs leading-5 text-slate-500">教师可在教师中心查看学生参与和完成情况。</p>
              )}
            </div>
            {canJoin && joinedProjectId ? <p className="mt-2 text-center text-[10px] text-slate-400">你已经领取过这个任务</p> : null}
          </div>

          {task.recommendedFeatures.length > 0 ? (
            <div className="rounded-2xl border border-[#e7cfa8] bg-[#fff9ef] p-5">
              <h2 className="text-sm font-semibold text-[#67471e]">功能方向</h2>
              <p className="mt-1 text-[11px] text-[#927044]">可以自行增减，不是固定答案。</p>
              <ul className="mt-4 space-y-3">
                {task.recommendedFeatures.map((feature) => (
                  <li key={feature} className="flex items-start gap-2 text-xs leading-5 text-[#76572e]">
                    <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#b1782b]" />{feature}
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
            <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-slate-400">Evaluation</p>
            <h2 className="mt-1 section-heading">作品如何被评价</h2>
          </div>
          <div className="mt-5 grid gap-px overflow-hidden rounded-xl border border-slate-200 bg-slate-200 sm:grid-cols-2 lg:grid-cols-3">
            {task.rubric.map((item, index) => (
              <div key={item.name} className="bg-white p-4">
                <span className="font-mono text-[10px] text-primary">{(index + 1).toString().padStart(2, '0')}</span>
                <p className="mt-2 text-sm font-semibold text-slate-800">{item.name}</p>
                <p className="mt-1.5 text-xs leading-5 text-slate-500">{item.description}</p>
              </div>
            ))}
          </div>
        </section>
      ) : null}
    </div>
  );
}
