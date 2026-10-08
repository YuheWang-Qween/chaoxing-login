import Link from 'next/link';
import { cookies } from 'next/headers';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { ProjectStatusBadge } from '@/components/status-badge';
import { StudentViewToggle } from '@/components/student-view-toggle';
import { getServerSession } from '@/lib/session';
import { STUDENT_VIEW_COOKIE, isStudentViewCookie } from '@/lib/student-view';
import {
  getChaptersWithPoints,
  listMyAttempts,
  listPublishedTasks,
  listStudentProjects,
  unlockedChapterMax,
} from '@/lib/data';
import { BookOpen, ClipboardList, Compass, Lightbulb } from 'lucide-react';

export const metadata = { title: '工作台' };

export default async function HomePage() {
  const session = (await getServerSession())!;
  const studentView =
    session.profile.role === 'teacher' &&
    isStudentViewCookie((await cookies()).get(STUDENT_VIEW_COOKIE)?.value);
  const isTeacher = session.profile.role === 'teacher' && !studentView;
  const [chapters, tasks] = await Promise.all([getChaptersWithPoints(), listPublishedTasks()]);
  const unlockedMax = unlockedChapterMax(chapters);
  const unlockedCount = chapters.filter((c) => c.isUnlocked).length;

  if (isTeacher) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-8 lg:px-6">
        <h1 className="text-xl font-semibold tracking-tight">教师工作台</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          发布项目任务、管理章节解锁进度，跟进每一位学生的作品进展。
        </p>

        <div className="mt-6 grid gap-4 sm:grid-cols-3">
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="flex items-center gap-2 text-sm font-medium text-muted-foreground">
                <ClipboardList className="h-4 w-4" />
                已发布任务
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-semibold">{tasks.length}</div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="flex items-center gap-2 text-sm font-medium text-muted-foreground">
                <BookOpen className="h-4 w-4" />
                已解锁章节
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-semibold">
                {unlockedCount}
                <span className="text-base font-normal text-muted-foreground"> / {chapters.length}</span>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="flex items-center gap-2 text-sm font-medium text-muted-foreground">
                <Lightbulb className="h-4 w-4" />
                学生作品
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-semibold">—</div>
              <Link href="/teacher" className="mt-1 inline-block text-sm text-primary hover:underline">
                前往教师中心查看 →
              </Link>
            </CardContent>
          </Card>
        </div>

        <Card className="mt-6">
          <CardContent className="flex flex-col gap-3 pt-6 sm:flex-row">
            <Button asChild>
              <Link href="/teacher">发布新任务 / 管理解锁进度</Link>
            </Button>
            <Button asChild variant="outline">
              <Link href="/square">查看项目广场</Link>
            </Button>
            <StudentViewToggle mode="enter" />
          </CardContent>
        </Card>
      </div>
    );
  }

  const [projects, attempts] = await Promise.all([
    listStudentProjects(session.userId),
    listMyAttempts(session.userId),
  ]);
  const activeProjects = projects.filter((p) => p.status !== 'graded');
  const gradedProjects = projects.filter((p) => p.status === 'graded');
  const correctCount = attempts.filter((a) => a.isCorrect).length;
  const accuracy = attempts.length > 0 ? Math.round((correctCount / attempts.length) * 100) : null;

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 lg:px-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold tracking-tight">
            {session.profile.displayName ?? '同学'}，欢迎回到工坊
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            当前教学进度：第 {unlockedMax > 0 ? unlockedMax : 0} 章已解锁 · 按教材《C
            程序设计（第五版）》逐步开放知识节点
          </p>
        </div>
        <Button asChild>
          <Link href="/square">
            <Compass className="mr-1 h-4 w-4" />
            逛逛项目广场
          </Link>
        </Button>
      </div>

      <div className="mt-6 grid gap-4 sm:grid-cols-4">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">进行中项目</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-semibold">{activeProjects.length}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">已完成项目</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-semibold">{gradedProjects.length}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">已解锁章节</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-semibold">
              {unlockedCount}
              <span className="text-base font-normal text-muted-foreground"> / {chapters.length}</span>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">习题正确率</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-semibold">
              {accuracy === null ? '—' : `${accuracy}%`}
            </div>
            <Link href="/exercises" className="mt-1 inline-block text-sm text-primary hover:underline">
              {attempts.length === 0 ? '去做第一道题 →' : '继续练习 →'}
            </Link>
          </CardContent>
        </Card>
      </div>

      <h2 className="mt-8 mb-3 text-base font-semibold">继续创作</h2>
      {activeProjects.length === 0 ? (
        <Card>
          <CardContent className="py-10 text-center text-sm text-muted-foreground">
            还没有进行中的项目。去项目广场领取一个任务，从独立构想开始你的第一个教育产品。
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {activeProjects.map((p) => (
            <Link key={p.id} href={`/workshop/${p.id}`}>
              <Card className="h-full transition-shadow hover:shadow-md">
                <CardHeader className="pb-2">
                  <div className="flex items-center justify-between gap-2">
                    <CardTitle className="truncate text-base">
                      {p.productName || p.taskTitle}
                    </CardTitle>
                    <ProjectStatusBadge status={p.status} />
                  </div>
                </CardHeader>
                <CardContent>
                  <p className="text-sm text-muted-foreground">任务：{p.taskTitle}</p>
                  <p className="mt-2 text-xs text-muted-foreground">
                    最近更新：{new Date(p.updatedAt).toLocaleString('zh-CN')}
                  </p>
                </CardContent>
              </Card>
            </Link>
          ))}
        </div>
      )}

      {gradedProjects.length > 0 ? (
        <>
          <h2 className="mt-8 mb-3 text-base font-semibold">已评价的作品</h2>
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {gradedProjects.map((p) => (
              <Link key={p.id} href={`/workshop/${p.id}`}>
                <Card className="h-full transition-shadow hover:shadow-md">
                  <CardHeader className="pb-2">
                    <div className="flex items-center justify-between gap-2">
                      <CardTitle className="truncate text-base">
                        {p.productName || p.taskTitle}
                      </CardTitle>
                      <ProjectStatusBadge status={p.status} />
                    </div>
                  </CardHeader>
                  <CardContent>
                    <p className="text-sm text-muted-foreground">
                      评价：{p.grade ?? '待定'}
                      {p.teacherFeedback ? ` · ${p.teacherFeedback.slice(0, 30)}${p.teacherFeedback.length > 30 ? '…' : ''}` : ''}
                    </p>
                  </CardContent>
                </Card>
              </Link>
            ))}
          </div>
        </>
      ) : null}
    </div>
  );
}
