export type UserRole = 'user' | 'admin';
export type UserStatus = 'active' | 'disabled';
export type ApiKeyStatus = 'active' | 'disabled';

export interface UserRecord {
  id: string;
  account: string;
  name: string;
  role: UserRole;
  status: UserStatus;
  passwordHash: string;
  feishuOpenId?: string;
  feishuUnionId?: string;
  feishuUserId?: string;
  tenantKey?: string;
  mobile?: string;
  avatarUrl?: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface ApiKeyRecord {
  id: string;
  userId: string;
  name: string;
  prefix: string;
  hash: string;
  encryptedKey: string;
  status: ApiKeyStatus;
  usageLimit?: number;
  remark?: string;
  usedCount: number;
  totalTokens: number;
  promptTokens: number;
  completionTokens: number;
  expiresAt?: Date;
  lastUsedAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

export interface ModelRecord {
  id: string;
  modelId: string;
  displayName: string;
  enabled: boolean;
  sort: number;
  lastSyncedAt?: Date;
}

export interface QuotaRecord {
  id: string;
  userId: string;
  dailyTokenLimit: number;
  dailyRequestLimit: number;
  modelAllowlist: string[];
}

export interface UsageDailyRecord {
  id: string;
  date: string;
  userId: string;
  model: string;
  totalTokens: number;
  promptTokens: number;
  completionTokens: number;
  requestCount: number;
}

export interface UsageEventInput {
  userId: string;
  apiKeyId: string;
  model: string;
  channel?: string;
  totalTokens: number;
  promptTokens: number;
  completionTokens: number;
  httpStatus: number;
  latencyMs: number;
  upstreamRequestId?: string;
  status: 'success' | 'upstream_error' | 'usage_missing';
}
