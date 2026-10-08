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
  const productName = String(body.productName ?? '').trim();
  const features = Array.isArray(body.features)
    ? body.features.map((f) => String(f).trim()).filter(Boolean)
    : [];
  const dataFields = Array.isArray(body.dataFields)
    ? body.dataFields.map((f) => String(f).trim()).filter(Boolean)
    : [];
  const feedbackRules = String(body.feedbackRules ?? '').trim();
  const aiSuggestions = Array.isArray(body.aiSuggestions)
    ? body.aiSuggestions.map((s) => String(s).trim()).filter(Boolean)
    : [];
  const confirm = Boolean(body.confirm);

  if (confirm && (!productName || features.length === 0 || !feedbackRules)) {
    return NextResponse.json(
      { error: '确认需求前，请完整填写产品名称、功能列表与反馈规则' },
      { status: 400 },
    );
  }

  const db = getSupabaseAdminClient();
  const { data: latest } = await db
    .from('requirement_versions')
    .select('version')
    .eq('project_id', id)
    .order('version', { ascending: false })
    .limit(1)
    .maybeSingle();
  const nextVersion = (latest?.version ?? 0) + 1;

  const { error: insertError } = await db.from('requirement_versions').insert({
    project_id: id,
    version: nextVersion,
    content: { productName, features, dataFields, feedbackRules },
    ai_suggestions: aiSuggestions,
    confirmed: confirm,
  });
  if (insertError) return NextResponse.json({ error: insertError.message }, { status: 500 });

  if (confirm) {
    const { error: updateError } = await db
      .from('student_projects')
      .update({
        status: 'build',
        current_phase: 'build',
        product_name: productName,
        updated_at: new Date().toISOString(),
      })
      .eq('id', id);
    if (updateError) return NextResponse.json({ error: updateError.message }, { status: 500 });

    await logLearningEvent(id, ctx.project.studentId, 'requirement_confirm', {
      version: nextVersion,
      productName,
      featureCount: features.length,
    });
    return NextResponse.json({ ok: true, version: nextVersion, phase: 'build' });
  }

  return NextResponse.json({ ok: true, version: nextVersion, phase: ctx.project.currentPhase });
}
