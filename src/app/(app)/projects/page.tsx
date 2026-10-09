import Link from 'next/link';
import { getServerSession } from '@/lib/session';
import { listStudentProjects } from '@/lib/data';
import { ProjectStatusBadge } from '@/components/status-badge';
import { Button } from '@/components/ui/button';
import { ArrowRight, Compass, FolderKanban } from 'lucide-react';

export const metadata = { title: '我的项目' };

export default async function ProjectsPage() {
  const session = (await getServerSession())!;
  const projects = await listStudentProjects(session.userId);
  const activeCount = projects.filter((project) => !['submitted', 'graded'].includes(project.status)).length;
  const submittedCount = projects.filter((project) => project.status === 'submitted').length;
  const gradedCount = projects.filter((project) => project.status === 'graded').length;

  return (
    <div className="app-page max-w-[1120px] md:py-9">
      <div className="flex flex-wrap items-center justify-between gap-5">
        <div className="min-w-0">
          <h1 className="page-title">我的项目</h1>
          <p className="page-lede">继续创作，或回看已提交的作品与评价。</p>
        </div>
        <Button asChild><Link href="/square"><Compass className="h-4 w-4" />领取新任务</Link></Button>
      </div>

      <dl aria-label="项目概览" className="my-7 grid grid-cols-4 divide-x divide-border border-y border-border py-5">
        {[
          { label: '全部项目', value: projects.length },
          { label: '创作中', value: activeCount },
          { label: '待评价', value: submittedCount },
          { label: '已完成', value: gradedCount },
        ].map((stat) => (
          <div key={stat.label} className="px-3 first:pl-0 sm:px-6">
            <dt className="text-xs text-muted-foreground">{stat.label}</dt>
            <dd className="mt-1.5 text-2xl font-medium tabular-nums text-foreground">{stat.value}</dd>
          </div>
        ))}
      </dl>

        <section aria-labelledby="project-list-heading">
          <div className="mb-3 flex items-center justify-between">
            <h2 id="project-list-heading" className="section-heading">项目列表</h2>
            <span className="text-xs text-muted-foreground">最近更新</span>
          </div>
          {projects.length === 0 ? (
            <div className="empty-state">
              <FolderKanban className="mx-auto h-7 w-7 text-muted-foreground" />
              <p className="mt-4 text-sm font-semibold text-foreground">项目档案还是空的</p>
              <p className="mt-1 text-xs text-muted-foreground">挑选一项真实任务，建立你的第一个教育产品项目。</p>
              <Button asChild className="mt-5"><Link href="/square">去项目广场</Link></Button>
            </div>
          ) : (
            <div className="surface-panel overflow-hidden rounded-xl">
              <div aria-hidden="true" className="hidden grid-cols-[minmax(0,1fr)_100px_112px] items-center gap-5 border-b border-border bg-muted/50 px-6 py-3 text-xs text-muted-foreground sm:grid">
                <span>项目 / 任务</span>
                <span>当前状态</span>
                <span className="text-right">操作</span>
              </div>
              <div className="divide-y divide-border">
                {projects.map((project) => (
                  <Link
                    key={project.id}
                    href={`/workshop/${project.id}`}
                    className="group grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-5 gap-y-3 px-5 py-5 transition-colors hover:bg-muted focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring sm:grid-cols-[minmax(0,1fr)_100px_112px] sm:px-6 sm:py-6"
                  >
                    <div className="col-span-2 min-w-0 sm:col-span-1">
                      <h3 className="break-words text-base font-semibold text-foreground">{project.productName || '未命名产品'}</h3>
                      <p className="mt-1.5 break-words text-xs leading-5 text-muted-foreground">{project.taskTitle}</p>
                      <p className="mt-2 text-xs text-muted-foreground/80">
                        更新于 <time dateTime={new Date(project.updatedAt).toISOString()}>{new Date(project.updatedAt).toLocaleDateString('zh-CN')}</time>
                      </p>
                    </div>
                    <div><ProjectStatusBadge status={project.status} /></div>
                    <span className="inline-flex items-center justify-end gap-2 whitespace-nowrap text-sm font-medium text-primary">
                      {project.status === 'graded' ? '查看评价' : project.status === 'submitted' ? '查看作品' : '继续创作'} <ArrowRight className="h-4 w-4" />
                    </span>
                  </Link>
                ))}
              </div>
            </div>
          )}
        </section>
    </div>
  );
}
