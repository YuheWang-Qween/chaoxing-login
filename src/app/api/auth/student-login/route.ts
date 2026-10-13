import { NextRequest, NextResponse } from 'next/server';
import { createSupabaseRouteClient } from '@/lib/supabase-ssr';
import { getSupabaseAdminClient } from '@/lib/supabase-client';

export const runtime = 'nodejs';

export async function POST(request: NextRequest) {
  let body: { studentNumber?: unknown; password?: unknown };
  try {
    body = (await request.json()) as { studentNumber?: unknown; password?: unknown };
  } catch {
    return NextResponse.json({ error: '请求格式不正确' }, { status: 400 });
  }

  const studentNumber = typeof body.studentNumber === 'string' ? body.studentNumber.trim() : '';
  const password = typeof body.password === 'string' ? body.password : '';
  if (!studentNumber || !password) {
    return NextResponse.json({ error: '请输入学号和密码' }, { status: 400 });
  }

  const email = `${studentNumber}@cx-student.local`;

  try {
    const { supabase, applyToResponse } = createSupabaseRouteClient(request);
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) {
      return NextResponse.json({ error: '学号或密码不正确' }, { status: 401 });
    }

    const { data: userData } = await supabase.auth.getUser();
    const user = userData?.user;

    // 学生端登录一律是学生身份：角色随登录入口刷新。
    if (user) {
      try {
        const admin = getSupabaseAdminClient();
        const displayName =
          typeof user.user_metadata?.full_name === 'string' ? user.user_metadata.full_name : null;
        const { data: existing } = await admin
          .from('profiles')
          .select('id')
          .eq('id', user.id)
          .maybeSingle();
        if (existing) {
          await admin
            .from('profiles')
            .update({ role: 'student', updated_at: new Date().toISOString() })
            .eq('id', user.id);
        } else {
          await admin.from('profiles').insert({
            id: user.id,
            role: 'student',
            display_name: displayName ?? studentNumber,
            student_number: studentNumber,
          });
        }
      } catch (profileError) {
        console.error('刷新学号登录档案失败:', profileError);
      }
    }

    return applyToResponse(NextResponse.json({ ok: true, next: '/home' }));
  } catch (error) {
    if (error instanceof Error && /SERVICE_ROLE_KEY is not set/.test(error.message)) {
      return NextResponse.json(
        { error: '学号登录需要配置 COZE_SUPABASE_SERVICE_ROLE_KEY，请联系管理员' },
        { status: 501 },
      );
    }
    console.error('学号登录失败:', error);
    return NextResponse.json({ error: '登录失败，请稍后重试' }, { status: 500 });
  }
}
