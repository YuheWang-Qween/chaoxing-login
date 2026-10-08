import { NextRequest, NextResponse } from 'next/server';
import { getAppSession } from '@/lib/session';

export async function GET(request: NextRequest) {
  const session = await getAppSession(request);
  if (!session) {
    return NextResponse.json({ error: '未登录或会话已过期' }, { status: 401 });
  }

  return NextResponse.json({ user: { id: session.userId, email: session.email }, profile: session.profile });
}
