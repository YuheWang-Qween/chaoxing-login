import { NextRequest, NextResponse } from 'next/server';
import { getSupabaseAdminClient } from '@/lib/supabase-client';
import { loadProjectContext, requireStudentOwner } from '@/lib/api-helpers';
import {
  countSuccessExecutions,
  getChaptersWithPoints,
  getCurrentGraph,
  logLearningEvent,
  unlockedChapterMax,
} from '@/lib/data';
import { validateGraph } from '@/lib/workflow/validator';
import type { WFGraph } from '@/lib/workflow/engine';

export async function POST(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { ctx, error } = await loadProjectContext(request, id);
  if (error || !ctx) return error ?? NextResponse.json({ error: '加载失败' }, { status: 500 });

  const denied = requireStudentOwner(ctx);
  if (denied) return denied;

  if (ctx.project.status === 'submitted' || ctx.project.status === 'graded') {
    return NextResponse.json({ error: '项目已提交，请等待教师评价' }, { status: 400 });
  }

  const body = (await request.json().catch(() => ({}))) as {
    selfCheck?: Array<{ name: string; level: string }>;
  };

  const current = await getCurrentGraph(id);
  if (!current || current.graph.nodes.length === 0) {
    return NextResponse.json({ error: '还没有搭建任务流，无法提交' }, { status: 400 });
  }

  const chapters = await getChaptersWithPoints();
  const issues = validateGraph(current.graph as unknown as WFGraph, unlockedChapterMax(chapters));
  const errors = issues.filter((i) => i.level === 'error');
  if (errors.length > 0) {
    return NextResponse.json(
      { error: `任务流还有 ${errors.length} 个逻辑错误未解决：${errors[0].message}` },
      { status: 400 },
    );
  }

  const successCount = await countSuccessExecutions(id);
  if (successCount === 0) {
    return NextResponse.json(
      { error: '提交前请至少完整运行一次任务流并成功结束' },
      { status: 400 },
    );
  }

  const db = getSupabaseAdminClient();
  const { error: updateError } = await db
    .from('student_projects')
    .update({
      status: 'submitted',
      current_phase: 'build',
      submitted_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    })
    .eq('id', id);
  if (updateError) return NextResponse.json({ error: updateError.message }, { status: 500 });

  await logLearningEvent(id, ctx.project.studentId, 'submit', {
    selfCheck: Array.isArray(body.selfCheck) ? body.selfCheck.slice(0, 10) : [],
    graphVersion: current.version,
  });

  return NextResponse.json({ ok: true });
}
