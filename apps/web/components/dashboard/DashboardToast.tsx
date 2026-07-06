import { AlertCircle, CheckCircle2 } from 'lucide-react';
import { cn } from './ui';

export type DashboardToastState = {
  id: number;
  message: string;
  tone: 'success' | 'error';
};

export function DashboardToast({ toast }: { toast: DashboardToastState | null }) {
  if (!toast) return null;

  const isSuccess = toast.tone === 'success';

  return (
    <div className="fixed right-5 top-5 z-50 w-[360px] max-w-[calc(100vw-32px)]">
      <div
        key={toast.id}
        className={cn(
          'flex items-start gap-3 rounded-xl border bg-card px-4 py-3 text-sm text-card-foreground shadow-xl',
          isSuccess ? 'border-emerald-500/25' : 'border-red-500/25'
        )}
      >
        <div
          className={cn(
            'mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg',
            isSuccess ? 'bg-emerald-500/10 text-emerald-600' : 'bg-red-500/10 text-red-600'
          )}
        >
          {isSuccess ? <CheckCircle2 className="h-4 w-4" /> : <AlertCircle className="h-4 w-4" />}
        </div>
        <div className="min-w-0">
          <p className="font-medium">{isSuccess ? '操作成功' : '需要手动处理'}</p>
          <p className="mt-1 text-muted-foreground">{toast.message}</p>
        </div>
      </div>
    </div>
  );
}
