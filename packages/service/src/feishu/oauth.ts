import { z } from 'zod';
import { hashPassword } from '../auth/password';
import { createSessionToken } from '../auth/session';
import { getStore } from '../db/store';
import { env } from '../env';

const feishuTokenSchema = z.object({
  code: z.number(),
  msg: z.string().optional(),
  access_token: z.string().optional(),
  data: z
    .object({
      access_token: z.string().optional()
    })
    .optional()
});

const feishuUserInfoSchema = z.object({
  code: z.number(),
  msg: z.string().optional(),
  data: z.object({
    name: z.string().optional(),
    en_name: z.string().optional(),
    avatar_url: z.string().optional(),
    avatar_thumb: z.string().optional(),
    avatar_middle: z.string().optional(),
    avatar_big: z.string().optional(),
    open_id: z.string(),
    union_id: z.string().optional(),
    user_id: z.string().optional(),
    mobile: z.string().optional(),
    tenant_key: z.string().optional()
  })
});

const readJson = async (response: Response): Promise<unknown> => {
  const text = await response.text();
  if (!text) return {};
  return JSON.parse(text) as unknown;
};

const requireFeishuConfig = () => {
  if (!env.FEISHU_CLIENT_ID || !env.FEISHU_CLIENT_SECRET || !env.FEISHU_REDIRECT_URI) {
    throw Object.assign(new Error('Feishu OAuth is not configured'), { status: 501 });
  }
  return {
    clientId: env.FEISHU_CLIENT_ID,
    clientSecret: env.FEISHU_CLIENT_SECRET,
    redirectUri: env.FEISHU_REDIRECT_URI
  };
};

export const exchangeFeishuCode = async (code: string) => {
  const config = requireFeishuConfig();
  const response = await fetch('https://open.feishu.cn/open-apis/authen/v2/oauth/token', {
    method: 'POST',
    headers: {
      accept: 'application/json',
      'content-type': 'application/json'
    },
    body: JSON.stringify({
      grant_type: 'authorization_code',
      client_id: config.clientId,
      client_secret: config.clientSecret,
      code,
      redirect_uri: config.redirectUri
    })
  });

  const payload = feishuTokenSchema.parse(await readJson(response));
  if (!response.ok || payload.code !== 0) {
    throw Object.assign(new Error(payload.msg ?? 'Feishu token exchange failed'), { status: 502 });
  }

  const accessToken = payload.data?.access_token ?? payload.access_token;
  if (!accessToken) {
    throw Object.assign(new Error('Feishu token response did not include access_token'), { status: 502 });
  }
  return accessToken;
};

export const fetchFeishuUserInfo = async (accessToken: string) => {
  const response = await fetch('https://open.feishu.cn/open-apis/authen/v1/user_info', {
    headers: {
      accept: 'application/json',
      authorization: `Bearer ${accessToken}`
    }
  });

  const payload = feishuUserInfoSchema.parse(await readJson(response));
  if (!response.ok || payload.code !== 0) {
    throw Object.assign(new Error(payload.msg ?? 'Feishu user info request failed'), { status: 502 });
  }
  return payload.data;
};

const normalizeAccount = (value: string) => value.trim().replace(/\s+/g, '');

const getDefaultFeishuAccount = (profile: z.infer<typeof feishuUserInfoSchema>['data']) =>
  normalizeAccount(profile.mobile ?? profile.user_id ?? profile.union_id ?? profile.open_id);

export const loginWithFeishuCode = async (code: string) => {
  const accessToken = await exchangeFeishuCode(code);
  const profile = await fetchFeishuUserInfo(accessToken);
  const user = await getStore().upsertFeishuUser({
    account: getDefaultFeishuAccount(profile),
    openId: profile.open_id,
    unionId: profile.union_id,
    userId: profile.user_id,
    tenantKey: profile.tenant_key,
    name: profile.name ?? profile.en_name ?? '飞书用户',
    mobile: profile.mobile,
    avatarUrl: profile.avatar_big ?? profile.avatar_middle ?? profile.avatar_url ?? profile.avatar_thumb,
    passwordHash: await hashPassword(env.FEISHU_DEFAULT_PASSWORD)
  });

  if (user.status !== 'active') {
    throw Object.assign(new Error('User is disabled'), { status: 403 });
  }

  await getStore().createAuditLog({
    actorUserId: user.id,
    action: 'auth.feishu_login',
    targetType: 'user',
    targetId: user.id,
    detail: { openId: profile.open_id, unionId: profile.union_id }
  });

  return {
    user,
    token: createSessionToken({
      userId: user.id,
      account: user.account,
      role: user.role
    })
  };
};
