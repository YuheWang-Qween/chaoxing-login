'use client';

import { ChapterUnlockToggle } from '@/components/chapter-unlock-toggle';
import type { ChapterWithPoints } from '@/lib/types';

export function ChapterManageList({ chapters }: { chapters: ChapterWithPoints[] }) {
  return (
    <div className="space-y-3">
      <p className="text-xs text-slate-500">
        解锁的章节知识，学生才能在工坊画布中使用对应节点。请按实际教学进度控制解锁节奏。
      </p>
      {chapters.map((chapter) => (
        <div
          key={chapter.id}
          className="flex items-center justify-between rounded-xl border border-slate-200 bg-white px-4 py-3"
        >
          <div>
            <p className="text-sm font-medium text-slate-800">
              第 {chapter.chapterNo} 章 · {chapter.title}
            </p>
            <p className="mt-0.5 text-xs text-slate-400">
              {chapter.points.length} 个知识点
              {chapter.points.length > 0 && `：${chapter.points.map((p) => p.title).join('、')}`}
            </p>
          </div>
          <ChapterUnlockToggle chapterId={chapter.id} initialUnlocked={chapter.isUnlocked} />
        </div>
      ))}
    </div>
  );
}
