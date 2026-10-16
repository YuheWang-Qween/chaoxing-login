import { NextRequest, NextResponse } from 'next/server';
import { getSupabaseAdminClient } from '@/lib/supabase-client';
import { loadProjectContext, requireStudentOwner } from '@/lib/api-helpers';
import { logLearningEvent } from '@/lib/data';

export async function POST(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { ctx, error } = await loadProjectContext(request, id);
  if (error || !ctx) return error ?? NextResponse.json({ error: '加载失败' }, { status: 500 });

  const denied = requireStudentOwner(ctx);
  if (denied) return denied;

  if (ctx.project.status !== 'graded') {
    return NextResponse.json({ error: '只有已评价的作品才能继续优化' }, { status: 400 });
  }

  const db = getSupabaseAdminClient();
  const { error: updateError } = await db
    .from('student_projects')
    .update({
      status: 'build',
      current_phase: 'build',
      updated_at: new Date().toISOString(),
    })
    .eq('id', id);
  if (updateError) return NextResponse.json({ error: updateError.message }, { status: 500 });

  await logLearningEvent(id, ctx.project.studentId, 'revision_start', {});

  return NextResponse.json({ ok: true });
}
