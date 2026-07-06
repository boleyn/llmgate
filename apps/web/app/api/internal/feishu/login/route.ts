import { randomUUID } from 'node:crypto';
import { env } from '@llm-gate/service/env';
import { loginWithFeishuCode } from '@llm-gate/service/feishu/oauth';
import { cookies } from 'next/headers';
import { jsonError } from '@/lib/http';
import { sessionCookieName } from '@/lib/session';

const stateCookieName = 'llm_gate_feishu_state';

const redirectToLogin = (request: Request, message: string) => {
  const url = new URL('/login', request.url);
  url.searchParams.set('error', message);
  return Response.redirect(url);
};

const setSessionCookie = async (token: string) => {
  const jar = await cookies();
  jar.set(sessionCookieName, token, {
    httpOnly: true,
    sameSite: 'lax',
    path: '/',
    maxAge: 60 * 60 * 24 * 7
  });
};

export async function GET(request: Request) {
  if (!env.FEISHU_CLIENT_ID || !env.FEISHU_CLIENT_SECRET || !env.FEISHU_REDIRECT_URI) {
    return jsonError('Feishu OAuth is not configured', 501);
  }

  const requestUrl = new URL(request.url);
  const code = requestUrl.searchParams.get('code');
  const error = requestUrl.searchParams.get('error');
  if (error) return redirectToLogin(request, error);

  if (code) {
    const state = requestUrl.searchParams.get('state');
    const jar = await cookies();
    const expectedState = jar.get(stateCookieName)?.value;
    if (expectedState && state !== expectedState) {
      return redirectToLogin(request, 'feishu_state_mismatch');
    }

    try {
      const result = await loginWithFeishuCode(code);
      await setSessionCookie(result.token);
      jar.delete(stateCookieName);
      return Response.redirect(new URL('/dashboard', request.url));
    } catch (loginError) {
      return redirectToLogin(request, loginError instanceof Error ? loginError.message : 'feishu_login_failed');
    }
  }

  const state = randomUUID();
  const jar = await cookies();
  jar.set(stateCookieName, state, {
    httpOnly: true,
    sameSite: 'lax',
    path: '/',
    maxAge: 60 * 5
  });

  const url = new URL('https://open.feishu.cn/open-apis/authen/v1/authorize');
  url.searchParams.set('app_id', env.FEISHU_CLIENT_ID);
  url.searchParams.set('client_id', env.FEISHU_CLIENT_ID);
  url.searchParams.set('redirect_uri', env.FEISHU_REDIRECT_URI);
  url.searchParams.set('response_type', 'code');
  url.searchParams.set('state', state);
  return Response.redirect(url);
}
