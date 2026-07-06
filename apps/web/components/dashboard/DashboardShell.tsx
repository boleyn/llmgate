import type { ReactNode } from 'react';
import { SidebarProvider } from '@/components/ui/sidebar';
import { DashboardSidebar } from './dashboard-sidebar';
import { TopBar } from './top-bar';
import type { Section, Summary } from './types';

export const sectionMeta: Record<Section, { title: string; description: string }> = {
  overview: { title: '模型网关控制台', description: '统一管理 OpenAI 兼容调用、配额和用量。' },
  keys: { title: 'API Key 管理', description: '创建和查看用于 Bearer 鉴权的网关密钥。' },
  models: { title: '模型目录', description: '同步上游模型并管理 OpenAI 兼容模型列表。' },
  usage: { title: '用量分析', description: '查看请求趋势、Token 消耗和模型调用分布。' },
  admin: { title: '管理员控制台', description: '查看用户配额、状态和全局用量概览。' }
};

const sectionMenuLabels: Record<Section, string> = {
  overview: '控制台',
  keys: 'API Keys',
  models: '模型用量',
  usage: '调用活动',
  admin: '管理设置'
};

export function DashboardShell({
  activeSection,
  children,
  isAdmin,
  loading,
  summary,
  user,
  onLogout,
  onRefresh,
  onSectionChange
}: {
  activeSection: Section;
  children: ReactNode;
  isAdmin: boolean;
  loading: boolean;
  summary: Summary;
  user: Summary['user'];
  onLogout: () => void;
  onRefresh: () => void;
  onSectionChange: (section: Section) => void;
}) {
  const currentSection = sectionMeta[activeSection];
  const showPageHeader = activeSection !== 'overview';

  return (
    <SidebarProvider>
      <DashboardSidebar
        activeSection={activeSection}
        isAdmin={isAdmin}
        summary={summary}
        user={user}
        onLogout={onLogout}
        onSectionChange={onSectionChange}
      />
      <div className="flex min-w-0 flex-1 flex-col">
        <TopBar currentLabel={sectionMenuLabels[activeSection]} loading={loading} onRefresh={onRefresh} />
        <main className="relative w-full flex-1 overflow-x-hidden bg-background px-4 pb-6 pt-5 md:p-5 lg:p-6">
          <div className="flex w-full flex-col gap-5">
            {showPageHeader && (
              <div>
                <h1 className="text-3xl font-bold tracking-tight">{currentSection.title}</h1>
                <p className="mt-2 text-sm text-muted-foreground">{currentSection.description}</p>
              </div>
            )}
            {children}
          </div>
        </main>
      </div>
    </SidebarProvider>
  );
}
