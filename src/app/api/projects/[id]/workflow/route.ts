import { NextRequest, NextResponse } from 'next/server';
import { getSupabaseAdminClient } from '@/lib/supabase-client';
import { loadProjectContext, requireStudentOwner } from '@/lib/api-helpers';
import { getChaptersWithPoints, logLearningEvent, unlockedChapterMax } from '@/lib/data';
import { validateGraph } from '@/lib/workflow/validator';
import type { WFGraph } from '@/lib/workflow/engine';

export async function PUT(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { ctx, error } = await loadProjectContext(request, id);
  if (error || !ctx) return error ?? NextResponse.json({ error: '加载失败' }, { status: 500 });

  const denied = requireStudentOwner(ctx);
  if (denied) return denied;

  const body = (await request.json().catch(() => ({}))) as {
    graph?: { nodes?: unknown[]; edges?: unknown[] };
    snapshot?: boolean;
  };
  const graph = body.graph;
  if (!graph || !Array.isArray(graph.nodes) || !Array.isArray(graph.edges)) {
    return NextResponse.json({ error: '任务流数据格式不正确' }, { status: 400 });
  }

  const wfGraph = graph as unknown as WFGraph;
  const chapters = await getChaptersWithPoints();
  const unlockedMax = unlockedChapterMax(chapters);
  const issues = validateGraph(wfGraph, unlockedMax);
  const errors = issues.filter((i) => i.level === 'error');

  const knowledgeBlocked = errors.filter((i) =>
    i.message.includes('还没有解锁'),
  );
  if (knowledgeBlocked.length > 0) {
    return NextResponse.json(
      { error: knowledgeBlocked[0].message, issues },
      { status: 403 },
    );
  }

  const db = getSupabaseAdminClient();
  const { data: current } = await db
    .from('workflow_graphs')
    .select('id, version')
    .eq('project_id', id)
    .eq('is_current', true)
    .order('version', { ascending: false })
    .limit(1)
    .maybeSingle();

  if (body.snapshot || !current) {
    if (current) {
      await db.from('workflow_graphs').update({ is_current: false }).eq('id', current.id);
    }
    const { error: insertError } = await db.from('workflow_graphs').insert({
      project_id: id,
      version: (current?.version ?? 0) + 1,
      graph: wfGraph as unknown as Record<string, unknown>,
      is_current: true,
    });
    if (insertError) return NextResponse.json({ error: insertError.message }, { status: 500 });
    await logLearningEvent(id, ctx.project.studentId, 'workflow_save', {
      nodeCount: wfGraph.nodes.length,
      edgeCount: wfGraph.edges.length,
    });
  } else {
    const { error: updateError } = await db
      .from('workflow_graphs')
      .update({ graph: wfGraph as unknown as Record<string, unknown> })
      .eq('id', current.id);
    if (updateError) return NextResponse.json({ error: updateError.message }, { status: 500 });
  }

  const { error: touchError } = await db
    .from('student_projects')
    .update({ updated_at: new Date().toISOString() })
    .eq('id', id);
  if (touchError) console.error('touch project failed:', touchError.message);

  return NextResponse.json({ ok: true, issues });
}
