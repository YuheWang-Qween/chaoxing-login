import Link from 'next/link';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { ArrowRight, ClipboardList } from 'lucide-react';
import type { StudentProjectInfo, TaskInfo } from '@/lib/types';

export function TeacherTaskBoard({ tasks, projects }: { tasks: TaskInfo[]; projects: StudentProjectInfo[] }) {
  const stats = new Map<string, { students: Set<string>; submitted: number }>();
  for (const p of projects) {
    const s = stats.get(p.taskId) ?? { students: new Set<string>(), submitted: 0 };
    s.students.add(p.studentId);
    if (p.status === 'submitted' || p.status === 'graded') s.submitted += 1;
    stats.set(p.taskId, s);
  }

  return (
    <section>
      <div className="flex items-end justify-between gap-4">
        <div>
          <h2 className="section-heading">已发布任务</h2>
          <p className="mt-1 text-xs text-muted-foreground">学生从广场领取任务开展创作，作品在下方批阅。</p>
        </div>
        <div className="flex shrink-0 items-center gap-3">
          <span className="text-xs text-muted-foreground">共 {tasks.length} 项任务</span>
          <Button asChild size="sm">
            <Link href="/teacher/publish">
              <ClipboardList className="h-4 w-4" /> 发布新任务
            </Link>
          </Button>
        </div>
      </div>

      {tasks.length === 0 ? (
        <div className="empty-state mt-4">
          <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-accent text-primary">
            <ClipboardList className="h-5 w-5" />
          </span>
          <p className="mt-4 text-sm font-semibold text-foreground">还没有发布任务</p>
          <p className="mt-1 text-xs text-muted-foreground">发布第一项创作任务，学生就能在广场领取。</p>
          <Button asChild className="mt-4" size="sm">
            <Link href="/teacher/publish">
              <ClipboardList className="h-4 w-4" /> 发布新任务
            </Link>
          </Button>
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
                  {task.deadline ? (
                    <span className="text-[10px] text-muted-foreground">截止 {new Date(task.deadline).toLocaleDateString('zh-CN')}</span>
                  ) : null}
                </div>
                <h3 className="mt-6 text-lg font-semibold leading-7 tracking-tight text-foreground">{task.title}</h3>
                <p className="mt-3 line-clamp-3 flex-1 text-sm leading-6 text-muted-foreground">{task.problem}</p>
                <div className="mt-6 flex items-center justify-between border-t border-border pt-4">
                  <span className="text-xs text-muted-foreground">
                    {joined} 名学生领取 · {submitted} 份已提交
                  </span>
                  <Link
                    href="/teacher?view=works"
                    className="inline-flex shrink-0 items-center gap-1 text-xs font-semibold text-primary transition-transform hover:translate-x-1"
                  >
                    查看作品 <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
