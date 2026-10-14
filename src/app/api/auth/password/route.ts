import { NextRequest, NextResponse } from 'next/server';
import { createSupabaseRouteClient } from '@/lib/supabase-ssr';
import { getSupabaseAdminClient } from '@/lib/supabase-client';
import { isValidStudentNumber, studentEmail } from '@/lib/student-accounts';

export async function POST(request: NextRequest) {
  const body: unknown = await request.json().catch(() => null);
  const record = body as { studentNumber?: unknown; password?: unknown } | null;
  const studentNumber = typeof record?.studentNumber === 'string' ? record.studentNumber.trim() : '';
  const password = typeof record?.password === 'string' ? record.password : '';
  if (!isValidStudentNumber(studentNumber) || !password) {
    return NextResponse.json({ error: '请输入正确的学号和密码' }, { status: 400 });
  }

  try {
    const { supabase, applyToResponse } = createSupabaseRouteClient(request);
    const { data, error } = await supabase.auth.signInWithPassword({
      email: studentEmail(studentNumber),
      password,
    });
    if (error) {
      const message = error.status === 400 ? '学号或密码不正确' : '登录失败，请稍后重试';
      return NextResponse.json({ error: message }, { status: 401 });
    }

    if (data.user) {
      // 学号密码登录只属于学生入口，档案角色随入口固定为 student。
      try {
        const db = getSupabaseAdminClient();
        const metadataName =
          typeof data.user.user_metadata?.display_name === 'string'
            ? data.user.user_metadata.display_name
            : '';
        await db.from('profiles').upsert({
          id: data.user.id,
          role: 'student',
          display_name: metadataName || studentNumber,
          student_number: studentNumber,
          updated_at: new Date().toISOString(),
        });
      } catch (profileError) {
        console.error('写入学生档案失败:', profileError);
      }
    }

    const response = NextResponse.json({ ok: true, next: '/home' });
    return applyToResponse(response);
  } catch (error) {
    console.error('学号密码登录失败:', error);
    return NextResponse.json({ error: '登录失败，请稍后重试' }, { status: 500 });
  }
}
