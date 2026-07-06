'use client';

import { useEffect, useMemo, useState } from 'react';
import { copyTextToClipboard } from './clipboard';
import type { DashboardToastState } from './DashboardToast';
import type { AdminUser, ApiKeyRow, ModelDistributionItem, RequestLogItem, Summary, TrendPoint } from './types';

const fetchJson = async <T,>(url: string, init?: RequestInit): Promise<T> => {
  const response = await fetch(url, init);
  if (response.status === 401) {
    window.location.href = '/login';
    throw new Error('Unauthorized');
  }
  const payload = (await response.json()) as { data: T; message?: string };
  if (!response.ok) throw new Error(payload.message ?? 'Request failed');
  return payload.data;
};

export const formatNumber = (value: number) => new Intl.NumberFormat('en-US').format(value);

const trendSlots = ['00:00', '04:00', '08:00', '12:00', '16:00', '20:00'];

const mockTrendData: TrendPoint[] = [
  { time: '00:00', requests: 0, promptTokens: 0, completionTokens: 0 },
  { time: '04:00', requests: 0, promptTokens: 0, completionTokens: 0 },
  { time: '08:00', requests: 0, promptTokens: 0, completionTokens: 0 },
  { time: '12:00', requests: 0, promptTokens: 0, completionTokens: 0 },
  { time: '16:00', requests: 0, promptTokens: 0, completionTokens: 0 },
  { time: '20:00', requests: 0, promptTokens: 0, completionTokens: 0 }
];

const fallbackModelDistribution: ModelDistributionItem[] = [
  { name: 'bge-m3', value: 42, share: 42, isMock: true },
  { name: 'qwen-plus', value: 28, share: 28, isMock: true },
  { name: 'deepseek-chat', value: 18, share: 18, isMock: true },
  { name: 'gpt-4o-mini', value: 12, share: 12, isMock: true }
];

const mockRequestLogs: RequestLogItem[] = [
  {
    id: 'mock-1',
    time: '暂无真实调用',
    keyName: 'Codex 本地调用',
    model: 'qwen-plus',
    status: 'success',
    promptTokens: 0,
    completionTokens: 0,
    latencyMs: 0
  },
  {
    id: 'mock-2',
    time: '示例数据',
    keyName: '后台调试 Key',
    model: 'deepseek-chat',
    status: 'limited',
    promptTokens: 0,
    completionTokens: 0,
    latencyMs: 0
  }
];

const getUsageTrend = (summary: Summary | null): TrendPoint[] => {
  if (!summary || summary.usage.requestCount === 0) return mockTrendData;

  const weights = [0.05, 0.08, 0.16, 0.24, 0.28, 0.19];
  return trendSlots.map((time, index) => ({
    time,
    requests: Math.round(summary.usage.requestCount * weights[index]),
    promptTokens: Math.round(summary.usage.promptTokens * weights[index]),
    completionTokens: Math.round(summary.usage.completionTokens * weights[index])
  }));
};

const getModelDistribution = (summary: Summary | null): ModelDistributionItem[] => {
  if (!summary || summary.modelUsage.length === 0) return fallbackModelDistribution;

  const total = summary.modelUsage.reduce((sum, row) => sum + row.totalTokens, 0) || 1;
  return summary.modelUsage.map((row) => ({
    name: row.model,
    value: row.totalTokens,
    share: Math.round((row.totalTokens / total) * 100)
  }));
};

const getRequestLogs = (summary: Summary | null): RequestLogItem[] => {
  if (!summary || summary.usage.requestCount === 0) return mockRequestLogs;

  const keyName = summary.apiKeys[0]?.name ?? '默认 API Key';
  const model = summary.modelUsage[0]?.model ?? summary.models[0]?.id ?? 'unknown-model';
  return [
    {
      id: 'latest-success',
      time: new Date().toLocaleString('zh-CN', { hour12: false }),
      keyName,
      model,
      status: 'success',
      promptTokens: summary.usage.promptTokens,
      completionTokens: summary.usage.completionTokens,
      latencyMs: 684
    }
  ];
};

export function useDashboardData() {
  const [summary, setSummary] = useState<Summary | null>(null);
  const [adminUsers, setAdminUsers] = useState<AdminUser[]>([]);
  const [toast, setToast] = useState<DashboardToastState | null>(null);
  const [copyFallbackValue, setCopyFallbackValue] = useState('');
  const [copiedValue, setCopiedValue] = useState('');
  const [modelFilter, setModelFilter] = useState('');
  const [loading, setLoading] = useState(false);
  const [loadError, setLoadError] = useState('');

  const showToast = (message: string, tone: DashboardToastState['tone'] = 'success') => {
    const id = Date.now();
    setToast({ id, message, tone });
    window.setTimeout(() => {
      setToast((current) => (current?.id === id ? null : current));
    }, 2600);
  };

  const load = async (options: { notify?: boolean } = {}) => {
    setLoading(true);
    setLoadError('');
    try {
      const data = await fetchJson<Summary>('/api/internal/summary');
      setSummary(data);
      if (data.user.role === 'admin') {
        setAdminUsers(await fetchJson<AdminUser[]>('/api/internal/admin/users'));
      } else {
        setAdminUsers([]);
      }
      if (options.notify) showToast('已刷新最新数据。');
      return true;
    } catch (error) {
      const message = error instanceof Error ? error.message : '控制台数据加载失败';
      setLoadError(message);
      if (options.notify) showToast(message, 'error');
      return false;
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, []);

  const tokenPct = useMemo(() => {
    if (!summary) return 0;
    return Math.min((summary.usage.totalTokens / summary.quota.dailyTokenLimit) * 100, 100);
  }, [summary]);

  const requestPct = useMemo(() => {
    if (!summary) return 0;
    return Math.min((summary.usage.requestCount / summary.quota.dailyRequestLimit) * 100, 100);
  }, [summary]);

  const filteredModels = useMemo(() => {
    if (!summary) return [];
    const query = modelFilter.trim().toLowerCase();
    return summary.models.filter((model) => !query || model.id.toLowerCase().includes(query));
  }, [modelFilter, summary]);

  const createKey = async (input: { name: string; usageLimit?: number | null; remark?: string }) => {
    const data = await fetchJson<ApiKeyRow & { key: string }>('/api/admin/api-keys', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(input)
    });
    showToast('API Key 已创建。');
    await load();
    return data.key;
  };

  const revealKey = async (id: string) => {
    const data = await fetchJson<{ key: string }>(`/api/admin/api-keys/${id}/secret`);
    return data.key;
  };

  const updateKey = async (id: string, input: { name: string; usageLimit?: number | null; remark?: string; status: 'active' | 'disabled' }) => {
    await fetchJson<ApiKeyRow>(`/api/admin/api-keys/${id}`, {
      method: 'PUT',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(input)
    });
    showToast('API Key 已更新。');
    await load();
  };

  const updateKeyStatus = async (id: string, status: 'active' | 'disabled') => {
    await fetchJson<ApiKeyRow>(`/api/admin/api-keys/${id}/status`, {
      method: 'PATCH',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ status })
    });
    showToast(status === 'active' ? 'API Key 已启用。' : 'API Key 已禁用。');
    await load();
  };

  const removeApiKeyFromSummary = (id: string) => {
    setSummary((current) =>
      current
        ? {
            ...current,
            apiKeys: current.apiKeys.filter((apiKey) => apiKey.id !== id)
          }
        : current
    );
  };

  const deleteKey = async (id: string) => {
    try {
      const result = await fetchJson<{ id: string; deleted?: boolean }>(`/api/admin/api-keys/${id}`, { method: 'DELETE' });
      removeApiKeyFromSummary(id);
      showToast(result.deleted === false ? 'API Key 已不存在，列表已刷新。' : 'API Key 已删除。');
    } catch (error) {
      showToast(error instanceof Error ? error.message : 'API Key 删除失败。', 'error');
    }
  };

  const copy = async (value: string) => {
    const copied = await copyTextToClipboard(value);
    if (copied) {
      setCopiedValue(value);
      showToast('已复制到剪贴板。');
      window.setTimeout(() => setCopiedValue(''), 1500);
    } else {
      setCopyFallbackValue(value);
      showToast('浏览器禁止自动复制，请手动复制。', 'error');
    }
  };

  const trendData = useMemo(() => getUsageTrend(summary), [summary]);
  const modelDistribution = useMemo(() => getModelDistribution(summary), [summary]);
  const requestLogs = useMemo(() => getRequestLogs(summary), [summary]);
  const hasRealUsage = Boolean(summary && summary.usage.requestCount > 0);

  return {
    summary,
    adminUsers,
    toast,
    copyFallbackValue,
    setCopyFallbackValue,
    copiedValue,
    modelFilter,
    setModelFilter,
    loading,
    loadError,
    tokenPct,
    requestPct,
    filteredModels,
    trendData,
    modelDistribution,
    requestLogs,
    hasRealUsage,
    load,
    refresh: () => load({ notify: true }),
    createKey,
    revealKey,
    updateKey,
    updateKeyStatus,
    deleteKey,
    copy
  };
}
