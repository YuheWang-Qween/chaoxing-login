import Link from 'next/link';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { getServerSession } from '@/lib/session';
import { listAllProjects, listPublishedTasks } from '@/lib/data';
import { ArrowRight, ClipboardList, Compass, Users } from 'lucide-react';

export const metadata = { title: '项目广场' };

export default async function SquarePage() {
  const session = (await getServerSession())!;
  const tasks = await listPublishedTasks();

  if (session.profile.role === 'teacher') {
    const projects = await listAllProjects();
    const stats = new Map<string, { students: Set<string>; submitted: number }>();
    for (const p of projects) {
      const s = stats.get(p.taskId) ?? { students: new Set<string>(), submitted: 0 };
      s.students.add(p.studentId);
      if (p.status === 'submitted' || p.status === 'graded') s.submitted += 1;
      stats.set(p.taskId, s);
    }

    return (
      <div className="app-page">
        <section className="blueprint-grid studio-cover relative overflow-hidden rounded-2xl border border-border px-6 py-8 shadow-none md:px-9 md:py-10">
          <div className="relative max-w-2xl">
            <p className="page-kicker">C 语言教育产品开发工坊</p>
            <h1 className="page-title mt-2">项目广场</h1>
            <p className="page-lede">管理你发布的创作任务，跟进学生的领取与完成情况。</p>
          </div>
        </section>

        <div className="mt-8 flex items-end justify-between gap-4">
          <div>
            <h2 className="section-heading">已发布任务</h2>
            <p className="mt-1 text-xs text-muted-foreground">学生从广场领取任务开展创作，完成情况在项目批阅中查看。</p>
          </div>
          <div className="flex shrink-0 items-center gap-3">
            <span className="text-xs text-muted-foreground">共 {tasks.length} 项任务</span>
            <Button asChild size="sm"><Link href="/teacher/publish"><ClipboardList className="h-4 w-4" /> 发布新任务</Link></Button>
          </div>
        </div>

        {tasks.length === 0 ? (
          <div className="empty-state mt-4">
            <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-accent text-primary"><ClipboardList className="h-5 w-5" /></span>
            <p className="mt-4 text-sm font-semibold text-foreground">还没有发布任务</p>
            <p className="mt-1 text-xs text-muted-foreground">发布第一项创作任务，学生就能在广场领取。</p>
            <Button asChild className="mt-4" size="sm"><Link href="/teacher/publish"><ClipboardList className="h-4 w-4" /> 发布新任务</Link></Button>
          </div>
        ) : (
          <div className="mt-4 grid gap-4 md:grid-cols-2">
            {tasks.map((task) => {
              const s = stats.get(task.id);
              const joined = s?.students.size ?? 0;
              const submitted = s?.submitted ?? 0;
              return (
                <div key={task.id} className="surface-panel flex min-h-[240px] flex-col rounded-2xl p-6">
                  <div className="flex items-center gap-2">
                    <Badge variant="secondary" className="border-0 bg-accent text-primary">{task.scene}</Badge>
                    {task.deadline ? <span className="text-[10px] text-muted-foreground">截止 {new Date(task.deadline).toLocaleDateString('zh-CN')}</span> : null}
                  </div>
                  <h3 className="mt-6 text-lg font-semibold leading-7 tracking-tight text-foreground">{task.title}</h3>
                  <p className="mt-3 line-clamp-3 flex-1 text-sm leading-6 text-muted-foreground">{task.problem}</p>
                  <div className="mt-6 flex items-center justify-between border-t border-border pt-4">
                    <span className="text-xs text-muted-foreground">
                      {joined} 名学生领取 · {submitted} 份已提交
                    </span>
                    <Link href="/teacher" className="inline-flex shrink-0 items-center gap-1 text-xs font-semibold text-primary transition-transform hover:translate-x-1">
                      查看项目批阅 <ArrowRight className="h-3.5 w-3.5" />
                    </Link>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="app-page">
      <section className="blueprint-grid studio-cover relative overflow-hidden rounded-2xl border border-border px-6 py-8 shadow-none md:px-9 md:py-10">
        <div className="relative max-w-2xl">
          <p className="page-kicker">C 语言教育产品开发工坊</p>
          <h1 className="page-title mt-2">项目广场</h1>
          <p className="page-lede">选择一个你在意的教育问题，用 C 语言的思维，把构想变成可以运行的产品。</p>
        </div>
      </section>

      <div className="mt-8 flex items-end justify-between gap-4">
        <div>
          <h2 className="section-heading">可领取任务</h2>
          <p className="mt-1 text-xs text-muted-foreground">先理解使用者的需要，再设计输入、逻辑与反馈。</p>
        </div>
        <span className="text-xs text-muted-foreground">共 {tasks.length} 项任务</span>
      </div>

      {tasks.length === 0 ? (
        <div className="empty-state mt-4">
          <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-accent text-primary"><Compass className="h-5 w-5" /></span>
          <p className="mt-4 text-sm font-semibold text-foreground">新任务正在准备中</p>
          <p className="mt-1 text-xs text-muted-foreground">教师发布后，这里会出现可领取的真实情境任务。</p>
        </div>
      ) : (
        <div className="mt-4 grid gap-4 md:grid-cols-2">
          {tasks.map((task) => (
            <Link
              key={task.id}
              href={`/tasks/${task.id}`}
              className="studio-task-card surface-panel surface-interactive group relative flex min-h-[280px] flex-col overflow-hidden rounded-2xl p-6"
            >
              <div className="flex items-center gap-2">
                <Badge variant="secondary" className="border-0 bg-accent text-primary">{task.scene}</Badge>
                {task.deadline ? <span className="text-[10px] text-muted-foreground">截止 {new Date(task.deadline).toLocaleDateString('zh-CN')}</span> : null}
              </div>
              <h3 className="mt-6 text-lg font-semibold leading-7 tracking-tight text-foreground">{task.title}</h3>
              <p className="mt-3 line-clamp-3 flex-1 text-sm leading-6 text-muted-foreground">{task.problem}</p>
              <div className="mt-6 flex items-center justify-between border-t border-border pt-4">
                <span className="inline-flex min-w-0 items-center gap-1.5 text-xs text-muted-foreground">
                  <Users className="h-3.5 w-3.5 shrink-0" />
                  <span className="truncate">{task.targetUsers || '教育场景用户'}</span>
                </span>
                <span className="ml-3 inline-flex shrink-0 items-center gap-1 text-xs font-semibold text-primary transition-transform group-hover:translate-x-1">
                  查看任务 <ArrowRight className="h-3.5 w-3.5" />
                </span>
              </div>
            </Link>
          ))}
        </div>
      )}

      {tasks.length > 0 ? (
        <div className="mt-8 flex items-center justify-center">
          <Button asChild variant="outline"><Link href="/projects">查看我的创作项目</Link></Button>
        </div>
      ) : null}
    </div>
  );
}
