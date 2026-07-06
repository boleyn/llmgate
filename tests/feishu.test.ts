import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

describe('feishu login', () => {
  beforeEach(() => {
    vi.resetModules();
    vi.stubEnv('FEISHU_CLIENT_ID', 'cli_test');
    vi.stubEnv('FEISHU_CLIENT_SECRET', 'secret_test');
    vi.stubEnv('FEISHU_REDIRECT_URI', 'http://localhost:3000/api/internal/feishu/login');
    vi.stubEnv('FEISHU_DEFAULT_PASSWORD', 'ConfiguredPass123!');
  });

  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
  });

  it('syncs Feishu profile fields and creates a browser session', async () => {
    const fetchMock = vi.fn(async (url: string) => {
      if (url.endsWith('/oauth/token')) {
        return Response.json({ code: 0, access_token: 'user_access_token' });
      }
      if (url.endsWith('/user_info')) {
        return Response.json({
          code: 0,
          data: {
            open_id: 'ou_test',
            union_id: 'on_test',
            user_id: 'user_test',
            tenant_key: 'tenant_test',
            name: '张三',
            mobile: '+8613800000000',
            avatar_big: 'https://example.com/avatar.png'
          }
        });
      }
      throw new Error(`Unexpected URL: ${url}`);
    });
    vi.stubGlobal('fetch', fetchMock);

    const [{ loginWithFeishuCode }, { verifySessionToken }, { verifyPassword }, { getStore }] = await Promise.all([
      import('@llm-gate/service/feishu/oauth'),
      import('@llm-gate/service/auth/session'),
      import('@llm-gate/service/auth/password'),
      import('@llm-gate/service/db/store')
    ]);

    const result = await loginWithFeishuCode('auth_code');
    const saved = await getStore().getUserByFeishuOpenId('ou_test');
    const session = verifySessionToken(result.token);

    expect(saved?.name).toBe('张三');
    expect(saved?.account).toBe('+8613800000000');
    expect(saved?.mobile).toBe('+8613800000000');
    expect(saved?.avatarUrl).toBe('https://example.com/avatar.png');
    expect(saved?.feishuUnionId).toBe('on_test');
    expect(saved?.feishuUserId).toBe('user_test');
    await expect(verifyPassword('ConfiguredPass123!', saved?.passwordHash ?? '')).resolves.toBe(true);
    expect(session?.userId).toBe(result.user.id);
    expect(session?.role).toBe('user');
  });
});
