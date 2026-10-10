import Link from 'next/link';
import { cookies } from 'next/headers';
import { Button } from '@/components/ui/button';
import { ProjectStatusBadge } from '@/components/status-badge';
import { StudentViewToggle } from '@/components/student-view-toggle';
import { getServerSession } from '@/lib/session';
import { STUDENT_VIEW_COOKIE, isStudentViewCookie } from '@/lib/student-view';
import { listAllProjects, listPublishedTasks, listStudentProjects } from '@/lib/data';
import { ArrowRight, CheckCircle2, Compass, Plus } from 'lucide-react';

export const metadata = { title: '工作台' };

export default async function HomePage() {
  const session = (await getServerSession())!;
  const studentView =
    session.profile.role === 'teacher' &&
    isStudentViewCookie((await cookies()).get(STUDENT_VIEW_COOKIE)?.value);
  const isTeacher = session.profile.role === 'teacher' && !studentView;

  if (isTeacher) {
    const tasks = await listPublishedTasks();
    const projects = await listAllProjects();
    const pendingProjects = projects.filter((project) => project.status === 'submitted');
    const workingProjects = projects.filter((project) => !['submitted', 'graded'].includes(project.status));

    return (
      <div className="app-page max-w-[1120px] md:py-9">
        <header className="flex flex-wrap items-center justify-between gap-5">
          <div>
            <h1 className="page-title">教师工作台</h1>
            <p className="page-lede">查看学生的创作进度，处理等待评价的作品。</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <StudentViewToggle mode="enter" />
            <Button asChild variant="outline"><Link href="/teacher/publish"><Plus className="h-4 w-4" />发布任务</Link></Button>
          </div>
        </header>

        <dl className="my-7 grid grid-cols-3 divide-x divide-border border-y border-border py-5" aria-label="教学概览">
          {[
            { label: '已发布任务', value: tasks.length },
            { label: '创作中作品', value: workingProjects.length },
            { label: '待评价作品', value: pendingProjects.length },
          ].map((stat) => (
            <div key={stat.label} className="px-3 first:pl-0 sm:px-6">
              <dt className="text-xs text-muted-foreground">{stat.label}</dt>
              <dd className="mt-1.5 text-2xl font-medium tabular-nums text-foreground">{stat.value}</dd>
            </div>
          ))}
        </dl>

        <section aria-labelledby="pending-heading">
          <div className="mb-4 flex items-center justify-between gap-4">
            <h2 id="pending-heading" className="section-heading">待评价作品</h2>
            <Link href="/teacher" className="text-sm text-primary hover:underline">全部学生项目</Link>
          </div>
          {pendingProjects.length === 0 ? (
            <div className="empty-state">
              <CheckCircle2 className="mx-auto h-7 w-7 text-success" />
              <p className="mt-3 text-sm font-medium text-secondary-foreground">目前没有待评价作品</p>
              <p className="mt-1 text-xs text-muted-foreground">学生提交后，作品会出现在这里。</p>
            </div>
          ) : (
            <div className="surface-panel divide-y divide-border overflow-hidden rounded-xl">
              {pendingProjects.slice(0, 6).map((project) => (
                <Link key={project.id} href={`/workshop/${project.id}`} className="grid gap-3 px-5 py-5 transition-colors hover:bg-muted focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center sm:px-6">
                  <div className="min-w-0">
                    <h3 className="text-base font-semibold text-foreground">{project.productName || '未命名产品'}</h3>
                    <p className="mt-1.5 text-xs leading-5 text-muted-foreground">{project.taskTitle}</p>
                  </div>
                  <span className="inline-flex items-center gap-2 text-sm font-medium text-primary">查看并评价 <ArrowRight className="h-4 w-4" /></span>
                </Link>
              ))}
            </div>
          )}
        </section>
      </div>
    );
  }

  const projects = await listStudentProjects(session.userId);
  const workingProjects = projects.filter((project) => !['submitted', 'graded'].includes(project.status));
  const submittedCount = projects.filter((project) => project.status === 'submitted').length;
  const gradedCount = projects.filter((project) => project.status === 'graded').length;
  const primaryProject = workingProjects[0];
  const recentProjects = projects.filter((project) => project.id !== primaryProject?.id).slice(0, 4);

  return (
    <div className="app-page max-w-[1120px] md:py-9">
      <header className="flex flex-wrap items-center justify-between gap-5">
        <div>
          <h1 className="page-title">工作台</h1>
          <p className="page-lede">继续推进你的教育产品，查看提交状态与教师反馈。</p>
        </div>
        <Button asChild variant="outline"><Link href="/square"><Compass className="h-4 w-4" />浏览新任务</Link></Button>
      </header>

      <dl aria-label="我的创作概览" className="mt-6 flex flex-wrap gap-x-6 gap-y-2 text-xs sm:gap-x-8">
        {[
          { label: '创作中', value: workingProjects.length },
          { label: '待评价', value: submittedCount },
          { label: '已完成', value: gradedCount },
        ].map((stat) => (
          <div key={stat.label} className="flex items-baseline gap-2">
            <dt className="text-muted-foreground">{stat.label}</dt>
            <dd className="font-semibold tabular-nums text-secondary-foreground">{stat.value}</dd>
          </div>
        ))}
      </dl>

      <section aria-label="继续创作" className="mt-6">
        {primaryProject ? (
          <div className="studio-cover overflow-hidden rounded-2xl border border-border p-6 sm:p-8">
            <div className="max-w-xl md:max-w-[60%]">
              <div className="flex flex-wrap items-center gap-3">
                <h2 className="text-xs font-medium text-secondary-foreground">继续上次的创作</h2>
                <ProjectStatusBadge status={primaryProject.status} />
              </div>
              <h3 className="mt-5 break-words text-2xl font-semibold leading-snug tracking-tight text-foreground">{primaryProject.productName || primaryProject.taskTitle}</h3>
              <p className="mt-2 text-sm leading-6 text-secondary-foreground">{primaryProject.taskTitle}</p>
              <div className="mt-6 flex flex-wrap items-center gap-x-5 gap-y-3">
                <Button asChild><Link href={`/workshop/${primaryProject.id}`}>继续创作 <ArrowRight className="h-4 w-4" /></Link></Button>
                <p className="text-xs text-muted-foreground">更新于 {new Date(primaryProject.updatedAt).toLocaleDateString('zh-CN')}</p>
              </div>
            </div>
          </div>
        ) : (
          <div className="rounded-2xl border border-border bg-card p-6 sm:p-8">
            <h2 className="text-xl font-semibold text-foreground">{projects.length ? '准备好开始下一个项目了吗？' : '从你的第一个教育产品开始'}</h2>
            <p className="mt-2 text-sm leading-6 text-muted-foreground">在项目广场选择一个真实问题，开始构想与搭建。</p>
            <Button asChild className="mt-5"><Link href="/square">选择任务 <ArrowRight className="h-4 w-4" /></Link></Button>
          </div>
        )}
      </section>

      {recentProjects.length > 0 && (
        <section className="mt-8" aria-labelledby="recent-heading">
          <div className="mb-3 flex items-center justify-between gap-4">
            <h2 id="recent-heading" className="section-heading">其他项目与反馈</h2>
            <Link href="/projects" className="text-sm text-primary hover:underline">查看全部项目</Link>
          </div>
          <div className="divide-y divide-border border-y border-border">
            {recentProjects.map((project) => (
              <Link key={project.id} href={`/workshop/${project.id}`} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-5 gap-y-3 py-5 transition-colors hover:bg-muted/50 focus-visible:outline-2 focus-visible:outline-ring sm:grid-cols-[minmax(0,1fr)_100px_112px]">
                <div className="col-span-2 min-w-0 sm:col-span-1">
                  <h3 className="text-sm font-semibold text-foreground">{project.productName || project.taskTitle}</h3>
                  <p className="mt-1.5 line-clamp-2 text-xs leading-5 text-muted-foreground">{project.status === 'graded' ? (project.teacherFeedback || '教师已完成评价') : project.taskTitle}</p>
                  {project.status === 'graded' && project.grade ? <p className="mt-1 text-xs text-success">评价：{project.grade}</p> : null}
                </div>
                <div><ProjectStatusBadge status={project.status} /></div>
                <span className="inline-flex items-center justify-end gap-2 whitespace-nowrap text-sm font-medium text-primary">
                  {project.status === 'graded' ? '查看评价' : project.status === 'submitted' ? '查看作品' : '继续创作'} <ArrowRight className="h-4 w-4" />
                </span>
              </Link>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
