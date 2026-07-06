'use client';

import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { CopyFallbackDialog } from './dashboard/CopyFallbackDialog';
import { DashboardToast } from './dashboard/DashboardToast';
import { DashboardLoadingState } from './dashboard/LoadingState';
import { DashboardShell } from './dashboard/DashboardShell';
import { AdminSection } from './dashboard/sections/AdminSection';
import { KeysSection } from './dashboard/sections/KeysSection';
import { ModelsSection } from './dashboard/sections/ModelsSection';
import { OverviewSection } from './dashboard/sections/OverviewSection';
import { UsageSection } from './dashboard/sections/UsageSection';
import { useDashboardData } from './dashboard/useDashboardData';
import type { Section } from './dashboard/types';

const sections: Section[] = ['overview', 'keys', 'models', 'usage', 'admin'];
const sectionStorageKey = 'llm-gate:dashboard-section';

const isSection = (value: string | null): value is Section => Boolean(value && sections.includes(value as Section));

const getInitialSection = (): Section => {
  if (typeof window === 'undefined') return 'overview';
  const urlSection = new URLSearchParams(window.location.search).get('section');
  if (isSection(urlSection)) return urlSection;
  const storedSection = window.localStorage.getItem(sectionStorageKey);
  return isSection(storedSection) ? storedSection : 'overview';
};

export function DashboardClient() {
  const router = useRouter();
  const [activeSection, setActiveSection] = useState<Section>(getInitialSection);
  const [apiKeySearch, setApiKeySearch] = useState('');
  const [modelRefreshSignal, setModelRefreshSignal] = useState(0);
  const [modelLoading, setModelLoading] = useState(false);
  const {
    summary,
    adminUsers,
    toast,
    copyFallbackValue,
    setCopyFallbackValue,
    copiedValue,
    loading,
    loadError,
    tokenPct,
    requestPct,
    trendData,
    modelDistribution,
    requestLogs,
    hasRealUsage,
    load,
    refresh,
    createKey,
    revealKey,
    updateKey,
    updateKeyStatus,
    deleteKey,
    copy
  } = useDashboardData();

  const logout = async () => {
    await fetch('/api/internal/logout', { method: 'POST' });
    router.push('/login');
  };

  const persistSection = (section: Section) => {
    setActiveSection(section);
    window.localStorage.setItem(sectionStorageKey, section);
    const url = new URL(window.location.href);
    url.searchParams.set('section', section);
    window.history.replaceState(null, '', url);
  };

  useEffect(() => {
    const syncFromHistory = () => {
      const section = new URLSearchParams(window.location.search).get('section');
      if (isSection(section)) {
        setActiveSection(section);
        window.localStorage.setItem(sectionStorageKey, section);
      }
    };
    window.addEventListener('popstate', syncFromHistory);
    return () => window.removeEventListener('popstate', syncFromHistory);
  }, []);

  useEffect(() => {
    if (summary && activeSection === 'admin' && summary.user.role !== 'admin') {
      persistSection('overview');
    }
  }, [activeSection, summary]);

  if (!summary) {
    return <DashboardLoadingState error={loadError} onRetry={() => void load()} />;
  }

  const baseUrl = typeof window !== 'undefined' ? `${window.location.origin}/v1` : '/v1';
  const isAdmin = summary.user.role === 'admin';
  const filteredApiKeys = summary.apiKeys.filter((apiKey) => {
    const query = apiKeySearch.trim().toLowerCase();
    if (!query) return true;
    const statusText = apiKey.status === 'active' ? '启用' : '禁用';
    return [apiKey.name, apiKey.prefix, apiKey.status, statusText].some((value) => value.toLowerCase().includes(query));
  });

  const copyValue = async (value: string) => {
    await copy(value);
  };

  const refreshCurrentSection = () => {
    if (activeSection === 'models') {
      setModelRefreshSignal((value) => value + 1);
      return;
    }
    void refresh();
  };

  return (
    <>
      <DashboardShell
        activeSection={activeSection}
        isAdmin={isAdmin}
        loading={activeSection === 'models' ? modelLoading : loading}
        summary={summary}
        user={summary.user}
        onLogout={() => void logout()}
        onRefresh={refreshCurrentSection}
        onSectionChange={persistSection}
      >
        {activeSection === 'overview' && (
          <OverviewSection
            baseUrl={baseUrl}
            copied={copiedValue === baseUrl}
            modelDistribution={modelDistribution}
            summary={summary}
            trendData={trendData}
            onCopy={(value) => void copyValue(value)}
          />
        )}

        {activeSection === 'keys' && (
          <KeysSection
            apiKeySearch={apiKeySearch}
            copiedValue={copiedValue}
            rows={filteredApiKeys}
            onCopy={(value) => void copyValue(value)}
            onCreate={createKey}
            onDelete={deleteKey}
            onReveal={revealKey}
            onSearchChange={setApiKeySearch}
            onStatusChange={updateKeyStatus}
            onUpdate={updateKey}
          />
        )}

        {activeSection === 'models' && (
          <ModelsSection isAdmin={isAdmin} refreshSignal={modelRefreshSignal} onLoadingChange={setModelLoading} />
        )}

        {activeSection === 'usage' && (
          <UsageSection
            hasRealUsage={hasRealUsage}
            modelDistribution={modelDistribution}
            requestLogs={requestLogs}
            trendData={trendData}
          />
        )}

        {activeSection === 'admin' && isAdmin && (
          <AdminSection requestPct={requestPct} summary={summary} tokenPct={tokenPct} users={adminUsers} />
        )}
      </DashboardShell>
      <DashboardToast toast={toast} />
      <CopyFallbackDialog value={copyFallbackValue} onClose={() => setCopyFallbackValue('')} />
    </>
  );
}
