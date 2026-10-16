import { NextRequest, NextResponse } from 'next/server';
import { getSupabaseAdminClient } from '@/lib/supabase-client';
import { loadProjectContext } from '@/lib/api-helpers';
import { getCurrentGraph, logLearningEvent } from '@/lib/data';
import { executeGraph, type WFGraph } from '@/lib/workflow/engine';
import { validateGraph } from '@/lib/workflow/validator';

export async function POST(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { ctx, error } = await loadProjectContext(request, id);
  if (error || !ctx) return error ?? NextResponse.json({ error: '加载失败' }, { status: 500 });

  // 学生运行本人项目；教师可以试跑学生产品（不计入运行历史与学习事件）。
  const isStudentOwner = ctx.project.studentId === ctx.session.userId;
  if (!isStudentOwner && ctx.session.profile.role !== 'teacher') {
    return Response.json({ error: '无权操作该项目' }, { status: 403 });
  }

  const body = (await request.json().catch(() => ({}))) as { inputs?: Record<string, string> };
  const inputs = body.inputs ?? {};

  const current = await getCurrentGraph(id);
  if (!current || current.graph.nodes.length === 0) {
    return NextResponse.json({ error: '还没有可执行的任务流' }, { status: 400 });
  }

  const wfGraph = current.graph as unknown as WFGraph;
  const validationErrors = validateGraph(wfGraph).filter((issue) => issue.level === 'error');
  if (validationErrors.length > 0) {
    return NextResponse.json({ error: validationErrors[0].message }, { status: 400 });
  }

  const result = executeGraph(wfGraph, inputs);

  if (isStudentOwner) {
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
  }

  return NextResponse.json({ ok: true, result });
}
