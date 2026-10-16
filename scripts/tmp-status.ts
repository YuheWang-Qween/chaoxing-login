import { getSupabaseAdminClient } from '../src/lib/supabase-client';
async function main() {
  const db = getSupabaseAdminClient();
  const p = await db.from('student_projects').select('id, status').eq('id', '7506977e-1235-4051-a6dc-0e1eb83ba465').maybeSingle();
  console.log('DB status:', p.data?.status);
}
main();
