import type { RefObject } from 'react';
import type { ReactNode } from 'react';

export function DashboardDialog({
  children,
  description,
  dialogRef,
  footer,
  title,
  widthClass = 'w-[380px]'
}: {
  children: ReactNode;
  description?: string;
  dialogRef: RefObject<HTMLDialogElement | null>;
  footer?: ReactNode;
  title: string;
  widthClass?: string;
}) {
  return (
    <dialog
      ref={dialogRef}
      className={`${widthClass} m-auto max-w-[calc(100vw-32px)] rounded-xl border border-border bg-card p-0 text-card-foreground shadow-2xl backdrop:bg-black/35`}
    >
      <div className="flex gap-3 border-b border-border/60 px-5 py-4">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-muted">
          <img src="/logo.png" alt="" className="h-8 w-8 object-contain" />
        </div>
        <div className="min-w-0">
          <h2 className="text-base font-semibold">{title}</h2>
          {description && <p className="mt-1 text-sm leading-6 text-muted-foreground">{description}</p>}
        </div>
      </div>
      {children}
      {footer && <div className="flex justify-end gap-2 px-5 py-4">{footer}</div>}
    </dialog>
  );
}

export function ConfirmDialog({
  cancelText = '取消',
  confirmText = '确认',
  description,
  dialogRef,
  onConfirm,
  title
}: {
  cancelText?: string;
  confirmText?: string;
  description: string;
  dialogRef: RefObject<HTMLDialogElement | null>;
  onConfirm: () => void;
  title: string;
}) {
  return (
    <DashboardDialog
      dialogRef={dialogRef}
      title={title}
      description={description}
      footer={
        <>
        <button
          type="button"
          onClick={() => dialogRef.current?.close()}
          className="inline-flex h-9 items-center justify-center rounded-md border border-border bg-background px-3 text-sm font-medium shadow-sm hover:bg-muted/70"
        >
          {cancelText}
        </button>
        <button
          type="button"
          onClick={onConfirm}
          className="inline-flex h-9 items-center justify-center rounded-md bg-primary px-3 text-sm font-medium text-primary-foreground shadow-sm hover:bg-primary/90"
        >
          {confirmText}
        </button>
        </>
      }
    >
      <span className="sr-only">{title}</span>
    </DashboardDialog>
  );
}
