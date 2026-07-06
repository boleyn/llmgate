'use client';

import { useRef } from 'react';

export function CopyFallbackDialog({ value, onClose }: { value: string; onClose: () => void }) {
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  if (!value) return null;

  const selectValue = () => {
    textareaRef.current?.focus();
    textareaRef.current?.select();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/35 px-4">
      <div className="w-[460px] max-w-full rounded-xl border border-border bg-card text-card-foreground shadow-2xl">
        <div className="flex gap-3 border-b border-border/60 px-5 py-4">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-muted">
            <img src="/logo.png" alt="" className="h-8 w-8 object-contain" />
          </div>
          <div className="min-w-0">
            <h2 className="text-base font-semibold">复制受限</h2>
            <p className="mt-1 text-sm leading-6 text-muted-foreground">浏览器没有允许自动写入剪贴板，请手动复制下面的内容。</p>
          </div>
        </div>

        <div className="px-5 py-4">
          <textarea
            ref={textareaRef}
            readOnly
            value={value}
            onFocus={(event) => event.currentTarget.select()}
            className="h-28 w-full resize-none rounded-md border border-border bg-muted px-3 py-2 font-mono text-xs outline-none focus:ring-1 focus:ring-primary"
          />
        </div>

        <div className="flex justify-end gap-2 border-t border-border/60 px-5 py-4">
          <button
            type="button"
            onClick={onClose}
            className="inline-flex h-9 items-center justify-center rounded-md border border-border bg-background px-3 text-sm font-medium shadow-sm hover:bg-muted/70"
          >
            关闭
          </button>
          <button
            type="button"
            onClick={selectValue}
            className="inline-flex h-9 items-center justify-center rounded-md bg-primary px-3 text-sm font-medium text-primary-foreground shadow-sm hover:bg-primary/90"
          >
            选中文本
          </button>
        </div>
      </div>
    </div>
  );
}
