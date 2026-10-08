import { NextRequest, NextResponse } from 'next/server';
import { getRealOrigin } from '@/lib/auth-utils';
import { clearLoginContextCookie, readLoginContext } from '@/lib/chaoxing-login-context';
import { resolveChaoxingIdentity, type ChaoxingIdentity } from '@/lib/chaoxing-client';
import {
  chaoxingErrorReason,
  loginErrorRedirect,
  type LoginErrorReason,
} from '@/lib/login-error';
import { createSupabaseLoginToken } from '@/lib/supabase-chaoxing-user';
import { createSupabaseRouteClient } from '@/lib/supabase-ssr';
import { getSupabaseAdminClient } from '@/lib/supabase-client';

interface ProfileRow {
  id: string;
  role: string;
}

async function upsertProfile(userId: string, identity: ChaoxingIdentity, loginRole: 'student' | 'teacher' | undefined): Promise<void> {
  const db = getSupabaseAdminClient();
  const { data: existing } = await db
    .from('profiles')
    .select('id, role')
    .eq('id', userId)
    .maybeSingle();

  const base = {
    display_name: identity.displayName || identity.name || '超星用户',
    student_number: identity.name || null,
    org_name: identity.orgName || null,
    chaoxing_name: identity.displayName || null,
    updated_at: new Date().toISOString(),
  };

  if (!existing) {
    const { error } = await db.from('profiles').insert({
      id: userId,
      role: loginRole === 'teacher' ? 'teacher' : 'student',
      ...base,
    });
    if (error) throw error;
    return;
  }

  // 教师口令登录会把账号升级为教师；学生入口登录不降级已有教师。
  const role = loginRole === 'teacher' || (existing as ProfileRow).role === 'teacher' ? 'teacher' : 'student';
  const { error } = await db.from('profiles').update({ ...base, role }).eq('id', userId);
  if (error) throw error;
}

function loginError(request: NextRequest, reason: LoginErrorReason): NextResponse {
  const response = loginErrorRedirect(request, reason);
  clearLoginContextCookie(response, request);
  return response;
}

async function finishChaoxingLogin(request: NextRequest): Promise<NextResponse> {
  const search = request.nextUrl.searchParams;
  const code = search.get('code');
  // 超星把 state 用作机构 FID，即发起授权时送出的那个。下拉框模式下它就是用户
  // 选中的机构，身份必须在它下面校验通过；按钮模式下它只是轮询的起点。
  const callbackFid = search.get('state')?.trim() ?? '';
  const providerError = search.get('error_description') || search.get('error');
  if (providerError) {
    console.error('超星返回授权错误:', providerError);
    return loginError(request, 'oauth_failed');
  }

  if (!code) {
    return loginError(request, 'oauth_failed');
  }

  // 从应用主动发起登录时会有签名上下文；微服务平台直达回调时没有该 Cookie。
  const context = readLoginContext(request);

  // 分两段捕获：超星侧的失败对用户是「机构或授权的问题」，
  // Supabase 侧的失败只能是「稍后重试」，混在一起就没法区分了。
  let identity;
  try {
    identity = await resolveChaoxingIdentity(code, callbackFid);
  } catch (error) {
    console.error('解析超星身份失败:', error);
    return loginError(request, chaoxingErrorReason(error));
  }

  try {
    const tokenHash = await createSupabaseLoginToken(identity);
    const { supabase, applyToResponse } = createSupabaseRouteClient(request);
    const { error } = await supabase.auth.verifyOtp({
      token_hash: tokenHash,
      type: 'magiclink',
    });
    if (error) throw error;

    const { data: userData } = await supabase.auth.getUser();
    if (userData?.user) {
      try {
        await upsertProfile(userData.user.id, identity, context?.role);
      } catch (profileError) {
        // 角色落库失败不阻断登录，下次登录会再次尝试补齐。
        console.error('写入用户档案失败:', profileError);
      }
    }

    const response = NextResponse.redirect(
      new URL(context?.nextPath ?? '/home', getRealOrigin(request)),
    );
    // 不在此响应清除上下文 Cookie，避免与 Supabase Session 一起产生多个
    // Set-Cookie；它会在十分钟后自动过期，并且不会再参与已登录请求。
    return applyToResponse(response);
  } catch (error) {
    console.error('建立 Supabase 超星登录会话失败:', error);
    return loginError(request, 'session_failed');
  }
}

export async function GET(request: NextRequest) {
  try {
    return await finishChaoxingLogin(request);
  } catch (error) {
    console.error('处理 Supabase 超星登录回调失败:', error);
    return loginErrorRedirect(request, 'session_failed');
  }
}
