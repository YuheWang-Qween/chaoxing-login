import { NextRequest, NextResponse } from 'next/server';
import { getAppSession, unauthorized } from '@/lib/session';
import { getSupabaseAdminClient } from '@/lib/supabase-client';

export async function POST(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await getAppSession(request);
  if (!session) return unauthorized();
  if (session.profile.role !== 'student') {
    return NextResponse.json({ error: '习题练习面向学生开放' }, { status: 403 });
  }

  const { id } = await params;
  const body = (await request.json().catch(() => ({}))) as { answer?: string };
  const answer = String(body.answer ?? '').trim().slice(0, 200);
  if (!answer) return NextResponse.json({ error: '请选择一个答案' }, { status: 400 });

  const db = getSupabaseAdminClient();
  const { data: exercise } = await db
    .from('exercises')
    .select('id, chapter_id, answer, explanation')
    .eq('id', id)
    .maybeSingle();
  if (!exercise) return NextResponse.json({ error: '习题不存在' }, { status: 404 });

  // 教学进度后端二次校验：未解锁章节的习题不允许作答
  const { data: chapter } = await db
    .from('chapters')
    .select('is_unlocked, chapter_no')
    .eq('id', exercise.chapter_id)
    .maybeSingle();
  if (!chapter || !chapter.is_unlocked) {
    return NextResponse.json(
      { error: '这一章还没有解锁，先去知识中心学习已解锁的章节吧' },
      { status: 403 },
    );
  }

  const isCorrect = answer === String(exercise.answer).trim();
  const { error: insertError } = await db.from('exercise_attempts').insert({
    exercise_id: id,
    student_id: session.userId,
    answer,
    is_correct: isCorrect,
  });
  if (insertError) return NextResponse.json({ error: insertError.message }, { status: 500 });

  return NextResponse.json({
    ok: true,
    correct: isCorrect,
    answer: String(exercise.answer),
    explanation: String(exercise.explanation),
  });
}
