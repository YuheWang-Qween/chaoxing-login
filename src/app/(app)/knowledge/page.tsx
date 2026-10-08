import { getServerSession } from '@/lib/session';
import { getChaptersWithPoints } from '@/lib/data';
import { ChapterUnlockToggle } from '@/components/chapter-unlock-toggle';
import { Lock } from 'lucide-react';

export const metadata = { title: '知识中心' };

export default async function KnowledgePage() {
  const session = (await getServerSession())!;
  const isTeacher = session.profile.role === 'teacher';
  const chapters = await getChaptersWithPoints();

  return (
    <div className="mx-auto max-w-5xl p-6">
      <div className="flex items-end justify-between">
        <div>
          <h1 className="text-lg font-semibold text-slate-800">C 语言知识中心</h1>
          <p className="mt-1 text-sm text-slate-500">
            知识按《C 程序设计（第五版）》（谭浩强）章节组织。解锁的章节知识可以在工坊里作为节点使用。
          </p>
        </div>
        <span className="hidden shrink-0 text-xs text-slate-400 sm:block">
          已解锁 {chapters.filter((c) => c.isUnlocked).length} / {chapters.length} 章
        </span>
      </div>

      <div className="mt-6 space-y-5">
        {chapters.map((chapter) => {
          const locked = !chapter.isUnlocked && !isTeacher;
          return (
            <section
              key={chapter.id}
              className={`rounded-xl border bg-white p-5 ${chapter.isUnlocked ? 'border-slate-200' : 'border-slate-200 opacity-80'}`}
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <span
                    className={`flex h-8 w-8 items-center justify-center rounded-lg text-sm font-medium ${
                      chapter.isUnlocked ? 'bg-[#3e5c82]/10 text-[#3e5c82]' : 'bg-slate-100 text-slate-400'
                    }`}
                  >
                    {chapter.chapterNo}
                  </span>
                  <div>
                    <h2 className="text-sm font-medium text-slate-800">{chapter.title}</h2>
                    {chapter.description && (
                      <p className="mt-0.5 text-xs text-slate-500">{chapter.description}</p>
                    )}
                  </div>
                </div>
                {isTeacher ? (
                  <ChapterUnlockToggle chapterId={chapter.id} initialUnlocked={chapter.isUnlocked} />
                ) : locked ? (
                  <span className="flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-1 text-[11px] text-slate-400">
                    <Lock className="h-3 w-3" />
                    跟随课程进度解锁
                  </span>
                ) : (
                  <span className="rounded-full bg-[#2e7d5b]/10 px-2.5 py-1 text-[11px] text-[#2e7d5b]">已解锁</span>
                )}
              </div>

              <div className="mt-4 grid gap-3 md:grid-cols-2">
                {chapter.points.map((point) => (
                  <div
                    key={point.id}
                    className={`rounded-lg border border-slate-100 bg-slate-50/60 p-3.5 ${
                      locked ? 'opacity-50' : ''
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-[13px] font-medium text-slate-700">{point.title}</span>
                      {point.nodeType && (
                        <span className="rounded bg-[#3e5c82]/10 px-1.5 py-0.5 text-[10px] text-[#3e5c82]">
                          对应「{point.nodeType}」节点
                        </span>
                      )}
                    </div>
                    <p className="mt-1.5 text-xs leading-relaxed text-slate-600">{point.concept}</p>
                    <div className="mt-2 space-y-1.5 border-t border-slate-200/70 pt-2">
                      <p className="text-[11px] leading-relaxed text-slate-500">
                        <span className="font-medium text-slate-600">通俗理解：</span>
                        {point.plainExplanation}
                      </p>
                      <p className="text-[11px] leading-relaxed text-[#8a6220]">
                        <span className="font-medium">计算思维：</span>
                        {point.thinkingSkill}
                      </p>
                      <p className="text-[11px] leading-relaxed text-slate-500">
                        <span className="font-medium text-slate-600">教育应用：</span>
                        {point.eduCase}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          );
        })}
      </div>
    </div>
  );
}
