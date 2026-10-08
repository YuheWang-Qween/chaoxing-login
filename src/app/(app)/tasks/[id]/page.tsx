import { cookies } from 'next/headers';
import { notFound } from 'next/navigation';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { JoinTaskButton } from '@/components/join-task-button';
import { getChaptersWithPoints, getTask, listStudentProjects } from '@/lib/data';
import { getServerSession } from '@/lib/session';
import { STUDENT_VIEW_COOKIE, isStudentViewCookie } from '@/lib/student-view';
import { BookOpen, CheckCircle2, Users, Target, ListChecks, ArrowRight } from 'lucide-react';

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

  const chapters = await getChaptersWithPoints();
  const knowledgeTitles = task.knowledgeScope
    .map((code) => chapters.flatMap((c) => c.points).find((p) => p.code === code)?.title ?? code)
    .filter(Boolean);

  let joinedProjectId: string | null = null;
  if (canJoin) {
    const projects = await listStudentProjects(session.userId);
    joinedProjectId = projects.find((p) => p.taskId === task.id)?.id ?? null;
  }

  const sections: Array<{ icon: React.ReactNode; title: string; content: string }> = [
    { icon: <BookOpen className="h-4 w-4" />, title: '任务背景', content: task.background },
    { icon: <Target className="h-4 w-4" />, title: '要解决的问题', content: task.problem },
    { icon: <ListChecks className="h-4 w-4" />, title: '任务要求', content: task.requirements },
    { icon: <CheckCircle2 className="h-4 w-4" />, title: '完成标准', content: task.completionCriteria },
  ];

  return (
    <div className="mx-auto max-w-4xl px-4 py-8 lg:px-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <Badge variant="secondary">{task.scene}</Badge>
            {task.deadline ? (
              <Badge variant="outline" className="text-muted-foreground">
                截止：{new Date(task.deadline).toLocaleDateString('zh-CN')}
              </Badge>
            ) : null}
          </div>
          <h1 className="mt-2 text-xl font-semibold tracking-tight">{task.title}</h1>
          <p className="mt-1 flex items-center gap-1 text-sm text-muted-foreground">
            <Users className="h-3.5 w-3.5" />
            面向用户：{task.targetUsers}
          </p>
        </div>

        {canJoin ? (
          joinedProjectId ? (
            <a href={`/workshop/${joinedProjectId}`} className="shrink-0">
              <Button size="lg">
                继续做这个项目
                <ArrowRight className="ml-1 h-4 w-4" />
              </Button>
            </a>
          ) : (
            <div className="shrink-0">
              <JoinTaskButton taskId={task.id} />
            </div>
          )
        ) : null}
      </div>

      {canJoin && joinedProjectId ? (
        <p className="mt-1 text-right text-xs text-muted-foreground">你已经领取过这个任务了</p>
      ) : null}

      <div className="mt-6 grid gap-4">
        {sections.map((s) => (
          <Card key={s.title}>
            <CardHeader className="pb-2">
              <CardTitle className="flex items-center gap-2 text-sm font-semibold">
                {s.icon}
                {s.title}
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="whitespace-pre-wrap text-sm leading-relaxed text-foreground/90">
                {s.content}
              </p>
            </CardContent>
          </Card>
        ))}

        {task.recommendedFeatures.length > 0 ? (
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-semibold">推荐实现的功能（可自行增减）</CardTitle>
            </CardHeader>
            <CardContent>
              <ul className="space-y-1.5">
                {task.recommendedFeatures.map((f) => (
                  <li key={f} className="flex items-start gap-2 text-sm leading-relaxed">
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#2e7d5b]" />
                    {f}
                  </li>
                ))}
              </ul>
            </CardContent>
          </Card>
        ) : null}

        {knowledgeTitles.length > 0 ? (
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-semibold">涉及的知识点</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex flex-wrap gap-2">
                {knowledgeTitles.map((t) => (
                  <Badge key={t} variant="outline" className="font-normal">
                    {t}
                  </Badge>
                ))}
              </div>
            </CardContent>
          </Card>
        ) : null}

        {task.rubric.length > 0 ? (
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-semibold">评价量规</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid gap-3 sm:grid-cols-2">
                {task.rubric.map((r) => (
                  <div key={r.name} className="rounded-xl border bg-muted/40 p-3">
                    <p className="text-sm font-medium">{r.name}</p>
                    <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                      {r.description}
                    </p>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        ) : null}
      </div>

      {canJoin ? (
        <div className="mt-6 flex justify-center">
          {joinedProjectId ? (
            <a href={`/workshop/${joinedProjectId}`}>
              <Button size="lg" variant="outline">
                回到我的项目工坊
                <ArrowRight className="ml-1 h-4 w-4" />
              </Button>
            </a>
          ) : (
            <JoinTaskButton taskId={task.id} />
          )}
        </div>
      ) : (
        <p className="mt-6 text-center text-sm text-muted-foreground">
          教师身份无需领取任务。可在工作台中查看学生的完成情况。
        </p>
      )}
    </div>
  );
}
