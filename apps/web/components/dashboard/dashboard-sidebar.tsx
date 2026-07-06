import {
  Activity,
  BarChart3,
  Bot,
  ChartColumnBig,
  Gauge,
  Key,
  KeyRound,
  Settings,
  Shield
} from 'lucide-react';
import type { ReactNode } from 'react';
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupLabel,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  useSidebar
} from '@/components/ui/sidebar';
import { SidebarBrand, SidebarQuotaSummary, SidebarUserFooter } from './sidebar-widgets';
import type { Section, Summary } from './types';

const gatewayNav: Array<{ key: Section; label: string; icon: ReactNode; adminOnly?: boolean }> = [
  { key: 'overview', label: '控制台', icon: <Gauge className="h-4 w-4" /> },
  { key: 'usage', label: '调用活动', icon: <Activity className="h-4 w-4" /> },
  { key: 'models', label: '模型用量', icon: <ChartColumnBig className="h-4 w-4" /> },
  { key: 'keys', label: 'API Keys', icon: <Key className="h-4 w-4" /> },
  { key: 'admin', label: '管理设置', icon: <Settings className="h-4 w-4" />, adminOnly: true }
];

const opsNav = [
  { label: '上游密钥', icon: <KeyRound className="h-4 w-4" /> },
  { label: '用量统计', icon: <BarChart3 className="h-4 w-4" /> },
  { label: '风控审计', icon: <Shield className="h-4 w-4" /> },
  { label: '自定义模型', icon: <Bot className="h-4 w-4" /> }
];

export function DashboardSidebar({
  activeSection,
  isAdmin,
  summary,
  user,
  onLogout,
  onSectionChange
}: {
  activeSection: Section;
  isAdmin: boolean;
  summary: Summary;
  user: Summary['user'];
  onLogout: () => void;
  onSectionChange: (section: Section) => void;
}) {
  return (
    <Sidebar>
      <SidebarBrand />
      <SidebarContent className="px-4 py-0">
        <GatewayNav activeSection={activeSection} isAdmin={isAdmin} onSectionChange={onSectionChange} />
        <OpsNav />
      </SidebarContent>
      <SidebarFooter className="mt-auto border-t-0 px-0 pb-0">
        <SidebarQuotaSummary summary={summary} />
        <SidebarUserFooter user={user} onLogout={onLogout} />
      </SidebarFooter>
    </Sidebar>
  );
}

function GatewayNav({
  activeSection,
  isAdmin,
  onSectionChange
}: {
  activeSection: Section;
  isAdmin: boolean;
  onSectionChange: (section: Section) => void;
}) {
  const { closeMobile, collapsed } = useSidebar();

  return (
    <SidebarGroup>
      <SidebarGroupLabel>网关</SidebarGroupLabel>
      <SidebarMenu>
        {gatewayNav
          .filter((item) => (item.adminOnly ? isAdmin : true))
          .map((item) => (
            <SidebarMenuItem key={item.key}>
              <SidebarMenuButton
                isActive={activeSection === item.key}
                title={collapsed ? item.label : undefined}
                onClick={() => {
                  onSectionChange(item.key);
                  closeMobile();
                }}
              >
                {item.icon}
                {!collapsed && <span>{item.label}</span>}
              </SidebarMenuButton>
              {!collapsed && item.key === 'admin' && activeSection === 'admin' && (
                <div className="ml-7 mt-1 border-l border-border pl-3 text-sm">
                  <button type="button" className="block h-8 rounded-md px-2 text-foreground hover:bg-muted">
                    偏好设置
                  </button>
                </div>
              )}
            </SidebarMenuItem>
          ))}
      </SidebarMenu>
    </SidebarGroup>
  );
}

function OpsNav() {
  const { collapsed } = useSidebar();
  if (collapsed) return null;

  return (
    <SidebarGroup>
      <SidebarGroupLabel>运维</SidebarGroupLabel>
      <SidebarMenu>
        {opsNav.map((item) => (
          <SidebarMenuItem key={item.label}>
            <SidebarMenuButton>
              {item.icon}
              <span>{item.label}</span>
            </SidebarMenuButton>
          </SidebarMenuItem>
        ))}
      </SidebarMenu>
    </SidebarGroup>
  );
}
