import { NextRequest, NextResponse } from 'next/server';
import { getAppSession, unauthorized, forbiddenTeacherOnly } from '@/lib/session';
import { getSupabaseAdminClient } from '@/lib/supabase-client';

export async function POST(request: NextRequest) {
  const session = await getAppSession(request);
  if (!session) return unauthorized();
  if (session.profile.role !== 'teacher') return forbiddenTeacherOnly();

  const body = (await request.json().catch(() => ({}))) as {
    chapterId?: string;
    unlocked?: boolean;
  };
  const chapterId = String(body.chapterId ?? '').trim();
  const unlocked = Boolean(body.unlocked);
  if (!chapterId) return NextResponse.json({ error: '缺少知识部分 ID' }, { status: 400 });

  const db = getSupabaseAdminClient();
  const { data: chapter } = await db
    .from('chapters')
    .select('id, chapter_no')
    .eq('id', chapterId)
    .maybeSingle();
  if (!chapter) return NextResponse.json({ error: '知识部分不存在' }, { status: 404 });

  const { error } = await db
    .from('chapters')
    .update({ is_unlocked: unlocked })
    .eq('id', chapterId);
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  return NextResponse.json({ ok: true, chapterId, unlocked });
}
