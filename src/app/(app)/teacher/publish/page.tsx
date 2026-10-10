import { getServerSession } from '@/lib/session';
import { redirect } from 'next/navigation';
import { listPublishedTasks } from '@/lib/data';
import { TaskPublishForm } from '@/components/teacher/task-publish-form';
import { TeacherNavTabs } from '@/components/teacher/teacher-nav-tabs';

export const metadata = { title: '发布任务' };

export default async function TeacherPublishPage() {
  const session = (await getServerSession())!;
  if (session.profile.role !== 'teacher') redirect('/home');

  const tasks = await listPublishedTasks();

  return (
    <div className="app-page max-w-6xl">
      <p className="page-kicker">教学管理</p>
      <h1 className="page-title mt-2">发布任务</h1>
      <p className="page-lede">设计新的创作任务，配置配套示例并发布给学生。</p>

      <TeacherNavTabs active="publish" />

      <div className="mt-8">
        <TaskPublishForm publishedCount={tasks.length} />
      </div>
    </div>
  );
}
