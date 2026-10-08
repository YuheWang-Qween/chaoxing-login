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

  const body = (await request.json().catch(() => ({}))) as Record<string, unknown>;
  const motivation = String(body.motivation ?? '').trim();
  const productIdea = String(body.productIdea ?? '').trim();
  const expectedUsers = String(body.expectedUsers ?? '').trim();

  if (!productIdea) {
    return NextResponse.json({ error: '请先写下你的产品构想' }, { status: 400 });
  }

  const db = getSupabaseAdminClient();
  const { data: latest } = await db
    .from('project_ideas')
    .select('version')
    .eq('project_id', id)
    .order('version', { ascending: false })
    .limit(1)
    .maybeSingle();
  const nextVersion = (latest?.version ?? 0) + 1;

  const { error: insertError } = await db.from('project_ideas').insert({
    project_id: id,
    version: nextVersion,
    content: { motivation, productIdea, expectedUsers },
  });
  if (insertError) return NextResponse.json({ error: insertError.message }, { status: 500 });

  const { error: updateError } = await db
    .from('student_projects')
    .update({
      status: 'analysis',
      current_phase: 'analysis',
      updated_at: new Date().toISOString(),
    })
    .eq('id', id);
  if (updateError) return NextResponse.json({ error: updateError.message }, { status: 500 });

  await logLearningEvent(id, ctx.project.studentId, 'idea_submit', { version: nextVersion });
  return NextResponse.json({ ok: true, version: nextVersion, phase: 'analysis' });
}
