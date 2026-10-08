import 'dotenv/config';
import { writeFileSync } from 'node:fs';
import { getSupabaseAdminClient, loadEnv } from '../src/lib/supabase-client';

const TABLES = ['textbooks', 'chapters', 'knowledge_points', 'project_tasks', 'exercises'] as const;

function sqlValue(v: unknown): string {
  if (v === null || v === undefined) return 'NULL';
  if (typeof v === 'boolean') return v ? 'TRUE' : 'FALSE';
  if (typeof v === 'number') return String(v);
  const s = String(v).replace(/'/g, "''");
  if (typeof v === 'object') return `'${JSON.stringify(v).replace(/'/g, "''")}'::jsonb`;
  return `'${s}'`;
}

async function main() {
  loadEnv();
  const db = getSupabaseAdminClient();
  const parts: string[] = [];
  for (const table of TABLES) {
    const { data, error } = await db.from(table).select('*');
    if (error) throw new Error(`${table}: ${error.message}`);
    const rows = data as Record<string, unknown>[];
    if (rows.length === 0) continue;
    const cols = Object.keys(rows[0]);
    const values = rows
      .map((r) => `(${cols.map((c) => sqlValue(r[c])).join(', ')})`)
      .join(',\n  ');
    parts.push(
      `INSERT INTO ${table} (${cols.join(', ')}) VALUES\n  ${values}\nON CONFLICT (id) DO NOTHING;`
    );
    console.log(`${table}: ${rows.length} rows -> SQL`);
  }
  writeFileSync('/tmp/seed-product.sql', parts.join('\n\n'));
  console.log('written /tmp/seed-product.sql');
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
