import 'dotenv/config';
import { getSupabaseAdminClient, loadEnv } from '../src/lib/supabase-client';

const PASSWORD = 'Cx@2026test';

const STUDENTS = [
  { name: '李思远', number: '20253101' },
  { name: '王梓萌', number: '20253102' },
  { name: '陈一诺', number: '20253103' },
  { name: '刘浩然', number: '20253104' },
  { name: '张雨桐', number: '20253105' },
  { name: '赵天佑', number: '20253106' },
  { name: '孙悦宁', number: '20253107' },
  { name: '周子墨', number: '20253108' },
];

async function findUserIdByEmail(admin: ReturnType<typeof getSupabaseAdminClient>, email: string): Promise<string | undefined> {
  const { data } = await admin.auth.admin.listUsers({ page: 1, perPage: 500 });
  return data?.users.find((u) => u.email === email)?.id;
}

async function main() {
  loadEnv();
  const admin = getSupabaseAdminClient();
  const password = process.env.TEST_STUDENT_PASSWORD || PASSWORD;

  for (const student of STUDENTS) {
    const email = `${student.number}@cx-test.local`;
    let userId: string | undefined;
    const { data, error } = await admin.auth.admin.createUser({
      email,
      password,
      email_confirm: true,
      user_metadata: { display_name: student.name },
    });
    if (error) {
      if (!/already|registered|exist/i.test(error.message)) throw error;
      userId = await findUserIdByEmail(admin, email);
      if (!userId) throw new Error(`账号 ${email} 已存在但未找到用户 ID`);
      console.log(`跳过已存在账号：${email}`);
    } else {
      userId = data.user?.id;
    }
    if (!userId) throw new Error(`未能获取 ${email} 的用户 ID`);

    const { error: upsertError } = await admin.from('profiles').upsert({
      id: userId,
      role: 'student',
      display_name: student.name,
      student_number: student.number,
    });
    if (upsertError) throw upsertError;
    console.log(`就绪：${student.name}（${student.number}）→ ${email}`);
  }

  console.log(`\n共 ${STUDENTS.length} 个测试学生账号，统一密码：${password}`);
}

main();
