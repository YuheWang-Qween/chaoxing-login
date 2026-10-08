import { NextRequest, NextResponse } from 'next/server';
import { getAppSession, unauthorized } from '@/lib/session';
import { getSupabaseAdminClient } from '@/lib/supabase-client';
import { getTask, listStudentProjects, logLearningEvent } from '@/lib/data';
import { STUDENT_VIEW_COOKIE, isStudentViewCookie } from '@/lib/student-view';

export async function GET(request: NextRequest) {
  const session = await getAppSession(request);
  if (!session) return unauthorized();

  if (session.profile.role === 'teacher') {
    const { data, error } = await getSupabaseAdminClient()
      .from('student_projects')
      .select('*, project_tasks(title, scene), profiles(display_name, student_number)')
      .order('updated_at', { ascending: false });
    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    return NextResponse.json({
      projects: (data ?? []).map((row) => {
        const r = row as Record<string, unknown>;
        const task = (r.project_tasks ?? {}) as Record<string, unknown>;
        const profile = (r.profiles ?? {}) as Record<string, unknown>;
        return {
          ...r,
          task_title: task.title ?? '',
          task_scene: task.scene ?? '',
          student_name: profile.display_name ?? '',
          student_number: profile.student_number ?? '',
        };
      }),
    });
  }

  const projects = await listStudentProjects(session.userId);
  return NextResponse.json({ projects });
}

export async function POST(request: NextRequest) {
  const session = await getAppSession(request);
  if (!session) return unauthorized();

  const studentView =
    session.profile.role === 'teacher' &&
    isStudentViewCookie(request.cookies.get(STUDENT_VIEW_COOKIE)?.value);
  if (session.profile.role !== 'student' && !studentView) {
    return NextResponse.json(
      { error: '教师请先在「教师中心 → 学生视角」开启体验模式，再领取任务' },
      { status: 403 }
    );
  }

  const body = (await request.json().catch(() => ({}))) as { taskId?: string };
  const taskId = String(body.taskId ?? '').trim();
  if (!taskId) return NextResponse.json({ error: '缺少任务 ID' }, { status: 400 });

  const task = await getTask(taskId);
  if (!task || task.status !== 'published') {
    return NextResponse.json({ error: '任务不存在或未发布' }, { status: 404 });
  }

  const db = getSupabaseAdminClient();
  const { data: existing } = await db
    .from('student_projects')
    .select('id')
    .eq('task_id', taskId)
    .eq('student_id', session.userId)
    .maybeSingle();
  if (existing) {
    return NextResponse.json({ projectId: existing.id, existed: true });
  }

  const { data: created, error } = await db
    .from('student_projects')
    .insert({
      task_id: taskId,
      student_id: session.userId,
      status: 'idea',
      current_phase: 'idea',
    })
    .select('id')
    .single();

  if (error || !created) {
    return NextResponse.json({ error: '创建项目失败，请稍后重试' }, { status: 500 });
  }

  await logLearningEvent(created.id, session.userId, 'task_join', { taskId, taskTitle: task.title });
  return NextResponse.json({ projectId: created.id });
}
