import { NextRequest, NextResponse } from 'next/server';
import { getAppSession, unauthorized, forbiddenTeacherOnly } from '@/lib/session';
import { getSupabaseAdminClient } from '@/lib/supabase-client';
import {
  initialStudentPassword,
  parseStudentRoster,
  studentEmail,
} from '@/lib/student-accounts';

interface RosterFailure {
  name: string;
  studentNumber: string;
  reason: string;
}

export async function POST(request: NextRequest) {
  const session = await getAppSession(request);
  if (!session) return unauthorized();
  if (session.profile.role !== 'teacher') return forbiddenTeacherOnly();

  const body: unknown = await request.json().catch(() => null);
  const roster =
    typeof (body as { roster?: unknown } | null)?.roster === 'string'
      ? ((body as { roster: string }).roster)
      : '';
  const { entries, invalid } = parseStudentRoster(roster);
  if (entries.length === 0) {
    return NextResponse.json(
      {
        error: '没有可用的学生记录，请按「姓名 学号」每行一条填写',
        invalid,
      },
      { status: 400 },
    );
  }

  let db;
  try {
    db = getSupabaseAdminClient();
  } catch {
    return NextResponse.json(
      { error: '服务缺少 COZE_SUPABASE_SERVICE_ROLE_KEY，无法创建学生账号' },
      { status: 500 },
    );
  }

  const { data: users, error: listError } = await db.auth.admin.listUsers({
    page: 1,
    perPage: 1000,
  });
  if (listError) {
    return NextResponse.json(
      { error: `读取现有账号失败：${listError.message}` },
      { status: 500 },
    );
  }
  const userIdByEmail = new Map<string, string>();
  for (const user of users.users) {
    if (user.email) userIdByEmail.set(user.email.toLowerCase(), user.id);
  }

  const password = initialStudentPassword();
  const created: Array<{ name: string; studentNumber: string }> = [];
  const skipped: Array<{ name: string; studentNumber: string; reason: string }> = [];
  const failed: RosterFailure[] = [];

  for (const entry of entries) {
    const email = studentEmail(entry.studentNumber);
    try {
      const existingId = userIdByEmail.get(email);
      if (existingId) {
        skipped.push({ ...entry, reason: '该学号账号已存在' });
        continue;
      }
      const { data, error } = await db.auth.admin.createUser({
        email,
        password,
        email_confirm: true,
        user_metadata: { display_name: entry.name },
      });
      if (error) throw error;
      const userId = data.user?.id;
      if (!userId) throw new Error('创建账号未返回用户 ID');
      userIdByEmail.set(email, userId);

      const { error: profileError } = await db.from('profiles').upsert({
        id: userId,
        role: 'student',
        display_name: entry.name,
        student_number: entry.studentNumber,
        updated_at: new Date().toISOString(),
      });
      if (profileError) {
        // 档案写不进去的 auth 账号是孤儿，回滚避免重跑时被去重挡住。
        await db.auth.admin.deleteUser(userId);
        userIdByEmail.delete(email);
        throw profileError;
      }
      created.push(entry);
    } catch (error) {
      failed.push({
        name: entry.name,
        studentNumber: entry.studentNumber,
        reason: error instanceof Error ? error.message : '创建失败',
      });
    }
  }

  return NextResponse.json({ created, skipped, failed, invalid, password });
}
