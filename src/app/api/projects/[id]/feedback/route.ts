import { NextRequest, NextResponse } from 'next/server';
import { getSupabaseAdminClient } from '@/lib/supabase-client';
import { loadProjectContext } from '@/lib/api-helpers';
import { logLearningEvent } from '@/lib/data';

export async function POST(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { ctx, error } = await loadProjectContext(request, id);
  if (error || !ctx) return error ?? NextResponse.json({ error: '加载失败' }, { status: 500 });

  if (ctx.session.profile.role !== 'teacher') {
    return NextResponse.json({ error: '仅教师可以评价作品' }, { status: 403 });
  }

  const body = (await request.json().catch(() => ({}))) as { feedback?: string; grade?: string };
  const feedback = String(body.feedback ?? '').trim();
  const grade = String(body.grade ?? '').trim();

  if (!feedback) return NextResponse.json({ error: '请填写评价内容' }, { status: 400 });
  if (!['优秀', '良好', '合格', '需改进'].includes(grade)) {
    return NextResponse.json({ error: '请选择评价等级' }, { status: 400 });
  }

  const db = getSupabaseAdminClient();
  const { error: updateError } = await db
    .from('student_projects')
    .update({
      teacher_feedback: feedback.slice(0, 2000),
      grade,
      status: 'graded',
      updated_at: new Date().toISOString(),
    })
    .eq('id', id);
  if (updateError) return NextResponse.json({ error: updateError.message }, { status: 500 });

  await logLearningEvent(id, ctx.project.studentId, 'teacher_feedback', { grade });

  return NextResponse.json({ ok: true });
}
