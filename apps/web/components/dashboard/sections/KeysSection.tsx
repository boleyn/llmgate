'use client';

import { Ban, Clipboard, Eye, Pencil, Plus, Power, Search, Trash2 } from 'lucide-react';
import type { ReactNode } from 'react';
import { useEffect, useRef, useState } from 'react';
import { DashboardDialog } from '../ConfirmDialog';
import type { ApiKeyRow } from '../types';
import { Badge, Button, Card, cn } from '../ui';
import { formatNumber } from '../useDashboardData';

type KeyFormState = {
  name: string;
  usageLimit: string;
  remark: string;
  status: 'active' | 'disabled';
};

const emptyForm: KeyFormState = {
  name: '',
  usageLimit: '',
  remark: '',
  status: 'active'
};

const formatDateTime = (value?: string) => (value ? new Date(value).toLocaleString('zh-CN', { hour12: false }) : '从未使用');
const formatDate = (value?: string) => (value ? new Date(value).toLocaleDateString('zh-CN') : '--');
const formatLimit = (row: ApiKeyRow) => `${formatNumber(row.usedCount)} / ${row.usageLimit ? formatNumber(row.usageLimit) : '无限制'}`;
const formatStatus = (status: ApiKeyRow['status']) => (status === 'active' ? '启用' : '禁用');

const toPayload = (form: KeyFormState) => ({
  name: form.name.trim(),
  usageLimit: form.usageLimit.trim() ? Number(form.usageLimit) : null,
  remark: form.remark.trim(),
  status: form.status
});

export function KeysSection({
  rows,
  apiKeySearch,
  copiedValue,
  onSearchChange,
  onCreate,
  onReveal,
  onUpdate,
  onStatusChange,
  onDelete,
  onCopy
}: {
  rows: ApiKeyRow[];
  apiKeySearch: string;
  copiedValue: string;
  onSearchChange: (value: string) => void;
  onCreate: (input: { name: string; usageLimit?: number | null; remark?: string }) => Promise<string>;
  onReveal: (id: string) => Promise<string>;
  onUpdate: (id: string, input: { name: string; usageLimit?: number | null; remark?: string; status: 'active' | 'disabled' }) => Promise<void>;
  onStatusChange: (id: string, status: 'active' | 'disabled') => Promise<void>;
  onDelete: (id: string) => Promise<void>;
  onCopy: (value: string) => void;
}) {
  const createDialogRef = useRef<HTMLDialogElement>(null);
  const secretDialogRef = useRef<HTMLDialogElement>(null);
  const editDialogRef = useRef<HTMLDialogElement>(null);
  const deleteDialogRef = useRef<HTMLDialogElement>(null);
  const [createForm, setCreateForm] = useState<KeyFormState>({ ...emptyForm, name: 'Codex 本地调用' });
  const [editForm, setEditForm] = useState<KeyFormState>(emptyForm);
  const [activeRow, setActiveRow] = useState<ApiKeyRow | null>(null);
  const [secret, setSecret] = useState('');
  const [secretDialogOpen, setSecretDialogOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [formError, setFormError] = useState('');

  useEffect(() => {
    if (!secretDialogOpen) return;
    const dialog = secretDialogRef.current;
    if (dialog && !dialog.open) dialog.showModal();
  }, [secretDialogOpen, secret]);

  const validate = (form: KeyFormState) => {
    if (!form.name.trim()) return 'API Key 名称不能为空';
    if (form.usageLimit.trim() && (!Number.isInteger(Number(form.usageLimit)) || Number(form.usageLimit) <= 0)) {
      return '调用次数上限必须是正整数';
    }
    return '';
  };

  const submitCreate = async () => {
    const error = validate(createForm);
    setFormError(error);
    if (error) return;

    setBusy(true);
    try {
      const key = await onCreate(toPayload(createForm));
      createDialogRef.current?.close();
      setCreateForm({ ...emptyForm, name: 'Codex 本地调用' });
      setActiveRow(null);
      setSecret(key);
      setSecretDialogOpen(true);
    } finally {
      setBusy(false);
    }
  };

  const showSecret = async (row: ApiKeyRow, copyAfterLoad = false) => {
    if (!row.id) {
      setFormError('API Key 数据异常，缺少 ID');
      return;
    }
    setBusy(true);
    try {
      const key = await onReveal(row.id);
      setActiveRow(row);
      setSecret(key);
      setSecretDialogOpen(true);
      if (copyAfterLoad) onCopy(key);
    } finally {
      setBusy(false);
    }
  };

  const openEdit = (row: ApiKeyRow) => {
    if (!row.id) {
      setFormError('API Key 数据异常，缺少 ID');
      return;
    }
    setActiveRow(row);
    setFormError('');
    setEditForm({
      name: row.name,
      usageLimit: row.usageLimit ? String(row.usageLimit) : '',
      remark: row.remark ?? '',
      status: row.status
    });
    editDialogRef.current?.showModal();
  };

  const submitEdit = async () => {
    if (!activeRow) return;
    const error = validate(editForm);
    setFormError(error);
    if (error) return;

    setBusy(true);
    try {
      await onUpdate(activeRow.id, toPayload(editForm));
      editDialogRef.current?.close();
    } finally {
      setBusy(false);
    }
  };

  const openDelete = (row: ApiKeyRow) => {
    if (!row.id) {
      setFormError('API Key 数据异常，缺少 ID');
      return;
    }
    setFormError('');
    setActiveRow(row);
    deleteDialogRef.current?.showModal();
  };

  const toggleStatus = async (row: ApiKeyRow) => {
    if (!row.id) {
      setFormError('API Key 数据异常，缺少 ID');
      return;
    }
    await onStatusChange(row.id, row.status === 'active' ? 'disabled' : 'active');
  };

  const confirmDelete = async () => {
    if (!activeRow) return;
    setBusy(true);
    try {
      await onDelete(activeRow.id);
      deleteDialogRef.current?.close();
      setActiveRow(null);
      setSecret('');
      setSecretDialogOpen(false);
      if (secretDialogRef.current?.open) secretDialogRef.current.close();
    } catch (error) {
      setFormError(error instanceof Error ? error.message : 'API Key 删除失败');
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <Card
        title="API Key"
        action={
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
              <input
                value={apiKeySearch}
                onChange={(event) => onSearchChange(event.target.value)}
                className="h-9 w-56 rounded-md border bg-background pl-8 pr-3 text-sm outline-none focus:ring-1 focus:ring-primary"
                placeholder="搜索名称、前缀或状态"
              />
            </div>
            <Button
              onClick={() => {
                setFormError('');
                createDialogRef.current?.showModal();
              }}
            >
              <Plus className="h-4 w-4" />
              新增
            </Button>
          </div>
        }
      >
        <div className="overflow-x-auto">
          <table className="w-full min-w-[980px] text-left text-sm">
            <thead className="text-xs text-muted-foreground">
              <tr className="border-b border-border/60">
                {['名称', '前缀', '调用次数', 'Token 用量', '最近使用', '创建时间', '状态', '操作'].map((column) => (
                  <th key={column} className="px-3 py-3 font-medium">
                    {column}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr key={row.id} className="border-b border-border/40 last:border-0">
                  <td className="max-w-[180px] px-3 py-3">
                    <div className="truncate font-medium">{row.name}</div>
                    {row.remark && <div className="mt-1 truncate text-xs text-muted-foreground">{row.remark}</div>}
                  </td>
                  <td className="px-3 py-3">
                    <code className="rounded bg-muted px-1.5 py-0.5 text-xs">{row.prefix}</code>
                  </td>
                  <td className="px-3 py-3 tabular-nums">{formatLimit(row)}</td>
                  <td className="px-3 py-3 tabular-nums">{formatNumber(row.totalTokens)}</td>
                  <td className="px-3 py-3 text-muted-foreground">{formatDateTime(row.lastUsedAt)}</td>
                  <td className="px-3 py-3 text-muted-foreground">{formatDate(row.createdAt)}</td>
                  <td className="px-3 py-3">
                    <Badge tone={row.status === 'active' ? 'green' : 'red'}>{formatStatus(row.status)}</Badge>
                  </td>
                  <td className="px-3 py-3">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <InlineAction label="查看完整 Key" onClick={() => void showSecret(row)}>
                        <Eye className="h-3.5 w-3.5" />
                      </InlineAction>
                      <InlineAction label="复制完整 Key" onClick={() => void showSecret(row, true)}>
                        <Clipboard className="h-3.5 w-3.5" />
                      </InlineAction>
                      <InlineAction label="编辑" onClick={() => openEdit(row)}>
                        <Pencil className="h-3.5 w-3.5" />
                      </InlineAction>
                      <InlineAction
                        label={row.status === 'active' ? '禁用' : '启用'}
                        onClick={() => void toggleStatus(row)}
                      >
                        {row.status === 'active' ? <Ban className="h-3.5 w-3.5" /> : <Power className="h-3.5 w-3.5" />}
                      </InlineAction>
                      <InlineAction danger label="删除" onClick={() => openDelete(row)}>
                        <Trash2 className="h-3.5 w-3.5" />
                      </InlineAction>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {rows.length === 0 && <div className="py-10 text-center text-sm text-muted-foreground">暂无 API Key</div>}
        </div>
      </Card>

      <DashboardDialog
        dialogRef={createDialogRef}
        title="新增 API Key"
        description="填写用途和调用次数上限，确认后生成完整密钥。"
        widthClass="w-[520px]"
        footer={<DialogActions busy={busy} onCancel={() => createDialogRef.current?.close()} onConfirm={submitCreate} confirmText="创建" />}
      >
        <KeyForm form={createForm} error={formError} onChange={setCreateForm} />
      </DashboardDialog>

      <DashboardDialog
        dialogRef={secretDialogRef}
        title="完整 API Key"
        description="完整 key 可反复查看和复制，请只分享给可信调用方。"
        widthClass="w-[560px]"
        footer={
          <>
            <Button
              variant="outline"
              onClick={() => {
                setSecretDialogOpen(false);
                secretDialogRef.current?.close();
              }}
            >
              关闭
            </Button>
            <Button onClick={() => onCopy(secret)}>
              <Clipboard className="h-4 w-4" />
              {copiedValue === secret ? '已复制' : '复制'}
            </Button>
          </>
        }
      >
        <div className="space-y-3 p-5">
          {activeRow && <p className="text-sm text-muted-foreground">{activeRow.name}</p>}
          <code className="block break-all rounded-md border border-border bg-muted px-3 py-2 text-xs">{secret}</code>
        </div>
      </DashboardDialog>

      <DashboardDialog
        dialogRef={editDialogRef}
        title="编辑 API Key"
        description="修改名称、次数上限、备注和启用状态。"
        widthClass="w-[520px]"
        footer={<DialogActions busy={busy} onCancel={() => editDialogRef.current?.close()} onConfirm={submitEdit} confirmText="保存" />}
      >
        <KeyForm form={editForm} error={formError} includeStatus onChange={setEditForm} />
      </DashboardDialog>

      <DashboardDialog
        dialogRef={deleteDialogRef}
        title="删除 API Key"
        description={activeRow ? `确认删除 ${activeRow.name}？删除后现有客户端将无法继续使用该密钥。` : '确认删除 API Key？'}
        footer={<DialogActions busy={busy} onCancel={() => deleteDialogRef.current?.close()} onConfirm={confirmDelete} confirmText="删除" />}
      >
        <div className="px-5 py-4">{formError && <p className="text-sm text-red-600">{formError}</p>}</div>
      </DashboardDialog>
    </>
  );
}

function InlineAction({ children, danger, label, onClick }: { children: ReactNode; danger?: boolean; label: string; onClick: () => void }) {
  return (
    <span className="group relative inline-flex">
      <button
        type="button"
        title={label}
        aria-label={label}
        onClick={onClick}
        className={cn(
          'inline-flex h-8 w-8 items-center justify-center rounded-md text-xs font-medium transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-primary',
          danger ? 'text-red-600 hover:text-red-700' : 'text-muted-foreground hover:text-foreground'
        )}
      >
        {children}
      </button>
      <span className="pointer-events-none absolute bottom-full left-1/2 z-20 mb-2 hidden -translate-x-1/2 whitespace-nowrap rounded-md border border-border bg-popover px-2 py-1 text-xs font-medium text-popover-foreground shadow-md group-hover:block group-focus-within:block">
        {label}
      </span>
    </span>
  );
}

function DialogActions({
  busy,
  confirmText,
  onCancel,
  onConfirm
}: {
  busy: boolean;
  confirmText: string;
  onCancel: () => void;
  onConfirm: () => void;
}) {
  return (
    <>
      <Button variant="outline" disabled={busy} onClick={onCancel}>
        取消
      </Button>
      <Button disabled={busy} onClick={onConfirm}>
        {busy ? '处理中' : confirmText}
      </Button>
    </>
  );
}

function KeyForm({
  error,
  form,
  includeStatus = false,
  onChange
}: {
  error: string;
  form: KeyFormState;
  includeStatus?: boolean;
  onChange: (form: KeyFormState) => void;
}) {
  const set = (patch: Partial<KeyFormState>) => onChange({ ...form, ...patch });

  return (
    <div className="space-y-4 p-5">
      <label className="block space-y-1.5">
        <span className="text-sm font-medium">API Key 名称</span>
        <input
          value={form.name}
          onChange={(event) => set({ name: event.target.value })}
          className="h-10 w-full rounded-md border bg-background px-3 text-sm outline-none focus:ring-1 focus:ring-primary"
          placeholder="例如 Codex 本地调用"
        />
      </label>
      <label className="block space-y-1.5">
        <span className="text-sm font-medium">调用次数上限</span>
        <input
          value={form.usageLimit}
          onChange={(event) => set({ usageLimit: event.target.value.replace(/[^\d]/g, '') })}
          className="h-10 w-full rounded-md border bg-background px-3 text-sm outline-none focus:ring-1 focus:ring-primary"
          inputMode="numeric"
          placeholder="留空表示无限制"
        />
      </label>
      <label className="block space-y-1.5">
        <span className="text-sm font-medium">备注</span>
        <textarea
          value={form.remark}
          onChange={(event) => set({ remark: event.target.value })}
          className="h-24 w-full resize-none rounded-md border bg-background px-3 py-2 text-sm outline-none focus:ring-1 focus:ring-primary"
          placeholder="选填"
        />
      </label>
      {includeStatus && (
        <label className="block space-y-1.5">
          <span className="text-sm font-medium">状态</span>
          <select
            value={form.status}
            onChange={(event) => set({ status: event.target.value as KeyFormState['status'] })}
            className="h-10 w-full rounded-md border bg-background px-3 text-sm outline-none focus:ring-1 focus:ring-primary"
          >
            <option value="active">启用</option>
            <option value="disabled">禁用</option>
          </select>
        </label>
      )}
      {error && <p className="text-sm text-red-600">{error}</p>}
    </div>
  );
}
