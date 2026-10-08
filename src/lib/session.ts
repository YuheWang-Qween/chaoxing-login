import type { NextRequest } from 'next/server';
import { cookies as nextCookies } from 'next/headers';
import { getSessionUser } from '@/lib/supabase-auth';
import { getSupabaseAdminClient } from '@/lib/supabase-client';
import type { Role } from '@/lib/types';

export interface Profile {
  id: string;
  role: Role;
  displayName: string | null;
  studentNumber: string | null;
  orgName: string | null;
  chaoxingName: string | null;
  avatarUrl: string | null;
}

export interface AppSession {
  userId: string;
  email: string;
  profile: Profile;
}

async function loadSession(cookieReader: { getAll(): Array<{ name: string; value: string }> }): Promise<AppSession | null> {
  const session = await getSessionUser(cookieReader);
  if (!session) return null;
  const userId = session.user.id;
  const displayName = session.user.profile.displayName || session.user.chaoxing.displayName || null;
  const avatarUrl = session.user.profile.avatar || null;

  const db = getSupabaseAdminClient();
  const { data } = await db
    .from('profiles')
    .select('id, role, display_name, student_number, org_name, chaoxing_name')
    .eq('id', userId)
    .maybeSingle();

  if (data) {
    return {
      userId,
      email: session.user.email ?? '',
      profile: {
        id: userId,
        role: data.role === 'teacher' ? 'teacher' : 'student',
        displayName: data.display_name ?? displayName,
        studentNumber: data.student_number ?? null,
        orgName: data.org_name ?? null,
        chaoxingName: data.chaoxing_name ?? null,
        avatarUrl,
      },
    };
  }

  // 回调落库失败时的兜底：按学生处理并补写档案。
  await db.from('profiles').insert({ id: userId, role: 'student', display_name: displayName });

  return {
    userId,
    email: session.user.email ?? '',
    profile: {
      id: userId,
      role: 'student',
      displayName,
      studentNumber: null,
      orgName: null,
      chaoxingName: null,
      avatarUrl,
    },
  };
}

export async function getAppSession(request: NextRequest): Promise<AppSession | null> {
  return loadSession(request.cookies);
}

export async function getServerSession(): Promise<AppSession | null> {
  return loadSession(await nextCookies());
}

export function unauthorized(): Response {
  return Response.json({ error: '未登录或会话已过期' }, { status: 401 });
}

export function forbiddenTeacherOnly(): Response {
  return Response.json({ error: '该操作仅限教师' }, { status: 403 });
}
