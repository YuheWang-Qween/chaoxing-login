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
  task_join: { label: '加入任务，开始创作', icon: Rocket, color: 'bg-accent text-primary' },
  idea_submit: { label: '提交了产品构想', icon: Lightbulb, color: 'bg-warning-soft text-warning' },
  requirement_confirm: { label: '完成需求分析', icon: ClipboardCheck, color: 'bg-accent text-primary' },
  workflow_save: { label: '保存了任务流', icon: Wrench, color: 'bg-accent text-primary' },
  execution_success: { label: '成功运行了任务流', icon: Play, color: 'bg-success-soft text-success' },
  execution_error: { label: '任务流运行出错，返回修改', icon: RotateCcw, color: 'bg-destructive/10 text-destructive' },
  submit: { label: '提交项目等待评价', icon: Box, color: 'bg-accent text-primary' },
  teacher_feedback: { label: '收到教师评价', icon: CheckCircle2, color: 'bg-success-soft text-success' },
  ai_request: { label: '向 AI 导师请教', icon: Bot, color: 'bg-warning-soft text-warning' },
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
        <p className="page-kicker">我的学习历程</p>
        <h1 className="page-title mt-2">学习档案</h1>
        <p className="page-lede">记录你如何理解问题、迭代方案，并完成自己的教育产品。</p>
      </div>

      <section className="surface-panel mt-8 overflow-hidden rounded-2xl">
        <div className="blueprint-grid flex flex-wrap items-center gap-4 border-b border-border px-6 py-6 md:px-8">
          <UserAvatar avatarUrl={session.profile.avatarUrl ?? ''} displayName={session.profile.displayName ?? '同学'} />
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-lg font-semibold text-foreground">{session.profile.displayName ?? '同学'}</h2>
              <span className="rounded-lg border border-border bg-card px-2 py-0.5 text-[10px] text-muted-foreground">{isTeacher ? '教师' : '学生'}</span>
            </div>
            <p className="mt-1 truncate text-xs text-muted-foreground">{[session.profile.orgName, session.profile.studentNumber].filter(Boolean).join(' · ') || '超星账号用户'}</p>
          </div>
          <span className="hidden text-[11px] tracking-wide text-muted-foreground sm:inline">创作记录</span>
        </div>
        <div className="grid grid-cols-3 divide-x divide-border">
          {[
            { label: '参与项目', value: projects.length },
            { label: '完成提交', value: submitted },
            { label: '获得评价', value: graded },
          ].map((stat) => (
            <div key={stat.label} className="px-4 py-5 text-center">
              <div className="text-2xl font-semibold tracking-tight text-foreground">{stat.value}</div>
              <div className="mt-1 text-[11px] text-muted-foreground">{stat.label}</div>
            </div>
          ))}
        </div>
      </section>

      {!isTeacher ? (
        <section className="mt-9">
          <div className="flex items-end justify-between">
            <div><h2 className="section-heading">成长轨迹</h2><p className="mt-1 text-xs text-muted-foreground">按时间回看你的关键创作动作。</p></div>
            <span className="font-mono text-[10px] uppercase tracking-[0.16em] text-muted-foreground">最近 30 条记录</span>
          </div>
          {events.length === 0 ? (
            <div className="empty-state mt-4"><p className="text-sm font-medium text-secondary-foreground">还没有创作记录</p><p className="mt-1 text-xs text-muted-foreground">从项目广场领取任务后，重要节点会自动记录在这里。</p></div>
          ) : (
            <div className="surface-panel mt-4 overflow-hidden rounded-2xl bg-card">
              <ol className="divide-y divide-border">
                {events.map((event) => {
                  const meta = EVENT_META[event.eventType] ?? { label: event.eventType, icon: FolderKanban, color: 'bg-muted text-muted-foreground' };
                  const Icon = meta.icon;
                  return (
                    <li key={event.id} className="grid gap-3 px-5 py-4 sm:grid-cols-[38px_minmax(0,1fr)_auto] sm:items-center">
                      <span className={`flex h-9 w-9 items-center justify-center rounded-xl ${meta.color}`}><Icon className="h-4 w-4" /></span>
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-secondary-foreground">{meta.label}{event.eventType === 'ai_request' && typeof event.payload.level === 'number' ? <span className="ml-2 text-[10px] font-normal text-warning">L{event.payload.level} 支架</span> : null}</p>
                        {event.projectName || typeof event.payload.taskTitle === 'string' ? <p className="mt-0.5 truncate text-xs text-muted-foreground">{event.projectName ?? String(event.payload.taskTitle)}</p> : null}
                      </div>
                      <time className="font-mono text-[10px] text-muted-foreground">{new Date(event.createdAt).toLocaleString('zh-CN', { month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit' })}</time>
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
                <h3 className="truncate text-sm font-semibold text-foreground">{project.productName || '未命名产品'}</h3>
                <p className="mt-2 text-xs text-muted-foreground">{project.status === 'graded' && project.grade ? `评价：${project.grade}` : project.taskTitle}</p>
              </Link>
            ))}
          </div>
        </section>
      ) : null}
    </div>
  );
}
