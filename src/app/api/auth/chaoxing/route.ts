import { NextRequest, NextResponse } from 'next/server';
import { normalizeSafeRedirectPath } from '@/lib/auth-utils';
import { getChaoxingAuthorizationConfig } from '@/lib/chaoxing-client';
import { setLoginContextCookie } from '@/lib/chaoxing-login-context';
import { chaoxingErrorReason, loginErrorRedirect } from '@/lib/login-error';

const TEACHER_PASSCODE = process.env.TEACHER_PASSCODE?.trim() || '123';

function startChaoxingLogin(
  request: NextRequest,
  nextPath: string,
  role: 'student' | 'teacher',
): NextResponse {
  // 显式配置的 CHAOXING_REDIRECT_URI 优先；未配置（如线上部署容器）时用请求自身的
  // origin 生成回调地址，让预览/线上域名各自与超星后台登记保持一致。
  const chaoxing = getChaoxingAuthorizationConfig(
    request.nextUrl.searchParams.get('fid'),
    `${request.nextUrl.origin}/api/auth/callback/chaoxing`,
  );
  const authorizationUrl = new URL('https://auth.chaoxing.com/connect/oauth2/authorize');
  authorizationUrl.searchParams.set('appid', chaoxing.appid);
  authorizationUrl.searchParams.set('redirect_uri', chaoxing.redirectUri);
  authorizationUrl.searchParams.set('response_type', 'code');
  authorizationUrl.searchParams.set('scope', 'snsapi_base');
  // 超星协议将 state 定义为用户所属机构 FID，而不是通用 OAuth 随机 state。
  // 这里送出的 FID 会由超星原样带回回调，充当轮询 CHAOXING_FIDS 的起点。
  authorizationUrl.searchParams.set('state', chaoxing.stateFid);

  const response = NextResponse.redirect(authorizationUrl);
  setLoginContextCookie(response, request, nextPath, role);
  response.headers.set('Cache-Control', 'private, no-store');
  return response;
}

export async function GET(request: NextRequest) {
  try {
    const nextPath = normalizeSafeRedirectPath(request.nextUrl.searchParams.get('next')) || '/home';
    const roleParam = request.nextUrl.searchParams.get('role');
    const role = roleParam === 'teacher' ? 'teacher' : 'student';

    if (role === 'teacher') {
      const passcode = request.nextUrl.searchParams.get('pass')?.trim() ?? '';
      if (passcode !== TEACHER_PASSCODE) {
        const url = new URL('/', request.nextUrl.origin);
        url.searchParams.set('error', 'teacher_passcode');
        return NextResponse.redirect(url);
      }
    }

    return startChaoxingLogin(request, nextPath, role);
  } catch (error) {
    console.error('发起 Supabase 超星登录失败:', error);
    return loginErrorRedirect(request, chaoxingErrorReason(error));
  }
}
