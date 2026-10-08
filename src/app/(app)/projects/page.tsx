import Link from 'next/link';
import { getServerSession } from '@/lib/session';
import { listStudentProjects } from '@/lib/data';
import { ProjectStatusBadge } from '@/components/status-badge';

export const metadata = { title: '我的项目' };

export default async function ProjectsPage() {
  const session = (await getServerSession())!;
  const projects = await listStudentProjects(session.userId);

  return (
    <div className="mx-auto max-w-5xl p-6">
      <h1 className="text-lg font-semibold text-slate-800">我的项目</h1>
      <p className="mt-1 text-sm text-slate-500">你参与的所有产品创作项目，点击继续创作。</p>

      {projects.length === 0 ? (
        <div className="mt-10 rounded-xl border border-dashed border-slate-300 bg-white p-10 text-center">
          <p className="text-sm text-slate-500">还没有开始任何项目</p>
          <p className="mt-1 text-xs text-slate-400">去项目广场找一个感兴趣的任务，开启你的第一个教育产品吧。</p>
          <Link
            href="/square"
            className="mt-4 inline-flex items-center rounded-lg bg-[#3e5c82] px-4 py-2 text-sm text-white hover:bg-[#35496a]"
          >
            去项目广场
          </Link>
        </div>
      ) : (
        <div className="mt-6 space-y-3">
          {projects.map((p) => (
            <Link
              key={p.id}
              href={`/workshop/${p.id}`}
              className="block rounded-xl border border-slate-200 bg-white p-4 transition-colors hover:border-[#3e5c82]/50"
            >
              <div className="flex items-center gap-3">
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <span className="truncate text-sm font-medium text-slate-800">
                      {p.productName ?? '未命名产品'}
                    </span>
                    <ProjectStatusBadge status={p.status} />
                  </div>
                  <div className="mt-1 truncate text-xs text-slate-500">任务：{p.taskTitle}</div>
                  <div className="mt-1 text-[11px] text-slate-400">
                    最近更新：{new Date(p.updatedAt).toLocaleString('zh-CN')}
                  </div>
                </div>
                <span className="shrink-0 text-xs text-[#3e5c82]">继续创作 →</span>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
