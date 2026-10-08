import { getServerSession } from '@/lib/session';
import { redirect } from 'next/navigation';
import { listPublishedTasks, listAllProjects } from '@/lib/data';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Card, CardContent } from '@/components/ui/card';
import { TaskPublishForm } from '@/components/teacher/task-publish-form';
import { StudentProjectReviewList } from '@/components/teacher/student-project-review-list';
import { StudentViewToggle } from '@/components/student-view-toggle';
import { Eye } from 'lucide-react';

export const metadata = { title: '教师中心' };

export default async function TeacherPage() {
  const session = (await getServerSession())!;
  if (session.profile.role !== 'teacher') redirect('/home');

  const [tasks, projects] = await Promise.all([
    listPublishedTasks(),
    listAllProjects(),
  ]);

  return (
    <div className="app-page max-w-6xl">
      <p className="page-kicker">Teacher operations</p>
      <h1 className="page-title mt-2">教师中心</h1>
      <p className="page-lede">
        发布创作任务、查看创作进度并评价学生的教育产品作品。
      </p>

      <Card className="blueprint-grid mt-8 overflow-hidden border-slate-200">
        <CardContent className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#fff3df] text-[#9a651d]"><Eye className="h-5 w-5" /></span>
            <div>
              <p className="text-sm font-semibold text-slate-800">以学生视角走查任务</p>
              <p className="mt-1 max-w-3xl text-xs leading-5 text-slate-500">
                以学生身份完整体验任务领取、AI
                构想分析、任务流搭建、执行预览与提交全流程，便于课前走查学生侧体验；体验项目会保留在你的账号下，并在学生项目列表中标注「教师体验」。
              </p>
            </div>
          </div>
          <StudentViewToggle mode="enter" />
        </CardContent>
      </Card>

      <Tabs defaultValue="projects" className="mt-8">
        <TabsList className="h-11 rounded-xl bg-slate-200/70 p-1">
          <TabsTrigger value="projects">学生项目（{projects.length}）</TabsTrigger>
          <TabsTrigger value="publish">发布任务</TabsTrigger>
        </TabsList>

        <TabsContent value="projects" className="mt-4">
          <StudentProjectReviewList projects={projects} />
        </TabsContent>
        <TabsContent value="publish" className="mt-4">
          <TaskPublishForm publishedCount={tasks.length} />
        </TabsContent>
      </Tabs>
    </div>
  );
}
