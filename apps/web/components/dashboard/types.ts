export type Section = 'overview' | 'keys' | 'models' | 'usage' | 'admin';

export interface Summary {
  user: {
    id: string;
    account: string;
    name: string;
    role: 'user' | 'admin';
    mobile?: string;
    avatarUrl?: string;
    feishuOpenId?: string;
    feishuUserId?: string;
  };
  quota: { dailyTokenLimit: number; dailyRequestLimit: number; modelAllowlist: string[] };
  usage: { totalTokens: number; requestCount: number; promptTokens: number; completionTokens: number };
  remaining: { tokens: number; requests: number };
  modelUsage: Array<{ model: string; totalTokens: number; requestCount: number }>;
  models: Array<{ id: string }>;
  apiKeys: ApiKeyRow[];
}

export interface ApiKeyRow {
  id: string;
  name: string;
  prefix: string;
  status: 'active' | 'disabled';
  usageLimit?: number;
  remark?: string;
  usedCount: number;
  totalTokens: number;
  promptTokens: number;
  completionTokens: number;
  lastUsedAt?: string;
  createdAt?: string;
}

export interface AdminUser {
  id: string;
  account: string;
  name: string;
  role: string;
  status: string;
  usage: { totalTokens: number; requestCount: number };
  quota: { dailyTokenLimit: number; dailyRequestLimit: number };
}

export interface TrendPoint {
  time: string;
  requests: number;
  promptTokens: number;
  completionTokens: number;
}

export interface ModelDistributionItem {
  name: string;
  value: number;
  share: number;
  isMock?: boolean;
}

export interface AdminModelRow {
  id: string;
  name: string;
  provider: string;
  ownedBy: string;
  status: 'enabled' | 'disabled';
  description: string;
}

export interface RequestLogItem {
  id: string;
  time: string;
  keyName: string;
  model: string;
  status: 'success' | 'failed' | 'limited';
  promptTokens: number;
  completionTokens: number;
  latencyMs: number;
}
