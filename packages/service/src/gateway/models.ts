import { normalizeModels, type OpenAIModelList } from '@llm-gate/global';
import { env } from '../env';
import { getStore } from '../db/store';

let cached: { expiresAt: number; models: OpenAIModelList } | null = null;
let cachedAdminModels: { expiresAt: number; records: AdminModelRecord[] } | null = null;

const fallbackModels = [
  'bge-m3',
  'cc-desktop-primary',
  'claude-haiku-4.5',
  'claude-sonnet-4.5',
  'gpt-5.3-codex',
  'minimax-m3'
];

export const fetchUpstreamModels = async (): Promise<string[]> => {
  const response = await fetch(`${env.UPSTREAM_BASE_URL}/v1/models`, {
    headers: { accept: 'application/json' },
    cache: 'no-store'
  });

  if (!response.ok) {
    throw new Error(`Upstream models request failed: ${response.status}`);
  }

  const payload = (await response.json()) as { data?: Array<{ id?: string }> };
  return (payload.data ?? []).map((item) => item.id).filter((value): value is string => Boolean(value));
};

type UpstreamModelItem = {
  id?: unknown;
  name?: unknown;
  owned_by?: unknown;
  ownedBy?: unknown;
  provider?: unknown;
  status?: unknown;
  description?: unknown;
};

export interface AdminModelRecord {
  id: string;
  name: string;
  provider: string;
  ownedBy: string;
  status: 'enabled' | 'disabled';
  description: string;
}

export interface AdminModelPage {
  records: AdminModelRecord[];
  total: number;
  current: number;
  size: number;
}

const modelDescription = 'OpenAI 兼容目录项，已纳入统一路由和权限校验。';

const asString = (value: unknown): string | undefined => (typeof value === 'string' && value.trim() ? value.trim() : undefined);

const inferProvider = (item: UpstreamModelItem, id: string, ownedBy: string) => {
  const explicit = asString(item.provider);
  if (explicit) return explicit;
  if (ownedBy && ownedBy !== 'default-gateway' && ownedBy !== 'llm-gate') return ownedBy;
  const [prefix] = id.split(/[-_/.:]/);
  return prefix || 'default-gateway';
};

const normalizeAdminModels = (items: UpstreamModelItem[]): AdminModelRecord[] =>
  items
    .map<AdminModelRecord | null>((item) => {
      const id = asString(item.id);
      if (!id) return null;
      const ownedBy = asString(item.owned_by) ?? asString(item.ownedBy) ?? 'default-gateway';
      return {
        id,
        name: asString(item.name) ?? id,
        provider: inferProvider(item, id, ownedBy),
        ownedBy,
        status: 'enabled' as const,
        description: asString(item.description) ?? modelDescription
      };
    })
    .filter((item): item is AdminModelRecord => Boolean(item));

const fetchDefaultGatewayModelItems = async (): Promise<UpstreamModelItem[]> => {
  const endpoints = [`${env.UPSTREAM_BASE_URL}/v1/models`, `${env.UPSTREAM_BASE_URL}/models`];
  let lastError: unknown;

  for (const endpoint of endpoints) {
    try {
      const response = await fetch(endpoint, {
        headers: { accept: 'application/json' },
        cache: 'no-store'
      });
      if (!response.ok) {
        lastError = new Error(`Default gateway models request failed: ${response.status}`);
        continue;
      }

      const payload = (await response.json()) as { data?: unknown; models?: unknown };
      const source = Array.isArray(payload.data) ? payload.data : Array.isArray(payload.models) ? payload.models : [];
      return source.filter((item): item is UpstreamModelItem => typeof item === 'object' && item !== null);
    } catch (error) {
      lastError = error;
    }
  }

  throw lastError instanceof Error ? lastError : new Error('Default gateway models request failed');
};

export const clearAdminModelsCache = () => {
  cachedAdminModels = null;
};

export const clearGatewayModelsCache = () => {
  cached = null;
};

const withModelStatuses = async (records: AdminModelRecord[]): Promise<AdminModelRecord[]> => {
  const knownModels = await getStore().listModels();
  const statusById = new Map(knownModels.map((model) => [model.modelId, model.enabled]));
  return records.map((record) => ({
    ...record,
    status: statusById.get(record.id) === false ? 'disabled' : 'enabled'
  }));
};

export const listAdminModels = async ({
  current = 1,
  size = 8,
  keyword = '',
  refresh = false
}: {
  current?: number;
  size?: number;
  keyword?: string;
  refresh?: boolean;
}): Promise<AdminModelPage> => {
  if (refresh) clearAdminModelsCache();

  if (!cachedAdminModels || cachedAdminModels.expiresAt <= Date.now()) {
    cachedAdminModels = {
      expiresAt: Date.now() + 60_000,
      records: normalizeAdminModels(await fetchDefaultGatewayModelItems())
    };
  }

  const normalizedCurrent = Math.max(1, Math.floor(current));
  const allowedSizes = [8, 12, 24, 48];
  const normalizedSize = allowedSizes.includes(size) ? size : 8;
  const recordsWithStatus = await withModelStatuses(cachedAdminModels.records);
  const query = keyword.trim().toLowerCase();
  const filtered = query
    ? recordsWithStatus.filter((item) =>
        [item.id, item.name, item.provider, item.ownedBy].join(' ').toLowerCase().includes(query)
      )
    : recordsWithStatus;

  const start = (normalizedCurrent - 1) * normalizedSize;
  const end = start + normalizedSize;

  return {
    records: filtered.slice(start, end),
    total: filtered.length,
    current: normalizedCurrent,
    size: normalizedSize
  };
};

export const setAdminModelStatus = async (modelId: string, status: AdminModelRecord['status']) => {
  const model = await getStore().setModelEnabled(modelId, status === 'enabled');
  clearGatewayModelsCache();
  return {
    id: model.modelId,
    name: model.displayName || model.modelId,
    provider: model.modelId.split(/[-_/.:]/)[0] || 'default-gateway',
    ownedBy: 'default-gateway',
    status: model.enabled ? ('enabled' as const) : ('disabled' as const),
    description: modelDescription
  };
};

export const getGatewayModels = async (): Promise<OpenAIModelList> => {
  if (cached && cached.expiresAt > Date.now()) return cached.models;

  let modelIds: string[];
  try {
    modelIds = await fetchUpstreamModels();
  } catch {
    const known = await getStore().listModels();
    modelIds = known.length > 0 ? known.map((model) => model.modelId) : fallbackModels;
  }

  const persisted = await getStore().upsertModels(modelIds);
  const models = normalizeModels(
    persisted.filter((model) => model.enabled).map((model) => ({ id: model.modelId }))
  );

  cached = {
    expiresAt: Date.now() + 60_000,
    models
  };

  return models;
};
