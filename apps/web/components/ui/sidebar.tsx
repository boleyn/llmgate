'use client';

import { PanelLeftIcon } from 'lucide-react';
import type { ButtonHTMLAttributes, ComponentProps, ReactNode } from 'react';
import { createContext, useCallback, useContext, useMemo, useState } from 'react';
import { cn } from '@/components/dashboard/ui';

interface SidebarContextValue {
  collapsed: boolean;
  mobileOpen: boolean;
  closeMobile: () => void;
  setMobileOpen: (open: boolean) => void;
  toggleSidebar: () => void;
}

const SidebarContext = createContext<SidebarContextValue | null>(null);

export function useSidebar() {
  const context = useContext(SidebarContext);
  if (!context) {
    throw new Error('useSidebar must be used within a SidebarProvider.');
  }
  return context;
}

export function SidebarProvider({ children, className, ...props }: ComponentProps<'div'>) {
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const closeMobile = useCallback(() => setMobileOpen(false), []);
  const toggleSidebar = useCallback(() => setCollapsed((value) => !value), []);
  const value = useMemo(
    () => ({ collapsed, mobileOpen, closeMobile, setMobileOpen, toggleSidebar }),
    [collapsed, mobileOpen, closeMobile, toggleSidebar]
  );

  return (
    <SidebarContext.Provider value={value}>
      <div className={cn('flex min-h-screen w-full bg-background text-foreground', className)} {...props}>
        {children}
      </div>
    </SidebarContext.Provider>
  );
}

export function Sidebar({ children, className, ...props }: ComponentProps<'aside'>) {
  const { collapsed, mobileOpen, closeMobile } = useSidebar();

  return (
    <>
      {mobileOpen && (
        <button
          type="button"
          aria-label="关闭菜单"
          className="fixed inset-0 z-40 bg-black/30 md:hidden"
          onClick={closeMobile}
        />
      )}
      <aside
        className={cn(
          'fixed inset-y-0 left-0 z-50 flex w-72 flex-col border-r border-border bg-background transition-[transform,width] duration-200 md:sticky md:z-20 md:h-screen md:w-[13.5rem] md:translate-x-0',
          collapsed && 'md:w-14',
          mobileOpen ? 'translate-x-0' : '-translate-x-full',
          className
        )}
        {...props}
      >
        {children}
      </aside>
    </>
  );
}

export function SidebarInset({ className, ...props }: ComponentProps<'main'>) {
  return (
    <main
      className={cn('flex min-w-0 flex-1 flex-col bg-background', className)}
      {...props}
    />
  );
}

export function SidebarHeader({ className, ...props }: ComponentProps<'div'>) {
  return <div className={cn('flex flex-col gap-3 px-0 pb-4 pt-4', className)} {...props} />;
}

export function SidebarContent({ className, ...props }: ComponentProps<'div'>) {
  return <div className={cn('flex-1 overflow-y-auto p-2', className)} {...props} />;
}

export function SidebarFooter({ className, ...props }: ComponentProps<'div'>) {
  return <div className={cn('border-t border-border/60 p-2', className)} {...props} />;
}

export function SidebarGroup({ className, ...props }: ComponentProps<'div'>) {
  return <div className={cn('mb-5', className)} {...props} />;
}

export function SidebarGroupLabel({ children, className, ...props }: ComponentProps<'div'>) {
  const { collapsed } = useSidebar();
  if (collapsed) return null;
  return (
    <div className={cn('px-0 py-2 text-xs font-medium leading-none text-muted-foreground', className)} {...props}>
      {children}
    </div>
  );
}

export function SidebarMenu({ className, ...props }: ComponentProps<'div'>) {
  return <div className={cn('space-y-1', className)} {...props} />;
}

export function SidebarMenuItem({ className, ...props }: ComponentProps<'div'>) {
  return <div className={className} {...props} />;
}

export function SidebarMenuButton({
  children,
  className,
  isActive,
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & {
  children: ReactNode;
  isActive?: boolean;
}) {
  const { collapsed } = useSidebar();

  return (
    <button
      type="button"
      className={cn(
        'group relative flex h-9 w-full items-center overflow-hidden rounded-md text-sm transition-all duration-200 active:scale-[0.985]',
        '[&_svg]:transition-transform [&_svg]:duration-200 hover:[&_svg]:translate-x-0.5 active:[&_svg]:scale-90',
        collapsed ? 'justify-center px-0' : 'gap-2 px-3',
        isActive
          ? 'bg-muted font-medium text-foreground'
          : 'text-foreground/80 hover:bg-muted/70 hover:text-foreground',
        className
      )}
      {...props}
    >
      {children}
    </button>
  );
}

export function SidebarTrigger({ className, onClick, ...props }: ButtonHTMLAttributes<HTMLButtonElement>) {
  const { toggleSidebar } = useSidebar();

  return (
    <button
      type="button"
      aria-label="切换侧边栏"
      onClick={(event) => {
        onClick?.(event);
        toggleSidebar();
      }}
      className={cn('inline-flex h-8 w-8 items-center justify-center rounded-md text-muted-foreground hover:bg-muted hover:text-foreground', className)}
      {...props}
    >
      <PanelLeftIcon className="h-4 w-4" />
    </button>
  );
}
