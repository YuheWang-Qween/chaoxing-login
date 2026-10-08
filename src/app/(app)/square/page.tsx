import Link from 'next/link';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { listPublishedTasks } from '@/lib/data';
import { ArrowRight, Compass, Users } from 'lucide-react';

export const metadata = { title: '项目广场' };

export default async function SquarePage() {
  const tasks = await listPublishedTasks();

  return (
    <div className="app-page">
      <section className="blueprint-grid relative overflow-hidden rounded-2xl border border-slate-200 px-6 py-8 shadow-[0_18px_45px_rgba(26,46,72,0.06)] md:px-9 md:py-10">
        <div className="relative max-w-2xl">
          <p className="page-kicker">Open briefs · {tasks.length.toString().padStart(2, '0')}</p>
          <h1 className="page-title mt-2">项目广场</h1>
          <p className="page-lede">这里不是练习题列表，而是一组等待被解决的真实教育问题。选一个你在意的场景，把它做成真正能运行的产品。</p>
        </div>
        <div className="absolute -bottom-5 right-8 hidden select-none font-mono text-[96px] font-semibold leading-none tracking-[-0.08em] text-primary/[0.055] md:block">BRIEFS</div>
      </section>

      <div className="mt-8 flex items-end justify-between gap-4">
        <div>
          <h2 className="section-heading">可领取任务</h2>
          <p className="mt-1 text-xs text-muted-foreground">每项任务都可以独立构想，不与教材章节绑定。</p>
        </div>
        <span className="font-mono text-[10px] uppercase tracking-[0.16em] text-slate-400">Choose a challenge</span>
      </div>

      {tasks.length === 0 ? (
        <div className="empty-state mt-4">
          <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[#eaf0fb] text-primary"><Compass className="h-5 w-5" /></span>
          <p className="mt-4 text-sm font-semibold text-slate-800">新任务正在准备中</p>
          <p className="mt-1 text-xs text-slate-500">教师发布后，这里会出现可领取的真实情境任务。</p>
        </div>
      ) : (
        <div className="mt-4 grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {tasks.map((task, index) => (
            <Link
              key={task.id}
              href={`/tasks/${task.id}`}
              className="surface-panel surface-interactive group relative flex min-h-[280px] flex-col overflow-hidden rounded-2xl p-6"
            >
              <div className="absolute right-5 top-4 font-mono text-5xl font-semibold tracking-[-0.08em] text-slate-900/[0.045]">
                {(index + 1).toString().padStart(2, '0')}
              </div>
              <div className="flex items-center gap-2">
                <Badge variant="secondary" className="border-0 bg-[#edf2fb] text-[#315cae]">{task.scene}</Badge>
                {task.deadline ? <span className="text-[10px] text-slate-400">截止 {new Date(task.deadline).toLocaleDateString('zh-CN')}</span> : null}
              </div>
              <h3 className="mt-6 pr-8 text-lg font-semibold leading-7 tracking-tight text-slate-900">{task.title}</h3>
              <p className="mt-3 line-clamp-3 flex-1 text-sm leading-6 text-slate-500">{task.problem}</p>
              <div className="mt-6 flex items-center justify-between border-t border-slate-100 pt-4">
                <span className="inline-flex min-w-0 items-center gap-1.5 text-xs text-slate-500">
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
