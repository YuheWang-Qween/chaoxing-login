import { NextRequest, NextResponse } from 'next/server';
import { getAppSession, unauthorized, forbiddenTeacherOnly } from '@/lib/session';
import { getSupabaseAdminClient } from '@/lib/supabase-client';
import { normalizeExampleTask, parseWorkflowExample, checkWorkflowExample, type ApprovedWorkflowExample } from '@/lib/workflow/example-review';
import { verifyExampleDraft } from '@/lib/ai/example-receipt';

export async function POST(request: NextRequest) {
  const session = await getAppSession(request);
  if (!session) return unauthorized();
  if (session.profile.role !== 'teacher') return forbiddenTeacherOnly();

  const raw: unknown = await request.json().catch(() => null);
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return NextResponse.json({ error: '任务格式无效' }, { status: 400 });
  const body = raw as Record<string, unknown>;
  const str = (key: string, max: number): string => String(body[key] ?? '').trim().slice(0, max);
  const list = (key: string, max: number, limit: number): string[] =>
    Array.isArray(body[key])
      ? (body[key] as unknown[]).map((v) => String(v).trim().slice(0, max)).filter(Boolean).slice(0, limit)
      : [];

  let task;
  try { task = normalizeExampleTask(body); }
  catch (error) { return NextResponse.json({ error: error instanceof Error ? error.message : '任务内容无效' }, { status: 400 }); }
  const { title, scene, background, problem, requirements, completionCriteria } = task;

  let approvedExample: ApprovedWorkflowExample;
  try {
    if (body.exampleReviewed !== true) throw new Error('请先查看、试运行并审核配套示例');
    const example = parseWorkflowExample(body.example);
    verifyExampleDraft(body.exampleReceipt, task, example, session.userId);
    checkWorkflowExample(example);
    approvedExample = { example, reviewedBy: session.userId, reviewedAt: new Date().toISOString(), source: 'ai' };
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : '配套示例审核失败' }, { status: 400 });
  }

  const deadlineRaw = str('deadline', 40);
  if (deadlineRaw && !Number.isFinite(new Date(deadlineRaw).getTime())) return NextResponse.json({ error: '截止时间无效' }, { status: 400 });
  const rubricRaw = Array.isArray(body.rubric) ? body.rubric : [];
  const rubric = rubricRaw
    .map((r) => {
      const item = r && typeof r === 'object' ? r as Record<string, unknown> : {};
      return { name: String(item.name ?? '').trim(), description: String(item.description ?? '').trim() };
    })
    .filter((r) => r.name)
    .slice(0, 8);

  const { data, error } = await getSupabaseAdminClient()
    .from('project_tasks')
    .insert({
      approved_example: approvedExample,
      title,
      scene,
      background,
      problem,
      target_users: task.targetUsers,
      requirements,
      recommended_features: task.recommendedFeatures,
      knowledge_scope: list('knowledgeScope', 40, 20),
      completion_criteria: completionCriteria,
      rubric,
      deadline: deadlineRaw ? new Date(deadlineRaw).toISOString() : null,
      publisher_id: session.userId,
      publisher_name: session.profile.displayName ?? '教师',
      status: 'published',
    })
    .select('id')
    .single();

  if (error || !data) return NextResponse.json({ error: error?.code === 'PGRST204' || error?.code === '42703' ? '配套示例存储尚未就绪，请联系管理员完成数据库升级。项目尚未发布。' : '发布失败，请重试' }, { status: 500 });
  return NextResponse.json({ ok: true, taskId: data.id });
}
