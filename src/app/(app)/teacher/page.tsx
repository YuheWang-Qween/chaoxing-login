import { getServerSession } from '@/lib/session';
import { redirect } from 'next/navigation';
import { listAllProjects, listPublishedTasks } from '@/lib/data';
import { Card, CardContent } from '@/components/ui/card';
import { StudentProjectReviewList } from '@/components/teacher/student-project-review-list';
import { StudentViewToggle } from '@/components/student-view-toggle';
import { TeacherBoardSwitch } from '@/components/teacher/teacher-board-switch';
import { TeacherTaskBoard } from '@/components/teacher/teacher-task-board';
import { Eye } from 'lucide-react';

export const metadata = { title: '项目批阅' };

export default async function TeacherPage({
  searchParams,
}: {
  searchParams: Promise<{ view?: string }>;
}) {
  const session = (await getServerSession())!;
  if (session.profile.role !== 'teacher') redirect('/home');

  const [projects, tasks, params] = await Promise.all([
    listAllProjects(),
    listPublishedTasks(),
    searchParams,
  ]);
  const initialTab = params.view === 'works' ? 'works' : 'tasks';

  const works = (
    <div>
      <p className="text-xs text-muted-foreground">按学生查看项目进度，打开工坊走查并给出评价。</p>

      <Card className="blueprint-grid mt-6 overflow-hidden border-border">
        <CardContent className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-warning-soft text-warning">
              <Eye className="h-5 w-5" />
            </span>
            <div>
              <p className="text-sm font-semibold text-foreground">以学生视角走查任务</p>
              <p className="mt-1 max-w-3xl text-xs leading-5 text-muted-foreground">
                以学生身份完整体验任务领取、AI
                构想分析、任务流搭建、执行预览与提交全流程，便于课前走查学生侧体验；体验项目会保留在你的账号下，并在批阅列表中标注「教师体验」。
              </p>
            </div>
          </div>
          <StudentViewToggle mode="enter" />
        </CardContent>
      </Card>

      <div className="mt-8">
        <StudentProjectReviewList projects={projects} />
      </div>
    </div>
  );

  return (
    <div className="app-page max-w-6xl">
      <p className="page-kicker">教学管理</p>
      <h1 className="page-title mt-2">项目批阅</h1>
      <p className="page-lede">管理已发布任务，跟进学生创作进度，评价他们的教育产品作品。</p>

      <div className="mt-10">
        <TeacherBoardSwitch
          key={initialTab}
          initialTab={initialTab}
          tasks={<TeacherTaskBoard tasks={tasks} projects={projects} />}
          works={works}
        />
      </div>
    </div>
  );
}
