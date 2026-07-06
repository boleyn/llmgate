'use client';

import { Ban, ChevronLeft, ChevronRight, Loader2, Power, Search } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import type { AdminModelRow } from '../types';
import { Badge, Button, EmptyState } from '../ui';
import { formatNumber } from '../useDashboardData';

const pageSizeOptions = [8, 12, 24, 48];

const fetchModels = async (params: { current: number; size: number; keyword: string; refresh?: boolean }) => {
  const query = new URLSearchParams({
    current: String(params.current),
    size: String(params.size),
    keyword: params.keyword
  });
  if (params.refresh) query.set('refresh', 'true');

  const response = await fetch(`/api/admin/models?${query.toString()}`);
  const payload = (await response.json()) as {
    data?: { records: AdminModelRow[]; total: number; current: number; size: number };
    message?: string;
  };
  if (!response.ok || !payload.data) throw new Error(payload.message ?? '模型列表加载失败');
  return payload.data;
};

export function ModelsSection({
  isAdmin,
  refreshSignal = 0,
  onLoadingChange
}: {
  isAdmin: boolean;
  refreshSignal?: number;
  onLoadingChange?: (loading: boolean) => void;
}) {
  const [models, setModels] = useState<AdminModelRow[]>([]);
  const [keyword, setKeyword] = useState('');
  const [debouncedKeyword, setDebouncedKeyword] = useState('');
  const [current, setCurrent] = useState(1);
  const [size, setSize] = useState(8);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setCurrent(1);
      setDebouncedKeyword(keyword.trim());
    }, 300);
    return () => window.clearTimeout(timer);
  }, [keyword]);

  const load = async (refresh = false) => {
    setLoading(true);
    onLoadingChange?.(true);
    setError('');
    try {
      const data = await fetchModels({ current: refresh ? 1 : current, size, keyword: debouncedKeyword, refresh });
      setModels(data.records);
      setTotal(data.total);
      setCurrent(data.current);
      setSize(data.size);
    } catch (requestError) {
      setModels([]);
      setTotal(0);
      setError(requestError instanceof Error ? requestError.message : '模型列表加载失败');
    } finally {
      setLoading(false);
      onLoadingChange?.(false);
    }
  };

  const updateModelStatus = async (model: AdminModelRow) => {
    const nextStatus = model.status === 'enabled' ? 'disabled' : 'enabled';
    setLoading(true);
    onLoadingChange?.(true);
    try {
      const response = await fetch(`/api/admin/models/${encodeURIComponent(model.id)}/status`, {
        method: 'PATCH',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ status: nextStatus })
      });
      const payload = (await response.json()) as { data?: AdminModelRow; message?: string };
      if (!response.ok || !payload.data) throw new Error(payload.message ?? '模型状态更新失败');
      setModels((currentModels) =>
        currentModels.map((item) => (item.id === model.id ? { ...item, status: payload.data!.status } : item))
      );
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : '模型状态更新失败');
    } finally {
      setLoading(false);
      onLoadingChange?.(false);
    }
  };

  useEffect(() => {
    void load(false);
  }, [current, size, debouncedKeyword]);

  useEffect(() => {
    if (refreshSignal > 0) void load(true);
  }, [refreshSignal]);

  const totalPages = Math.max(1, Math.ceil(total / size));
  const canPrev = current > 1 && !loading;
  const canNext = current < totalPages && !loading;
  const pageSummary = useMemo(() => {
    if (total === 0) return '共 0 个模型';
    const start = (current - 1) * size + 1;
    const end = Math.min(current * size, total);
    return `共 ${formatNumber(total)} 个模型，当前 ${formatNumber(start)}-${formatNumber(end)}`;
  }, [current, size, total]);

  return (
    <>
      <div className="sticky top-0 z-20 -mx-4 flex justify-end bg-background px-4 py-3 md:-mx-8 md:px-8">
        <div className="relative">
          <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
          <input
            value={keyword}
            onChange={(event) => setKeyword(event.target.value)}
            className="h-9 w-64 rounded-md border bg-background pl-8 pr-3 text-sm outline-none focus:ring-1 focus:ring-primary"
            placeholder="搜索模型名称、厂商或归属"
          />
        </div>
      </div>

      <div className="relative h-[calc(100vh-238px)] overflow-y-auto pb-20">
        {loading && (
          <div className="absolute inset-0 z-10 flex items-center justify-center rounded-lg bg-background/70 backdrop-blur-[1px]">
            <div className="inline-flex items-center gap-2 text-sm text-muted-foreground">
              <Loader2 className="h-4 w-4 animate-spin" />
              正在加载模型
            </div>
          </div>
        )}

        {models.length > 0 ? (
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            {models.map((model, index) => {
              const indexNo = (current - 1) * size + index + 1;
              return (
                <div key={model.id} className="rounded-xl border border-border/60 bg-card p-4 transition-shadow hover:shadow-sm">
                  <div className="mb-3 flex items-center justify-between gap-2">
                    <Badge>{String(indexNo).padStart(2, '0')}</Badge>
                    <div className="flex items-center gap-1.5">
                      <Badge tone={model.status === 'enabled' ? 'green' : 'red'}>
                        {model.status === 'enabled' ? '已启用' : '已禁用'}
                      </Badge>
                      {isAdmin && (
                        <button
                          type="button"
                          title={model.status === 'enabled' ? '禁用模型' : '启用模型'}
                          aria-label={model.status === 'enabled' ? '禁用模型' : '启用模型'}
                          onClick={() => void updateModelStatus(model)}
                          className="inline-flex h-7 w-7 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-primary disabled:opacity-60"
                          disabled={loading}
                        >
                          {model.status === 'enabled' ? <Ban className="h-3.5 w-3.5" /> : <Power className="h-3.5 w-3.5" />}
                        </button>
                      )}
                    </div>
                  </div>
                  <div className="min-h-[44px]">
                    <code className="line-clamp-2 break-all text-sm font-medium">{model.name}</code>
                  </div>
                  <p className="mt-2 line-clamp-2 text-xs text-muted-foreground">{model.description}</p>
                  <div className="mt-4 flex items-center justify-between gap-2 border-t border-border/50 pt-3 text-xs text-muted-foreground">
                    <span className="truncate">{model.provider}</span>
                    <span className="truncate">{model.ownedBy}</span>
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          !loading && <EmptyState text={error || (debouncedKeyword ? '没有匹配的模型' : '暂无模型')} />
        )}
      </div>

      <div className="fixed bottom-0 left-0 right-0 z-40 flex flex-col gap-3 bg-background px-4 py-3 sm:flex-row sm:items-center sm:justify-between md:left-64 md:px-8">
        <div className="text-sm text-muted-foreground">{pageSummary}</div>
        <div className="flex flex-wrap items-center gap-2">
          <select
            value={size}
            onChange={(event) => {
              setCurrent(1);
              setSize(Number(event.target.value));
            }}
            disabled={loading}
            className="h-9 rounded-md border bg-background px-2 text-sm outline-none focus:ring-1 focus:ring-primary disabled:opacity-60"
            aria-label="每页模型数量"
          >
            {pageSizeOptions.map((option) => (
              <option key={option} value={option}>
                {option} / 页
              </option>
            ))}
          </select>
          <Button variant="outline" size="sm" disabled={!canPrev} onClick={() => setCurrent((page) => Math.max(1, page - 1))}>
            <ChevronLeft className="h-4 w-4" />
            上一页
          </Button>
          <span className="inline-flex h-9 items-center rounded-md border border-border bg-background px-3 text-sm tabular-nums">
            {formatNumber(current)} / {formatNumber(totalPages)}
          </span>
          <Button variant="outline" size="sm" disabled={!canNext} onClick={() => setCurrent((page) => Math.min(totalPages, page + 1))}>
            下一页
            <ChevronRight className="h-4 w-4" />
          </Button>
        </div>
      </div>
    </>
  );
}
