import Link from 'next/link';
import { cookies } from 'next/headers';
import { Button } from '@/components/ui/button';
import { ProjectStatusBadge } from '@/components/status-badge';
import { StudentViewToggle } from '@/components/student-view-toggle';
import { getServerSession } from '@/lib/session';
import { STUDENT_VIEW_COOKIE, isStudentViewCookie } from '@/lib/student-view';
import { listAllProjects, listPublishedTasks, listStudentProjects } from '@/lib/data';
import {
  ArrowRight,
  CheckCircle2,
  ClipboardList,
  Compass,
  FolderKanban,
  Lightbulb,
  Plus,
  Sparkles,
} from 'lucide-react';

export const metadata = { title: '工作台' };

export default async function HomePage() {
  const session = (await getServerSession())!;
  const studentView =
    session.profile.role === 'teacher' &&
    isStudentViewCookie((await cookies()).get(STUDENT_VIEW_COOKIE)?.value);
  const isTeacher = session.profile.role === 'teacher' && !studentView;
  const tasks = await listPublishedTasks();

  if (isTeacher) {
    const projects = await listAllProjects();
    const pendingProjects = projects.filter((project) => project.status === 'submitted');
    const workingProjects = projects.filter((project) => !['submitted', 'graded'].includes(project.status));

    return (
      <div className="app-page">
        <div className="flex flex-wrap items-end justify-between gap-5">
          <div>
            <p className="page-kicker">Teacher studio</p>
            <h1 className="page-title mt-2">教师工作台</h1>
            <p className="page-lede">发布真实情境任务，观察学生如何把问题变成可运行的产品流程。</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <StudentViewToggle mode="enter" />
            <Button asChild variant="outline">
              <Link href="/square">查看项目广场</Link>
            </Button>
          </div>
        </div>

        <section className="mt-8 grid overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-[0_18px_45px_rgba(26,46,72,0.06)] md:grid-cols-[1.2fr_0.8fr]">
          <div className="blueprint-grid relative min-h-64 border-b border-slate-200 p-7 md:border-b-0 md:border-r lg:p-9">
            <div className="absolute right-7 top-6 font-mono text-[11px] tracking-[0.18em] text-primary/35">STUDIO / 01</div>
            <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-[#16324f] text-white">
              <ClipboardList className="h-5 w-5" />
            </span>
            <h2 className="mt-6 max-w-lg text-2xl font-semibold tracking-tight text-slate-900">让下一项学习任务从真实问题开始</h2>
            <p className="mt-3 max-w-xl text-sm leading-6 text-slate-600">把场景、用户、目标和评价标准交代清楚，学生就能从独立构想一路推进到流程搭建与运行验证。</p>
            <Button asChild className="mt-6">
              <Link href="/teacher">
                <Plus className="h-4 w-4" />
                发布新任务
              </Link>
            </Button>
          </div>

          <div className="grid grid-cols-3 md:grid-cols-1">
            {[
              { label: '已发布任务', value: tasks.length, icon: ClipboardList },
              { label: '创作中作品', value: workingProjects.length, icon: Lightbulb },
              { label: '待评价作品', value: pendingProjects.length, icon: CheckCircle2 },
            ].map((stat, index) => {
              const Icon = stat.icon;
              return (
                <div key={stat.label} className={`flex items-center gap-4 p-5 lg:px-7 ${index > 0 ? 'border-l md:border-l-0 md:border-t' : ''}`}>
                  <span className="hidden h-9 w-9 items-center justify-center rounded-lg bg-slate-100 text-slate-500 sm:flex">
                    <Icon className="h-4 w-4" />
                  </span>
                  <div>
                    <div className="text-2xl font-semibold tracking-tight text-slate-900">{stat.value}</div>
                    <div className="text-[11px] text-slate-500">{stat.label}</div>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        <div className="mt-8 flex items-center justify-between">
          <div>
            <h2 className="section-heading">需要你关注</h2>
            <p className="mt-1 text-xs text-muted-foreground">优先处理已经提交、等待评价的学生作品。</p>
          </div>
          <Link href="/teacher" className="inline-flex items-center gap-1 text-sm font-medium text-primary hover:underline">
            进入教师中心 <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        {pendingProjects.length === 0 ? (
          <div className="empty-state mt-4">
            <CheckCircle2 className="mx-auto h-7 w-7 text-[#2e7d5b]" />
            <p className="mt-3 text-sm font-medium text-slate-700">目前没有待评价作品</p>
            <p className="mt-1 text-xs text-slate-500">学生提交作品后，会在这里形成清晰的待办。</p>
          </div>
        ) : (
          <div className="mt-4 grid gap-3 md:grid-cols-2 lg:grid-cols-3">
            {pendingProjects.slice(0, 6).map((project) => (
              <Link key={project.id} href={`/workshop/${project.id}`} className="surface-panel surface-interactive rounded-2xl p-5">
                <div className="flex items-start justify-between gap-3">
                  <span className="text-sm font-semibold text-slate-900">{project.productName || '未命名产品'}</span>
                  <ProjectStatusBadge status={project.status} />
                </div>
                <p className="mt-2 line-clamp-1 text-xs text-slate-500">{project.taskTitle}</p>
                <span className="mt-5 inline-flex items-center gap-1 text-xs font-medium text-primary">查看并评价 <ArrowRight className="h-3 w-3" /></span>
              </Link>
            ))}
          </div>
        )}
      </div>
    );
  }

  const projects = await listStudentProjects(session.userId);
  const activeProjects = projects.filter((project) => project.status !== 'graded');
  const gradedProjects = projects.filter((project) => project.status === 'graded');
  const primaryProject = activeProjects[0];

  return (
    <div className="app-page">
      <div className="flex flex-wrap items-end justify-between gap-5">
        <div>
          <p className="page-kicker">My product studio</p>
          <h1 className="page-title mt-2">{session.profile.displayName ?? '同学'}，今天继续把想法做出来</h1>
          <p className="page-lede">从真实问题出发，先定义产品，再搭建和运行你的解决方案。</p>
        </div>
        <Button asChild>
          <Link href="/square">
            <Compass className="h-4 w-4" />
            发现新任务
          </Link>
        </Button>
      </div>

      <div className="mt-8 grid gap-5 lg:grid-cols-[minmax(0,1fr)_320px]">
        <section>
          <div className="mb-3 flex items-center justify-between">
            <h2 className="section-heading">继续创作</h2>
            {activeProjects.length > 1 ? <span className="text-xs text-muted-foreground">还有 {activeProjects.length - 1} 个项目</span> : null}
          </div>

          {primaryProject ? (
            <Link href={`/workshop/${primaryProject.id}`} className="group blueprint-grid relative block min-h-[310px] overflow-hidden rounded-2xl border border-slate-200 p-7 shadow-[0_18px_45px_rgba(26,46,72,0.07)] md:p-9">
              <div className="absolute inset-y-0 right-0 hidden w-[32%] border-l border-primary/10 bg-white/55 md:block" />
              <div className="relative max-w-[68%] max-md:max-w-full">
                <div className="flex items-center gap-2">
                  <ProjectStatusBadge status={primaryProject.status} />
                  <span className="font-mono text-[10px] uppercase tracking-[0.18em] text-slate-400">Active project</span>
                </div>
                <h3 className="mt-8 text-2xl font-semibold tracking-tight text-slate-900 md:text-[28px]">
                  {primaryProject.productName || primaryProject.taskTitle}
                </h3>
                <p className="mt-2 line-clamp-2 text-sm leading-6 text-slate-600">任务：{primaryProject.taskTitle}</p>
                <span className="mt-8 inline-flex items-center gap-2 rounded-xl bg-[#16324f] px-4 py-2.5 text-sm font-medium text-white shadow-sm transition-transform group-hover:translate-x-1">
                  进入创作工坊 <ArrowRight className="h-4 w-4" />
                </span>
              </div>
              <div className="absolute bottom-8 right-8 hidden text-right md:block">
                <div className="font-mono text-5xl font-semibold tracking-[-0.08em] text-primary/12">WORK</div>
                <div className="mt-2 text-[10px] text-slate-400">更新于 {new Date(primaryProject.updatedAt).toLocaleDateString('zh-CN')}</div>
              </div>
            </Link>
          ) : (
            <div className="empty-state min-h-[310px]">
              <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[#eaf0fb] text-primary">
                <Sparkles className="h-5 w-5" />
              </span>
              <p className="mt-4 text-base font-semibold text-slate-800">你的第一个产品，从一个真实任务开始</p>
              <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-slate-500">去项目广场选择感兴趣的场景，领取后就能进入构想、分析和搭建流程。</p>
              <Button asChild className="mt-5"><Link href="/square">浏览项目广场</Link></Button>
            </div>
          )}

          {activeProjects.length > 1 ? (
            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              {activeProjects.slice(1).map((project) => (
                <Link key={project.id} href={`/workshop/${project.id}`} className="surface-panel surface-interactive rounded-2xl p-4">
                  <div className="flex items-start justify-between gap-3">
                    <h3 className="truncate text-sm font-semibold text-slate-800">{project.productName || project.taskTitle}</h3>
                    <ProjectStatusBadge status={project.status} />
                  </div>
                  <p className="mt-2 truncate text-xs text-slate-500">{project.taskTitle}</p>
                </Link>
              ))}
            </div>
          ) : null}
        </section>

        <aside className="space-y-5">
          <div className="surface-panel overflow-hidden rounded-2xl">
            <div className="border-b border-slate-100 px-5 py-4">
              <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-slate-400">Studio pulse</p>
              <h2 className="mt-1 text-sm font-semibold text-slate-800">我的创作概览</h2>
            </div>
            <div className="divide-y divide-slate-100">
              {[
                { label: '进行中', value: activeProjects.length, icon: FolderKanban, color: 'text-primary bg-[#eaf0fb]' },
                { label: '已完成', value: gradedProjects.length, icon: CheckCircle2, color: 'text-[#2e7d5b] bg-[#e9f6f1]' },
                { label: '可领取任务', value: tasks.length, icon: Compass, color: 'text-[#a5681e] bg-[#fff4e3]' },
              ].map((stat) => {
                const Icon = stat.icon;
                return (
                  <div key={stat.label} className="flex items-center gap-3 px-5 py-4">
                    <span className={`flex h-9 w-9 items-center justify-center rounded-xl ${stat.color}`}><Icon className="h-4 w-4" /></span>
                    <span className="text-sm text-slate-600">{stat.label}</span>
                    <span className="ml-auto text-xl font-semibold text-slate-900">{stat.value}</span>
                  </div>
                );
              })}
            </div>
          </div>

          <Link href="/square" className="block rounded-2xl border border-[#d9c39f] bg-[#fff9ef] p-5 transition-colors hover:border-[#c79e5e]">
            <div className="flex items-center gap-2 text-sm font-semibold text-[#6f4c1d]"><Lightbulb className="h-4 w-4" />寻找下一个灵感</div>
            <p className="mt-2 text-xs leading-5 text-[#8c6a3d]">浏览新的真实教育场景，开始另一项产品挑战。</p>
            <span className="mt-4 inline-flex items-center gap-1 text-xs font-medium text-[#8a5d1e]">去项目广场 <ArrowRight className="h-3 w-3" /></span>
          </Link>
        </aside>
      </div>

      {gradedProjects.length > 0 ? (
        <section className="mt-10">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="section-heading">已完成作品</h2>
              <p className="mt-1 text-xs text-muted-foreground">回看老师的评价，把反馈带到下一次创作里。</p>
            </div>
            <Link href="/projects" className="inline-flex items-center gap-1 text-xs font-medium text-primary">查看全部 <ArrowRight className="h-3 w-3" /></Link>
          </div>
          <div className="mt-4 grid gap-3 md:grid-cols-2 lg:grid-cols-3">
            {gradedProjects.slice(0, 3).map((project) => (
              <Link key={project.id} href={`/workshop/${project.id}`} className="surface-panel surface-interactive rounded-2xl p-5">
                <div className="flex items-start justify-between gap-3">
                  <h3 className="truncate text-sm font-semibold text-slate-800">{project.productName || project.taskTitle}</h3>
                  <ProjectStatusBadge status={project.status} />
                </div>
                <p className="mt-3 line-clamp-2 text-xs leading-5 text-slate-500">{project.teacherFeedback || '作品已完成评价'}</p>
                {project.grade ? <span className="mt-4 inline-flex rounded-lg bg-[#e9f6f1] px-2.5 py-1 text-xs font-medium text-[#2e7d5b]">{project.grade}</span> : null}
              </Link>
            ))}
          </div>
        </section>
      ) : null}
    </div>
  );
}
