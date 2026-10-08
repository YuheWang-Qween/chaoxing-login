import { getServerSession } from '@/lib/session';
import { redirect } from 'next/navigation';
import { listPublishedTasks, listAllProjects, getChaptersWithPoints } from '@/lib/data';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Card, CardContent } from '@/components/ui/card';
import { TaskPublishForm } from '@/components/teacher/task-publish-form';
import { ChapterManageList } from '@/components/teacher/chapter-manage-list';
import { StudentProjectReviewList } from '@/components/teacher/student-project-review-list';
import { StudentViewToggle } from '@/components/student-view-toggle';
import { Eye } from 'lucide-react';

export const metadata = { title: '教师中心' };

export default async function TeacherPage() {
  const session = (await getServerSession())!;
  if (session.profile.role !== 'teacher') redirect('/home');

  const [tasks, projects, chapters] = await Promise.all([
    listPublishedTasks(),
    listAllProjects(),
    getChaptersWithPoints(),
  ]);

  return (
    <div className="mx-auto max-w-5xl p-6">
      <h1 className="text-lg font-semibold text-slate-800">教师中心</h1>
      <p className="mt-1 text-sm text-slate-500">
        发布创作任务、控制章节解锁进度、查看并评价学生的教育产品作品。
      </p>

      <Card className="mt-6 border-[#b07c2a]/30 bg-[#b07c2a]/5">
        <CardContent className="flex flex-col gap-3 pt-6 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3">
            <Eye className="mt-0.5 h-5 w-5 shrink-0 text-[#8a5f1e]" />
            <div>
              <p className="text-sm font-medium text-slate-800">学生视角</p>
              <p className="mt-1 text-xs text-slate-500">
                以学生身份完整体验任务领取、AI
                构想分析、任务流搭建、执行预览与提交全流程，便于课前走查学生侧体验；体验项目会保留在你的账号下，并在学生项目列表中标注「教师体验」。
              </p>
            </div>
          </div>
          <StudentViewToggle mode="enter" />
        </CardContent>
      </Card>

      <Tabs defaultValue="projects" className="mt-6">
        <TabsList>
          <TabsTrigger value="projects">学生项目（{projects.length}）</TabsTrigger>
          <TabsTrigger value="publish">发布任务</TabsTrigger>
          <TabsTrigger value="chapters">章节解锁</TabsTrigger>
        </TabsList>

        <TabsContent value="projects" className="mt-4">
          <StudentProjectReviewList projects={projects} />
        </TabsContent>
        <TabsContent value="publish" className="mt-4">
          <TaskPublishForm publishedCount={tasks.length} />
        </TabsContent>
        <TabsContent value="chapters" className="mt-4">
          <ChapterManageList chapters={chapters} />
        </TabsContent>
      </Tabs>
    </div>
  );
}
