import Link from 'next/link';
import { getServerSession } from '@/lib/session';
import UserAvatar from '@/components/user-avatar';
import { listStudentProjects, listLearningEvents } from '@/lib/data';
import {
  ArrowRight,
  Bot,
  Box,
  CheckCircle2,
  ClipboardCheck,
  FolderKanban,
  Lightbulb,
  Play,
  Rocket,
  RotateCcw,
  Wrench,
  type LucideIcon,
} from 'lucide-react';

export const metadata = { title: '学习档案' };

const EVENT_META: Record<string, { label: string; icon: LucideIcon; color: string }> = {
  task_join: { label: '加入任务，开始创作', icon: Rocket, color: 'bg-[#eaf0fb] text-primary' },
  idea_submit: { label: '提交了产品构想', icon: Lightbulb, color: 'bg-[#fff4e3] text-[#a5681e]' },
  requirement_confirm: { label: '完成需求分析', icon: ClipboardCheck, color: 'bg-[#edf2fb] text-[#315cae]' },
  workflow_save: { label: '保存了任务流', icon: Wrench, color: 'bg-[#edf2fb] text-primary' },
  execution_success: { label: '成功运行了任务流', icon: Play, color: 'bg-[#e9f6f1] text-[#2e7d5b]' },
  execution_error: { label: '任务流运行出错，返回修改', icon: RotateCcw, color: 'bg-[#fbeeea] text-[#b3492f]' },
  submit: { label: '提交项目等待评价', icon: Box, color: 'bg-[#edf2fb] text-primary' },
  teacher_feedback: { label: '收到教师评价', icon: CheckCircle2, color: 'bg-[#e9f6f1] text-[#2e7d5b]' },
  ai_request: { label: '向 AI 导师请教', icon: Bot, color: 'bg-[#fff4e3] text-[#a5681e]' },
};

export default async function ProfilePage() {
  const session = (await getServerSession())!;
  const isTeacher = session.profile.role === 'teacher';
  const [projects, events] = await Promise.all([
    listStudentProjects(session.userId),
    isTeacher ? Promise.resolve([]) : listLearningEvents(session.userId, 30),
  ]);
  const submitted = projects.filter((project) => ['submitted', 'graded'].includes(project.status)).length;
  const graded = projects.filter((project) => project.status === 'graded').length;

  return (
    <div className="app-page max-w-6xl">
      <div>
        <p className="page-kicker">Learning record</p>
        <h1 className="page-title mt-2">学习档案</h1>
        <p className="page-lede">不是知识点打卡，而是你怎样理解问题、迭代方案并完成作品的真实记录。</p>
      </div>

      <section className="surface-panel mt-8 overflow-hidden rounded-2xl">
        <div className="blueprint-grid flex flex-wrap items-center gap-4 border-b border-slate-200 px-6 py-6 md:px-8">
          <UserAvatar avatarUrl={session.profile.avatarUrl ?? ''} displayName={session.profile.displayName ?? '同学'} />
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-lg font-semibold text-slate-900">{session.profile.displayName ?? '同学'}</h2>
              <span className="rounded-lg border border-slate-200 bg-white px-2 py-0.5 text-[10px] text-slate-500">{isTeacher ? '教师' : '学生'}</span>
            </div>
            <p className="mt-1 truncate text-xs text-slate-500">{[session.profile.orgName, session.profile.studentNumber].filter(Boolean).join(' · ') || '超星账号用户'}</p>
          </div>
          <span className="hidden font-mono text-[10px] uppercase tracking-[0.18em] text-slate-400 sm:inline">Creative footprint</span>
        </div>
        <div className="grid grid-cols-3 divide-x divide-slate-100">
          {[
            { label: '参与项目', value: projects.length },
            { label: '完成提交', value: submitted },
            { label: '获得评价', value: graded },
          ].map((stat) => (
            <div key={stat.label} className="px-4 py-5 text-center">
              <div className="text-2xl font-semibold tracking-tight text-slate-900">{stat.value}</div>
              <div className="mt-1 text-[11px] text-slate-500">{stat.label}</div>
            </div>
          ))}
        </div>
      </section>

      {!isTeacher ? (
        <section className="mt-9">
          <div className="flex items-end justify-between">
            <div><h2 className="section-heading">成长轨迹</h2><p className="mt-1 text-xs text-muted-foreground">按时间回看你的关键创作动作。</p></div>
            <span className="font-mono text-[10px] uppercase tracking-[0.16em] text-slate-400">Latest 30 events</span>
          </div>
          {events.length === 0 ? (
            <div className="empty-state mt-4"><p className="text-sm font-medium text-slate-700">还没有创作记录</p><p className="mt-1 text-xs text-slate-500">从项目广场领取任务后，重要节点会自动记录在这里。</p></div>
          ) : (
            <div className="surface-panel mt-4 overflow-hidden rounded-2xl bg-white">
              <ol className="divide-y divide-slate-100">
                {events.map((event) => {
                  const meta = EVENT_META[event.eventType] ?? { label: event.eventType, icon: FolderKanban, color: 'bg-slate-100 text-slate-500' };
                  const Icon = meta.icon;
                  return (
                    <li key={event.id} className="grid gap-3 px-5 py-4 sm:grid-cols-[38px_minmax(0,1fr)_auto] sm:items-center">
                      <span className={`flex h-9 w-9 items-center justify-center rounded-xl ${meta.color}`}><Icon className="h-4 w-4" /></span>
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-slate-700">{meta.label}{event.eventType === 'ai_request' && typeof event.payload.level === 'number' ? <span className="ml-2 text-[10px] font-normal text-[#a5681e]">L{event.payload.level} 支架</span> : null}</p>
                        {event.projectName || typeof event.payload.taskTitle === 'string' ? <p className="mt-0.5 truncate text-xs text-slate-400">{event.projectName ?? String(event.payload.taskTitle)}</p> : null}
                      </div>
                      <time className="font-mono text-[10px] text-slate-400">{new Date(event.createdAt).toLocaleString('zh-CN', { month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit' })}</time>
                    </li>
                  );
                })}
              </ol>
            </div>
          )}
        </section>
      ) : null}

      {projects.length > 0 ? (
        <section className="mt-9">
          <div className="flex items-center justify-between"><h2 className="section-heading">作品档案</h2><Link href="/projects" className="inline-flex items-center gap-1 text-xs font-medium text-primary">全部项目 <ArrowRight className="h-3 w-3" /></Link></div>
          <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {projects.slice(0, 6).map((project) => (
              <Link key={project.id} href={`/workshop/${project.id}`} className="surface-panel surface-interactive rounded-2xl p-4">
                <h3 className="truncate text-sm font-semibold text-slate-800">{project.productName || '未命名产品'}</h3>
                <p className="mt-2 text-xs text-slate-500">{project.status === 'graded' && project.grade ? `评价：${project.grade}` : project.taskTitle}</p>
              </Link>
            ))}
          </div>
        </section>
      ) : null}
    </div>
  );
}
