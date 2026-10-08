import Link from 'next/link';
import { getServerSession } from '@/lib/session';
import UserAvatar from '@/components/user-avatar';
import {
  listStudentProjects,
  listMyAttempts,
  listLearningEvents,
  getChaptersWithPoints,
} from '@/lib/data';

export const metadata = { title: '学习档案' };

const EVENT_LABELS: Record<string, string> = {
  task_join: '加入任务，开始创作',
  idea_submit: '提交了产品构想',
  requirement_confirm: '完成需求分析',
  workflow_save: '保存了任务流',
  execution_success: '成功运行了任务流',
  execution_error: '任务流运行出错，返回修改',
  submit: '提交项目等待评价',
  teacher_feedback: '收到教师评价',
  ai_request: '向 AI 导师请教',
};

const EVENT_ICONS: Record<string, string> = {
  task_join: '🚀',
  idea_submit: '💡',
  requirement_confirm: '📋',
  workflow_save: '🔧',
  execution_success: '✅',
  execution_error: '🔁',
  submit: '📦',
  teacher_feedback: '📝',
  ai_request: '🤖',
};

export default async function ProfilePage() {
  const session = (await getServerSession())!;
  const isTeacher = session.profile.role === 'teacher';

  const [projects, attempts, events, chapters] = await Promise.all([
    listStudentProjects(session.userId),
    isTeacher ? Promise.resolve([]) : listMyAttempts(session.userId),
    isTeacher ? Promise.resolve([]) : listLearningEvents(session.userId, 30),
    getChaptersWithPoints(),
  ]);

  const submitted = projects.filter((p) => ['submitted', 'graded'].includes(p.status)).length;
  const graded = projects.filter((p) => p.status === 'graded').length;
  const correctAttempts = attempts.filter((a) => a.isCorrect).length;
  const attemptRate = attempts.length > 0 ? Math.round((correctAttempts / attempts.length) * 100) : 0;
  const unlockedCount = chapters.filter((c) => c.isUnlocked).length;

  return (
    <div className="mx-auto max-w-4xl p-6">
      <h1 className="text-lg font-semibold text-slate-800">学习档案</h1>

      <div className="mt-5 flex items-center gap-4 rounded-xl border border-slate-200 bg-white p-4">
        <UserAvatar
          avatarUrl={session.profile.avatarUrl ?? ''}
          displayName={session.profile.displayName ?? '同学'}
        />
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-base font-medium text-slate-800">
              {session.profile.displayName ?? '同学'}
            </span>
            <span className="rounded-md bg-slate-100 px-1.5 py-0.5 text-xs text-slate-500">
              {isTeacher ? '教师' : '学生'}
            </span>
          </div>
          <p className="mt-0.5 truncate text-xs text-slate-500">
            {[
              session.profile.orgName,
              session.profile.studentNumber,
            ].filter(Boolean).join(' · ') || '超星账号用户'}
          </p>
        </div>
      </div>

      <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4">
        {[
          { label: '参与项目', value: projects.length },
          { label: '已提交', value: submitted },
          { label: '已获评价', value: graded },
          { label: '解锁章节', value: `${unlockedCount}/${chapters.length}` },
        ].map((stat) => (
          <div key={stat.label} className="rounded-xl border border-slate-200 bg-white p-4">
            <div className="text-xl font-semibold text-[#3e5c82]">{stat.value}</div>
            <div className="mt-0.5 text-xs text-slate-500">{stat.label}</div>
          </div>
        ))}
      </div>

      {!isTeacher && (
        <>
          <div className="mt-3 rounded-xl border border-slate-200 bg-white p-4">
            <div className="flex items-center justify-between text-sm">
              <span className="font-medium text-slate-700">课后练习正确率</span>
              <span className="text-slate-500">
                {correctAttempts} / {attempts.length} 题
              </span>
            </div>
            <div className="mt-2 h-2 overflow-hidden rounded-full bg-slate-100">
              <div
                className="h-full rounded-full bg-[#3e5c82] transition-all"
                style={{ width: `${attemptRate}%` }}
              />
            </div>
            <p className="mt-1.5 text-xs text-slate-400">
              {attempts.length === 0 ? '还没有答题记录，去课后练习试试。' : `当前正确率 ${attemptRate}%`}
            </p>
          </div>

          <h2 className="mt-8 text-sm font-medium text-slate-700">成长时间线</h2>
          {events.length === 0 ? (
            <p className="mt-3 rounded-xl border border-dashed border-slate-300 bg-white p-6 text-center text-sm text-slate-500">
              暂无学习记录，从项目广场开始你的第一次创作吧。
            </p>
          ) : (
            <ol className="mt-3 space-y-2.5">
              {events.map((event) => (
                <li
                  key={event.id}
                  className="flex items-center gap-3 rounded-xl border border-slate-200 bg-white px-4 py-3"
                >
                  <span className="text-base">{EVENT_ICONS[event.eventType] ?? '•'}</span>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm text-slate-700">
                      {EVENT_LABELS[event.eventType] ?? event.eventType}
                      {event.eventType === 'ai_request' && typeof event.payload.level === 'number' && (
                        <span className="ml-1.5 text-xs text-[#8a6220]">L{event.payload.level} 支架</span>
                      )}
                    </p>
                    {(event.projectName || typeof event.payload.taskTitle === 'string') && (
                      <p className="truncate text-xs text-slate-400">
                        {event.projectName ?? String(event.payload.taskTitle)}
                      </p>
                    )}
                  </div>
                  <span className="shrink-0 text-[11px] text-slate-400">
                    {new Date(event.createdAt).toLocaleString('zh-CN', {
                      month: 'numeric',
                      day: 'numeric',
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                  </span>
                </li>
              ))}
            </ol>
          )}
        </>
      )}

      {projects.length > 0 && (
        <div className="mt-8">
          <h2 className="text-sm font-medium text-slate-700">我的项目</h2>
          <div className="mt-3 grid gap-2 sm:grid-cols-2">
            {projects.map((p) => (
              <Link
                key={p.id}
                href={`/workshop/${p.id}`}
                className="rounded-xl border border-slate-200 bg-white p-3.5 text-sm text-slate-700 transition-colors hover:border-[#3e5c82]/50"
              >
                <span className="font-medium">{p.productName ?? '未命名产品'}</span>
                <span className="ml-2 text-xs text-slate-400">
                  {p.status === 'graded' && p.grade ? `成绩 ${p.grade}` : p.status}
                </span>
              </Link>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
