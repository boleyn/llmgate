import type { ApiKeyRecord, ApiKeyStatus } from '@llm-gate/global';
import { decryptApiKey, encryptApiKey, generateApiKey, normalizeUsageLimit } from '../auth/api-key';
import { hashPassword, verifyPassword } from '../auth/password';
import { createSessionToken, type SessionPayload } from '../auth/session';
import { getStore } from '../db/store';
import { getGatewayModels } from '../gateway/models';
import { getDefaultQuota, sumDailyUsage, todayKey } from '../quota/daily';

export const loginWithPassword = async (account: string, password: string) => {
  const store = getStore();
  let user = await store.getUserByAccount(account);
  if (!user && account === 'admin') {
    user = await store.createUser({
      account: 'admin',
      name: 'Admin',
      role: 'admin',
      passwordHash: await hashPassword('admin123')
    });
  }
  if (!user || user.status !== 'active') return null;
  if (!(await verifyPassword(password, user.passwordHash))) return null;

  return {
    user,
    token: createSessionToken({
      userId: user.id,
      account: user.account,
      role: user.role
    })
  };
};

export const getDashboardSummary = async (session: SessionPayload) => {
  const store = getStore();
  const date = todayKey();
  const [user, quota, usageRows, apiKeys, modelList] = await Promise.all([
    store.getUserById(session.userId),
    store.getQuotaByUserId(session.userId),
    store.getUsageDaily({ userId: session.userId, date }),
    store.listApiKeysByUser(session.userId),
    getGatewayModels()
  ]);

  const effectiveQuota = quota ?? getDefaultQuota(session.userId);
  const usage = sumDailyUsage(usageRows);

  return {
    user: {
      id: session.userId,
      account: user?.account ?? session.account,
      name: user?.name ?? session.account,
      role: session.role,
      mobile: user?.mobile,
      avatarUrl: user?.avatarUrl,
      feishuOpenId: user?.feishuOpenId,
      feishuUserId: user?.feishuUserId
    },
    quota: effectiveQuota,
    usage,
    remaining: {
      tokens: Math.max(effectiveQuota.dailyTokenLimit - usage.totalTokens, 0),
      requests: Math.max(effectiveQuota.dailyRequestLimit - usage.requestCount, 0)
    },
    modelUsage: usageRows,
    models: modelList.data,
    apiKeys: apiKeys.map((key) => ({
      id: key.id,
      name: key.name,
      prefix: key.prefix,
      status: key.status,
      usageLimit: key.usageLimit,
      remark: key.remark,
      usedCount: key.usedCount ?? 0,
      totalTokens: key.totalTokens ?? 0,
      promptTokens: key.promptTokens ?? 0,
      completionTokens: key.completionTokens ?? 0,
      lastUsedAt: key.lastUsedAt,
      createdAt: key.createdAt
    }))
  };
};

const serializeApiKey = (key: ApiKeyRecord) => ({
  id: key.id,
  name: key.name,
  prefix: key.prefix,
  status: key.status,
  usageLimit: key.usageLimit,
  remark: key.remark,
  usedCount: key.usedCount ?? 0,
  totalTokens: key.totalTokens ?? 0,
  promptTokens: key.promptTokens ?? 0,
  completionTokens: key.completionTokens ?? 0,
  lastUsedAt: key.lastUsedAt,
  createdAt: key.createdAt
});

const assertApiKeyId = (apiKeyId: string) => {
  if (!apiKeyId || apiKeyId === 'undefined' || apiKeyId === 'null') {
    throw Object.assign(new Error('Invalid API Key id'), { status: 400 });
  }
};

export const listUserApiKeys = async (session: SessionPayload) => {
  const apiKeys = await getStore().listApiKeysByUser(session.userId);
  return apiKeys.map(serializeApiKey);
};

export const createUserApiKey = async (
  session: SessionPayload,
  input: { name: string; usageLimit?: number | null; remark?: string }
) => {
  const generated = generateApiKey();
  const usageLimit = normalizeUsageLimit(input.usageLimit);
  const record = await getStore().createApiKey({
    userId: session.userId,
    name: input.name,
    prefix: generated.prefix,
    hash: generated.hash,
    encryptedKey: encryptApiKey(generated.key),
    usageLimit,
    remark: input.remark?.trim() || undefined
  });

  await getStore().createAuditLog({
    actorUserId: session.userId,
    action: 'api_key.create',
    targetType: 'api_key',
    targetId: record.id,
    detail: { name: input.name, usageLimit, hasRemark: Boolean(input.remark?.trim()) }
  });

  return {
    ...serializeApiKey(record),
    key: generated.key
  };
};

export const getUserApiKeySecret = async (session: SessionPayload, apiKeyId: string) => {
  assertApiKeyId(apiKeyId);
  const record = await getStore().getApiKeyById(apiKeyId);
  if (!record || record.userId !== session.userId) {
    throw Object.assign(new Error('API Key not found'), { status: 404 });
  }
  if (!record.encryptedKey) {
    throw Object.assign(new Error('This API Key was created before secret storage was enabled'), { status: 409 });
  }

  await getStore().createAuditLog({
    actorUserId: session.userId,
    action: 'api_key.view_secret',
    targetType: 'api_key',
    targetId: record.id,
    detail: { prefix: record.prefix }
  });

  return { id: record.id, prefix: record.prefix, key: decryptApiKey(record.encryptedKey) };
};

export const updateUserApiKey = async (
  session: SessionPayload,
  apiKeyId: string,
  input: { name?: string; usageLimit?: number | null; remark?: string; status?: ApiKeyStatus }
) => {
  assertApiKeyId(apiKeyId);
  const record = await getStore().updateApiKey(apiKeyId, session.userId, {
    ...input,
    usageLimit: input.usageLimit === undefined ? undefined : normalizeUsageLimit(input.usageLimit) ?? null
  });
  if (!record) throw Object.assign(new Error('API Key not found'), { status: 404 });

  await getStore().createAuditLog({
    actorUserId: session.userId,
    action: 'api_key.update',
    targetType: 'api_key',
    targetId: record.id,
    detail: { fields: Object.keys(input) }
  });

  return serializeApiKey(record);
};

export const deleteUserApiKey = async (session: SessionPayload, apiKeyId: string) => {
  assertApiKeyId(apiKeyId);
  const record = await getStore().getApiKeyById(apiKeyId);
  if (!record || record.userId !== session.userId) {
    return { id: apiKeyId, deleted: false };
  }

  const deleted = await getStore().deleteApiKey(apiKeyId, session.userId);
  if (!deleted) return { id: apiKeyId, deleted: false };

  await getStore().createAuditLog({
    actorUserId: session.userId,
    action: 'api_key.delete',
    targetType: 'api_key',
    targetId: apiKeyId
  });

  return { id: apiKeyId, deleted: true };
};

export const listAdminUsers = async (session: SessionPayload) => {
  if (session.role !== 'admin') {
    throw Object.assign(new Error('Admin permission required'), { status: 403 });
  }

  const users = await getStore().listUsers();
  return Promise.all(
    users.map(async (user) => {
      const quota = (await getStore().getQuotaByUserId(user.id)) ?? getDefaultQuota(user.id);
      const usage = sumDailyUsage(await getStore().getUsageDaily({ userId: user.id, date: todayKey() }));
      return {
        id: user.id,
        account: user.account,
        name: user.name,
        role: user.role,
        status: user.status,
        quota,
        usage
      };
    })
  );
};
