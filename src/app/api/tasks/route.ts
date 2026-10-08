import { NextRequest, NextResponse } from 'next/server';
import { getAppSession, unauthorized, forbiddenTeacherOnly } from '@/lib/session';
import { getSupabaseAdminClient } from '@/lib/supabase-client';

export async function POST(request: NextRequest) {
  const session = await getAppSession(request);
  if (!session) return unauthorized();
  if (session.profile.role !== 'teacher') return forbiddenTeacherOnly();

  const body = (await request.json().catch(() => ({}))) as Record<string, unknown>;
  const str = (key: string, max: number): string => String(body[key] ?? '').trim().slice(0, max);
  const list = (key: string, max: number, limit: number): string[] =>
    Array.isArray(body[key])
      ? (body[key] as unknown[]).map((v) => String(v).trim().slice(0, max)).filter(Boolean).slice(0, limit)
      : [];

  const title = str('title', 200);
  const scene = str('scene', 120);
  const background = str('background', 4000);
  const problem = str('problem', 4000);
  const requirements = str('requirements', 4000);
  const completionCriteria = str('completionCriteria', 2000);

  if (!title || !scene || !background || !problem || !requirements || !completionCriteria) {
    return NextResponse.json(
      { error: '请完整填写任务标题、场景、背景、问题、要求与完成标准' },
      { status: 400 },
    );
  }

  const deadlineRaw = str('deadline', 40);
  const rubricRaw = Array.isArray(body.rubric) ? body.rubric : [];
  const rubric = rubricRaw
    .map((r) => {
      const item = r as Record<string, unknown>;
      return { name: String(item.name ?? '').trim(), description: String(item.description ?? '').trim() };
    })
    .filter((r) => r.name)
    .slice(0, 8);

  const { data, error } = await getSupabaseAdminClient()
    .from('project_tasks')
    .insert({
      title,
      scene,
      background,
      problem,
      target_users: str('targetUsers', 200) || '学生',
      requirements,
      recommended_features: list('recommendedFeatures', 200, 10),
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

  if (error || !data) return NextResponse.json({ error: error?.message ?? '发布失败' }, { status: 500 });
  return NextResponse.json({ ok: true, taskId: data.id });
}
