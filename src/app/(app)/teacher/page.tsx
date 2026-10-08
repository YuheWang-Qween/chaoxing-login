import { getServerSession } from '@/lib/session';
import { redirect } from 'next/navigation';
import { listPublishedTasks, listAllProjects, getChaptersWithPoints } from '@/lib/data';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { TaskPublishForm } from '@/components/teacher/task-publish-form';
import { ChapterManageList } from '@/components/teacher/chapter-manage-list';
import { StudentProjectReviewList } from '@/components/teacher/student-project-review-list';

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
