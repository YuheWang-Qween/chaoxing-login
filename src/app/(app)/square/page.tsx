import Link from 'next/link';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { listPublishedTasks } from '@/lib/data';
import { ArrowRight } from 'lucide-react';

export const metadata = { title: '项目广场' };

export default async function SquarePage() {
  const tasks = await listPublishedTasks();

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 lg:px-6">
      <h1 className="text-xl font-semibold tracking-tight">项目广场</h1>
      <p className="mt-1 text-sm text-muted-foreground">
        领取一个真实的教育场景任务，用课堂上学到的编程知识，设计一款真正能用的教育小产品。
      </p>

      {tasks.length === 0 ? (
        <Card className="mt-6">
          <CardContent className="py-10 text-center text-sm text-muted-foreground">
            暂无已发布的任务，请等待教师发布。
          </CardContent>
        </Card>
      ) : (
        <div className="mt-6 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {tasks.map((task) => (
            <Link key={task.id} href={`/tasks/${task.id}`}>
              <Card className="flex h-full flex-col transition-shadow hover:shadow-md">
                <CardHeader className="pb-2">
                  <div className="flex items-start justify-between gap-2">
                    <CardTitle className="text-base leading-snug">{task.title}</CardTitle>
                    <Badge variant="secondary" className="shrink-0">
                      {task.scene}
                    </Badge>
                  </div>
                </CardHeader>
                <CardContent className="flex flex-1 flex-col">
                  <p className="line-clamp-3 flex-1 text-sm leading-relaxed text-muted-foreground">
                    {task.problem}
                  </p>
                  <div className="mt-3 flex items-center justify-between text-xs text-muted-foreground">
                    <span>面向：{task.targetUsers}</span>
                    <span>{new Date(task.createdAt).toLocaleDateString('zh-CN')}</span>
                  </div>
                  <div className="mt-3 inline-flex items-center gap-1 text-sm font-medium text-[#3e5c82]">
                    查看任务并领取
                    <ArrowRight className="h-3.5 w-3.5" />
                  </div>
                </CardContent>
              </Card>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
