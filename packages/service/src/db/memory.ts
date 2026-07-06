import type {
  ApiKeyRecord,
  ModelRecord,
  QuotaRecord,
  UsageDailyRecord,
  UsageEventInput,
  UserRecord
} from '@llm-gate/global';
import type { CreateApiKeyInput, Store } from './types';

const now = () => new Date();
const id = (prefix: string) => `${prefix}_${Math.random().toString(36).slice(2, 10)}`;
const uniqueAccount = (account: string, openId: string) => {
  if (!users.some((user) => user.account === account)) return account;
  return `${account}-${openId.slice(-6)}`;
};

const users: UserRecord[] = [
  {
    id: 'user_admin',
    account: 'admin',
    name: 'Admin',
    role: 'admin',
    status: 'active',
    passwordHash: 'dev:admin123',
    createdAt: now(),
    updatedAt: now()
  }
];

const apiKeys: ApiKeyRecord[] = [];

const quotas: QuotaRecord[] = [
  {
    id: 'quota_admin',
    userId: 'user_admin',
    dailyTokenLimit: 100000,
    dailyRequestLimit: 1000,
    modelAllowlist: []
  }
];

const models: ModelRecord[] = [];
const usageDaily: UsageDailyRecord[] = [];
const usageEvents: UsageEventInput[] = [];

export const memoryStore: Store = {
  async getUserByAccount(account) {
    return users.find((user) => user.account === account) ?? null;
  },
  async getUserById(userId) {
    return users.find((user) => user.id === userId) ?? null;
  },
  async getUserByFeishuOpenId(openId) {
    return users.find((user) => user.feishuOpenId === openId) ?? null;
  },
  async listUsers() {
    return [...users];
  },
  async createUser(input) {
    const record: UserRecord = {
      id: id('user'),
      status: 'active',
      createdAt: now(),
      updatedAt: now(),
      ...input
    };
    users.push(record);
    quotas.push({
      id: id('quota'),
      userId: record.id,
      dailyTokenLimit: 100000,
      dailyRequestLimit: 1000,
      modelAllowlist: []
    });
    return record;
  },
  async upsertFeishuUser(input) {
    const existing = users.find((user) => user.feishuOpenId === input.openId);
    if (existing) {
      existing.name = input.name;
      existing.feishuUnionId = input.unionId;
      existing.feishuUserId = input.userId;
      existing.tenantKey = input.tenantKey;
      existing.mobile = input.mobile;
      existing.avatarUrl = input.avatarUrl;
      existing.updatedAt = now();
      return existing;
    }

    const record: UserRecord = {
      id: id('user'),
      account: uniqueAccount(input.account, input.openId),
      name: input.name,
      role: 'user',
      status: 'active',
      passwordHash: input.passwordHash,
      feishuOpenId: input.openId,
      feishuUnionId: input.unionId,
      feishuUserId: input.userId,
      tenantKey: input.tenantKey,
      mobile: input.mobile,
      avatarUrl: input.avatarUrl,
      createdAt: now(),
      updatedAt: now()
    };
    users.push(record);
    quotas.push({
      id: id('quota'),
      userId: record.id,
      dailyTokenLimit: 100000,
      dailyRequestLimit: 1000,
      modelAllowlist: []
    });
    return record;
  },
  async getApiKeyByHash(hash) {
    return apiKeys.find((key) => key.hash === hash) ?? null;
  },
  async getApiKeyById(apiKeyId) {
    return apiKeys.find((key) => key.id === apiKeyId) ?? null;
  },
  async listApiKeysByUser(userId) {
    return apiKeys.filter((key) => key.userId === userId);
  },
  async createApiKey(input: CreateApiKeyInput) {
    const record: ApiKeyRecord = {
      id: id('key'),
      status: 'active',
      usedCount: 0,
      totalTokens: 0,
      promptTokens: 0,
      completionTokens: 0,
      createdAt: now(),
      updatedAt: now(),
      ...input
    };
    apiKeys.push(record);
    return record;
  },
  async updateApiKey(apiKeyId, userId, input) {
    const record = apiKeys.find((key) => key.id === apiKeyId && key.userId === userId);
    if (!record) return null;
    if (input.name !== undefined) record.name = input.name;
    if (input.usageLimit !== undefined) {
      if (input.usageLimit === null) {
        delete record.usageLimit;
      } else {
        record.usageLimit = input.usageLimit;
      }
    }
    if (input.remark !== undefined) record.remark = input.remark;
    if (input.status !== undefined) record.status = input.status;
    record.updatedAt = now();
    return record;
  },
  async deleteApiKey(apiKeyId, userId) {
    const index = apiKeys.findIndex((key) => key.id === apiKeyId && key.userId === userId);
    if (index < 0) return false;
    apiKeys.splice(index, 1);
    return true;
  },
  async touchApiKey(apiKeyId) {
    const record = apiKeys.find((key) => key.id === apiKeyId);
    if (record) {
      record.lastUsedAt = now();
      record.updatedAt = now();
    }
  },
  async incrementApiKeyUsage(apiKeyId, input) {
    const record = apiKeys.find((key) => key.id === apiKeyId);
    if (record) {
      record.usedCount += input.usedCount;
      record.totalTokens += input.totalTokens;
      record.promptTokens += input.promptTokens;
      record.completionTokens += input.completionTokens;
      record.lastUsedAt = input.lastUsedAt;
      record.updatedAt = now();
    }
  },
  async getQuotaByUserId(userId) {
    return quotas.find((quota) => quota.userId === userId) ?? null;
  },
  async upsertQuota(quota) {
    const existing = quotas.find((item) => item.userId === quota.userId);
    if (existing) {
      Object.assign(existing, quota);
      return existing;
    }
    const record = { id: id('quota'), ...quota };
    quotas.push(record);
    return record;
  },
  async listModels() {
    return [...models].sort((a, b) => a.sort - b.sort || a.modelId.localeCompare(b.modelId));
  },
  async upsertModels(modelIds) {
    for (const modelId of modelIds) {
      if (!models.some((model) => model.modelId === modelId)) {
        models.push({
          id: id('model'),
          modelId,
          displayName: modelId,
          enabled: true,
          sort: models.length,
          lastSyncedAt: now()
        });
      }
    }
    return this.listModels();
  },
  async setModelEnabled(modelId, enabled) {
    let record = models.find((model) => model.modelId === modelId);
    if (!record) {
      record = {
        id: id('model'),
        modelId,
        displayName: modelId,
        enabled,
        sort: models.length,
        lastSyncedAt: now()
      };
      models.push(record);
      return record;
    }
    record.enabled = enabled;
    record.lastSyncedAt = now();
    return record;
  },
  async getUsageDaily({ userId, date, model }) {
    return usageDaily.filter(
      (usage) => usage.userId === userId && usage.date === date && (!model || usage.model === model)
    );
  },
  async incrementUsageDaily(input) {
    const key = `${input.date}:${input.userId}:${input.model}`;
    let record = usageDaily.find((usage) => `${usage.date}:${usage.userId}:${usage.model}` === key);
    if (!record) {
      record = {
        id: id('usage'),
        date: input.date,
        userId: input.userId,
        model: input.model,
        totalTokens: 0,
        promptTokens: 0,
        completionTokens: 0,
        requestCount: 0
      };
      usageDaily.push(record);
    }
    record.totalTokens += input.totalTokens;
    record.promptTokens += input.promptTokens;
    record.completionTokens += input.completionTokens;
    record.requestCount += 1;
  },
  async createUsageEvent(input) {
    usageEvents.push(input);
  },
  async createAuditLog() {
    // In-memory audit is intentionally omitted; Mongo keeps append-only audit records.
  }
};
