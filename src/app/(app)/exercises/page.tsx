import { getServerSession } from '@/lib/session';
import { getChaptersWithPoints, listExercisesByChapter } from '@/lib/data';
import { redirect } from 'next/navigation';
import { ExerciseCard } from '@/components/exercise-card';

export const metadata = { title: '课后练习' };

export default async function ExercisesPage() {
  const session = (await getServerSession())!;
  if (session.profile.role !== 'student') redirect('/home');

  const chapters = await getChaptersWithPoints();
  const unlocked = chapters.filter((c) => c.isUnlocked);
  const withExercises = await Promise.all(
    unlocked.map(async (chapter) => ({
      chapter,
      exercises: await listExercisesByChapter(chapter.id),
    })),
  );
  const practiceable = withExercises.filter((c) => c.exercises.length > 0);

  return (
    <div className="mx-auto max-w-4xl p-6">
      <h1 className="text-lg font-semibold text-slate-800">课后练习</h1>
      <p className="mt-1 text-sm text-slate-500">
        概念理解与程序阅读题，巩固已解锁章节的知识。答题结果会记入你的学习档案。
      </p>

      {practiceable.length === 0 ? (
        <div className="mt-10 rounded-xl border border-dashed border-slate-300 bg-white p-10 text-center text-sm text-slate-500">
          当前解锁的章节还没有练习题。
        </div>
      ) : (
        <div className="mt-6 space-y-8">
          {practiceable.map(({ chapter, exercises }) => (
            <section key={chapter.id}>
              <h2 className="mb-3 flex items-center gap-2 text-sm font-medium text-slate-700">
                <span className="rounded bg-[#3e5c82]/10 px-1.5 py-0.5 text-xs text-[#3e5c82]">
                  第 {chapter.chapterNo} 章
                </span>
                {chapter.title}
              </h2>
              <div className="space-y-3">
                {exercises.map((exercise, index) => (
                  <ExerciseCard key={exercise.id} exercise={exercise} index={index + 1} />
                ))}
              </div>
            </section>
          ))}
        </div>
      )}
    </div>
  );
}
