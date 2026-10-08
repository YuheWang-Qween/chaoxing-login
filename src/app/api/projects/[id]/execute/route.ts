import { NextRequest, NextResponse } from 'next/server';
import { getSupabaseAdminClient } from '@/lib/supabase-client';
import { loadProjectContext, requireStudentOwner } from '@/lib/api-helpers';
import {
  getChaptersWithPoints,
  getCurrentGraph,
  logLearningEvent,
  unlockedChapterMax,
} from '@/lib/data';
import { executeGraph, type WFGraph } from '@/lib/workflow/engine';
import { validateGraph } from '@/lib/workflow/validator';

export async function POST(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { ctx, error } = await loadProjectContext(request, id);
  if (error || !ctx) return error ?? NextResponse.json({ error: '加载失败' }, { status: 500 });

  const denied = requireStudentOwner(ctx);
  if (denied) return denied;

  const body = (await request.json().catch(() => ({}))) as { inputs?: Record<string, string> };
  const inputs = body.inputs ?? {};

  const current = await getCurrentGraph(id);
  if (!current || current.graph.nodes.length === 0) {
    return NextResponse.json({ error: '还没有可执行的任务流' }, { status: 400 });
  }

  const chapters = await getChaptersWithPoints();
  const unlockedMax = unlockedChapterMax(chapters);
  const wfGraph = current.graph as unknown as WFGraph;

  // 教学进度后端二次校验：未解锁章节的节点不允许执行
  const knowledgeErrors = validateGraph(wfGraph, unlockedMax).filter(
    (i) => i.level === 'error' && i.message.includes('还没有解锁'),
  );
  if (knowledgeErrors.length > 0) {
    return NextResponse.json(
      { error: knowledgeErrors[0].message },
      { status: 403 },
    );
  }

  const result = executeGraph(wfGraph, inputs);

  const db = getSupabaseAdminClient();
  const { error: insertError } = await db.from('workflow_executions').insert({
    project_id: id,
    inputs,
    result: result as unknown as Record<string, unknown>,
    status: result.status,
  });
  if (insertError) console.error('save execution failed:', insertError.message);

  await db
    .from('student_projects')
    .update({ updated_at: new Date().toISOString() })
    .eq('id', id);
  await logLearningEvent(id, ctx.project.studentId, `execution_${result.status}`, {
    steps: result.steps,
    outputs: result.outputs.length,
  });

  return NextResponse.json({ ok: true, result });
}
