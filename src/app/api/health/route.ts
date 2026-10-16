import { NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';

export async function GET() {
  return NextResponse.json({
    ok: true,
    hasSupabaseUrl: Boolean(process.env.COZE_SUPABASE_URL),
    hasSupabaseAnonKey: Boolean(process.env.COZE_SUPABASE_ANON_KEY),
    projectEnv: process.env.COZE_PROJECT_ENV ?? null,
    nodeEnv: process.env.NODE_ENV ?? null,
    time: new Date().toISOString(),
  });
}
