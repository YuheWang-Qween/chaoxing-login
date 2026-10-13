import { NextRequest, NextResponse } from 'next/server';
import { getAppSession, unauthorized, forbiddenTeacherOnly } from '@/lib/session';
import { getSupabaseAdminClient } from '@/lib/supabase-client';

export const runtime = 'nodejs';

const INITIAL_PASSWORD = 'Cx@2026test';

interface StudentEntryInput {
  name?: unknown;
  studentNumber?: unknown;
}

function parseEntries(raw: unknown): Array<{ name: string; studentNumber: string }> {
  if (!Array.isArray(raw)) return [];
  const entries: Array<{ name: string; studentNumber: string }> = [];
  for (const item of raw as StudentEntryInput[]) {
    const name = typeof item?.name === 'string' ? item.name.trim() : '';
    const studentNumber = typeof item?.studentNumber === 'string' ? item.studentNumber.trim() : '';
    if (name && studentNumber) entries.push({ name, studentNumber });
  }
  return entries;
}

function normalizeUserMessage(error: { message?: string }, fallback: string): string {
  const message = error?.message ?? '';
  if (/already been registered|already registered|User already/i.test(message)) {
    return '该学号对应的登录账号已存在';
  }
  if (/Password/i.test(message)) return '初始密码不符合要求，请重试';
  return fallback;
}

export async function POST(request: NextRequest) {
  const session = await getAppSession(request);
  if (!session) return unauthorized();
  if (session.profile.role !== 'teacher') return forbiddenTeacherOnly();

  let body: { entries?: unknown };
  try {
    body = (await request.json()) as { entries?: unknown };
  } catch {
    return NextResponse.json({ error: '请求格式不正确' }, { status: 400 });
  }

  const entries = parseEntries(body.entries);
  if (entries.length === 0) {
    return NextResponse.json({ error: '请至少提供一条「姓名 学号」记录' }, { status: 400 });
  }
  if (entries.length > 100) {
    return NextResponse.json({ error: '单次最多添加 100 名学生' }, { status: 400 });
  }

  const emailFor = (studentNumber: string) => `${studentNumber}@cx-student.local`;

  try {
    const admin = getSupabaseAdminClient();

    const { data: existingProfiles } = await admin
      .from('profiles')
      .select('student_number')
      .in(
        'student_number',
        entries.map((entry) => entry.studentNumber),
      );
    const existingNumbers = new Set(
      (existingProfiles ?? []).map((row) => String((row as { student_number: string }).student_number)),
    );

    const created: Array<{ name: string; studentNumber: string; password: string }> = [];
    const skipped: Array<{ name: string; studentNumber: string; reason: string }> = [];

    for (const entry of entries) {
      if (existingNumbers.has(entry.studentNumber)) {
        skipped.push({ ...entry, reason: '该学号已在班级名单中' });
        continue;
      }

      const { data: createdUser, error: createError } = await admin.auth.admin.createUser({
        email: emailFor(entry.studentNumber),
        password: INITIAL_PASSWORD,
        email_confirm: true,
        user_metadata: { full_name: entry.name },
      });

      if (createError) {
        skipped.push({ ...entry, reason: normalizeUserMessage(createError, '账号创建失败，请稍后重试') });
        continue;
      }

      const userId = createdUser.user?.id;
      if (!userId) {
        skipped.push({ ...entry, reason: '账号创建失败，请稍后重试' });
        continue;
      }

      const { error: profileError } = await admin.from('profiles').insert({
        id: userId,
        role: 'student',
        display_name: entry.name,
        student_number: entry.studentNumber,
      });
      if (profileError) {
        // 删除已创建的 auth 账号，避免残留半成品导致该学号永远无法重试。
        await admin.auth.admin.deleteUser(userId);
        skipped.push({ ...entry, reason: '学籍档案写入失败，请稍后重试' });
        continue;
      }

      existingNumbers.add(entry.studentNumber);
      created.push({ name: entry.name, studentNumber: entry.studentNumber, password: INITIAL_PASSWORD });
    }

    return NextResponse.json({ created, skipped });
  } catch (error) {
    if (error instanceof Error && /SERVICE_ROLE_KEY is not set/.test(error.message)) {
      return NextResponse.json(
        { error: '创建学生账号需要配置 COZE_SUPABASE_SERVICE_ROLE_KEY，请联系管理员' },
        { status: 501 },
      );
    }
    console.error('添加学生失败:', error);
    return NextResponse.json({ error: '添加学生失败，请稍后重试' }, { status: 500 });
  }
}
