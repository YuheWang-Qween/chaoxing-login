import Link from 'next/link';
import { getServerSession } from '@/lib/session';
import { listStudentProjects } from '@/lib/data';
import { ProjectStatusBadge } from '@/components/status-badge';
import { Button } from '@/components/ui/button';
import { ArrowRight, CheckCircle2, Compass, FolderKanban, Wrench } from 'lucide-react';

export const metadata = { title: '我的项目' };

export default async function ProjectsPage() {
  const session = (await getServerSession())!;
  const projects = await listStudentProjects(session.userId);
  const activeCount = projects.filter((project) => !['submitted', 'graded'].includes(project.status)).length;
  const submittedCount = projects.filter((project) => project.status === 'submitted').length;
  const gradedCount = projects.filter((project) => project.status === 'graded').length;

  return (
    <div className="app-page max-w-6xl">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="page-kicker">Project archive</p>
          <h1 className="page-title mt-2">我的项目</h1>
          <p className="page-lede">从第一版构想到最终作品，你的所有创作都收在这里。</p>
        </div>
        <Button asChild><Link href="/square"><Compass className="h-4 w-4" />领取新任务</Link></Button>
      </div>

      <div className="mt-8 grid gap-6 lg:grid-cols-[250px_minmax(0,1fr)]">
        <aside>
          <div className="surface-panel overflow-hidden rounded-2xl lg:sticky lg:top-24">
            <div className="blueprint-grid border-b p-5">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#16324f] text-white"><FolderKanban className="h-5 w-5" /></span>
              <div className="mt-4 text-3xl font-semibold tracking-tight text-slate-900">{projects.length}</div>
              <div className="text-xs text-slate-500">累计参与项目</div>
            </div>
            <div className="divide-y divide-slate-100 px-5">
              {[
                { label: '创作中', value: activeCount, icon: Wrench, color: 'text-primary' },
                { label: '待评价', value: submittedCount, icon: FolderKanban, color: 'text-[#a5681e]' },
                { label: '已完成', value: gradedCount, icon: CheckCircle2, color: 'text-[#2e7d5b]' },
              ].map((stat) => {
                const Icon = stat.icon;
                return (
                  <div key={stat.label} className="flex items-center gap-2 py-3.5">
                    <Icon className={`h-4 w-4 ${stat.color}`} />
                    <span className="text-xs text-slate-500">{stat.label}</span>
                    <span className="ml-auto text-sm font-semibold text-slate-800">{stat.value}</span>
                  </div>
                );
              })}
            </div>
          </div>
        </aside>

        <section>
          <div className="mb-3 flex items-center justify-between">
            <h2 className="section-heading">全部项目</h2>
            <span className="font-mono text-[10px] uppercase tracking-[0.16em] text-slate-400">Last updated</span>
          </div>
          {projects.length === 0 ? (
            <div className="empty-state">
              <FolderKanban className="mx-auto h-7 w-7 text-slate-400" />
              <p className="mt-4 text-sm font-semibold text-slate-800">项目档案还是空的</p>
              <p className="mt-1 text-xs text-slate-500">挑选一项真实任务，建立你的第一个教育产品项目。</p>
              <Button asChild className="mt-5"><Link href="/square">去项目广场</Link></Button>
            </div>
          ) : (
            <div className="surface-panel overflow-hidden rounded-2xl bg-white">
              <div className="divide-y divide-slate-100">
                {projects.map((project, index) => (
                  <Link
                    key={project.id}
                    href={`/workshop/${project.id}`}
                    className="group grid gap-4 px-5 py-5 transition-colors hover:bg-[#f8fafd] sm:grid-cols-[42px_minmax(0,1fr)_auto] sm:items-center"
                  >
                    <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-slate-100 font-mono text-xs font-medium text-slate-500 group-hover:bg-[#eaf0fb] group-hover:text-primary">
                      {(index + 1).toString().padStart(2, '0')}
                    </span>
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="truncate text-sm font-semibold text-slate-900">{project.productName || '未命名产品'}</h3>
                        <ProjectStatusBadge status={project.status} />
                      </div>
                      <p className="mt-1 truncate text-xs text-slate-500">任务：{project.taskTitle}</p>
                      <p className="mt-1 font-mono text-[10px] text-slate-400">{new Date(project.updatedAt).toLocaleString('zh-CN')}</p>
                    </div>
                    <span className="inline-flex items-center gap-1 text-xs font-semibold text-primary transition-transform group-hover:translate-x-1">
                      {project.status === 'graded' ? '查看作品' : '继续创作'} <ArrowRight className="h-3.5 w-3.5" />
                    </span>
                  </Link>
                ))}
              </div>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
