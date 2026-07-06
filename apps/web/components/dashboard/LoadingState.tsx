import { Loader2 } from 'lucide-react';

export function DashboardLoadingState({ error, onRetry }: { error: string; onRetry: () => void }) {
  return (
    <div className="flex min-h-screen items-center justify-center bg-background">
      {error ? (
        <div className="w-full max-w-sm rounded-xl border border-border bg-card p-5 text-center shadow-sm">
          <p className="text-sm font-medium">控制台数据加载失败</p>
          <p className="mt-2 text-sm text-muted-foreground">{error}</p>
          <button
            type="button"
            onClick={onRetry}
            className="mt-4 inline-flex h-9 items-center justify-center rounded-md border border-border bg-background px-3 text-sm font-medium shadow-sm hover:bg-muted/70"
          >
            重试
          </button>
        </div>
      ) : (
        <div className="flex items-center gap-2 text-sm text-muted-foreground">
          <Loader2 className="h-4 w-4 animate-spin" />
          正在加载控制台...
        </div>
      )}
    </div>
  );
}
