import type {
  ApiKeyStatus,
  ApiKeyRecord,
  ModelRecord,
  QuotaRecord,
  UsageDailyRecord,
  UsageEventInput,
  UserRecord,
  UserRole
} from '@llm-gate/global';

export interface CreateApiKeyInput {
  userId: string;
  name: string;
  prefix: string;
  hash: string;
  encryptedKey: string;
  usageLimit?: number;
  remark?: string;
}

export interface UpdateApiKeyInput {
  name?: string;
  usageLimit?: number | null;
  remark?: string;
  status?: ApiKeyStatus;
}

export interface ApiKeyUsageIncrement {
  usedCount: number;
  totalTokens: number;
  promptTokens: number;
  completionTokens: number;
  lastUsedAt: Date;
}

export interface Store {
  getUserByAccount(account: string): Promise<UserRecord | null>;
  getUserById(userId: string): Promise<UserRecord | null>;
  getUserByFeishuOpenId(openId: string): Promise<UserRecord | null>;
  listUsers(): Promise<UserRecord[]>;
  createUser(input: {
    account: string;
    name: string;
    role: UserRole;
    passwordHash: string;
  }): Promise<UserRecord>;
  upsertFeishuUser(input: {
    account: string;
    openId: string;
    unionId?: string;
    userId?: string;
    tenantKey?: string;
    name: string;
    mobile?: string;
    avatarUrl?: string;
    passwordHash: string;
  }): Promise<UserRecord>;
  getApiKeyByHash(hash: string): Promise<ApiKeyRecord | null>;
  getApiKeyById(apiKeyId: string): Promise<ApiKeyRecord | null>;
  listApiKeysByUser(userId: string): Promise<ApiKeyRecord[]>;
  createApiKey(input: CreateApiKeyInput): Promise<ApiKeyRecord>;
  updateApiKey(apiKeyId: string, userId: string, input: UpdateApiKeyInput): Promise<ApiKeyRecord | null>;
  deleteApiKey(apiKeyId: string, userId: string): Promise<boolean>;
  touchApiKey(apiKeyId: string): Promise<void>;
  incrementApiKeyUsage(apiKeyId: string, input: ApiKeyUsageIncrement): Promise<void>;
  getQuotaByUserId(userId: string): Promise<QuotaRecord | null>;
  upsertQuota(quota: Omit<QuotaRecord, 'id'>): Promise<QuotaRecord>;
  listModels(): Promise<ModelRecord[]>;
  upsertModels(modelIds: string[]): Promise<ModelRecord[]>;
  setModelEnabled(modelId: string, enabled: boolean): Promise<ModelRecord>;
  getUsageDaily(params: { userId: string; date: string; model?: string }): Promise<UsageDailyRecord[]>;
  incrementUsageDaily(input: UsageEventInput & { date: string }): Promise<void>;
  createUsageEvent(input: UsageEventInput): Promise<void>;
  createAuditLog(input: {
    actorUserId?: string;
    action: string;
    targetType: string;
    targetId?: string;
    detail?: Record<string, unknown>;
  }): Promise<void>;
}
