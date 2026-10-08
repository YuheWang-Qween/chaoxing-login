import 'dotenv/config';
import {
  getSupabaseAdminClient,
  getSupabaseCredentials,
  loadEnv,
} from '../src/lib/supabase-client';

/** 创建测试账号并生成可直接用于 curl 的会话 Cookie，用于端到端冒烟。 */
async function createLoginCookie(email: string, password: string, role: 'student' | 'teacher') {
  const db = getSupabaseAdminClient();

  let userId: string | undefined;
  const { data: list } = await db.auth.admin.listUsers({ page: 1, perPage: 500 });
  const found = (list?.users ?? []).find((u) => u.email === email);
  if (found) {
    userId = found.id;
    await db.auth.admin.updateUserById(userId, { password });
  } else {
    const { data: created, error } = await db.auth.admin.createUser({
      email,
      password,
      email_confirm: true,
      user_metadata: { full_name: role === 'teacher' ? '冒烟教师' : '冒烟学生' },
      app_metadata: {
        provider: 'chaoxing',
        chaoxing: {
          openid: `smoke-${role}`,
          uid: email.split('@')[0],
          name: email.split('@')[0],
          displayName: role === 'teacher' ? '冒烟教师' : '冒烟学生',
          fid: '-',
          orgName: '冒烟测试',
          role: [],
          loginNames: [],
        },
      },
    });
    if (error) throw error;
    userId = created?.user?.id;
  }
  if (!userId) throw new Error(`create user failed: ${email}`);

  await db.from('profiles').upsert({
    id: userId,
    role,
    display_name: role === 'teacher' ? '冒烟教师' : '冒烟学生',
    student_number: role === 'student' ? 'SMOKE001' : null,
    org_name: '冒烟测试',
  });

  const { url, anonKey } = getSupabaseCredentials();
  const tokenResponse = await fetch(`${url}/auth/v1/token?grant_type=password`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', apikey: anonKey, Authorization: `Bearer ${anonKey}` },
    body: JSON.stringify({ email, password }),
  });
  const session = (await tokenResponse.json()) as {
    access_token?: string;
    refresh_token?: string;
    error?: string;
  };
  if (!tokenResponse.ok || !session.access_token || !session.refresh_token) {
    throw new Error(`password login failed: ${session.error ?? tokenResponse.status}`);
  }

  const cookiePayload = JSON.stringify({
    access_token: session.access_token,
    refresh_token: session.refresh_token,
    token_type: 'bearer',
    expires_in: 3600,
    expires_at: Math.floor(Date.now() / 1000) + 3600,
    user: { id: userId },
  });

  return { userId, cookie: `coze-supabase-auth=${encodeURIComponent(cookiePayload)}` };
}

async function main() {
  loadEnv();
  const student = await createLoginCookie('smoke-student@test.local', 'Smoke1234!', 'student');
  const teacher = await createLoginCookie('smoke-teacher@test.local', 'Smoke1234!', 'teacher');

  console.log(`STUDENT_ID=${student.userId}`);
  console.log(`TEACHER_ID=${teacher.userId}`);
  console.log(`STUDENT_COOKIE=${student.cookie}`);
  console.log(`TEACHER_COOKIE=${teacher.cookie}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
