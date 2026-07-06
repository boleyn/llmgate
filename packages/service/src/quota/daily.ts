import type { QuotaRecord, UsageDailyRecord } from '@llm-gate/global';
import { getStore } from '../db/store';

export const todayKey = (timeZone = 'Asia/Shanghai', date = new Date()): string => {
  const formatter = new Intl.DateTimeFormat('en-CA', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit'
  });
  return formatter.format(date);
};

export const sumDailyUsage = (rows: UsageDailyRecord[]) =>
  rows.reduce(
    (acc, row) => ({
      totalTokens: acc.totalTokens + row.totalTokens,
      promptTokens: acc.promptTokens + row.promptTokens,
      completionTokens: acc.completionTokens + row.completionTokens,
      requestCount: acc.requestCount + row.requestCount
    }),
    { totalTokens: 0, promptTokens: 0, completionTokens: 0, requestCount: 0 }
  );

export const getDefaultQuota = (userId: string): QuotaRecord => ({
  id: `quota_${userId}`,
  userId,
  dailyTokenLimit: 100000,
  dailyRequestLimit: 1000,
  modelAllowlist: []
});

export const assertQuotaAvailable = async (params: {
  userId: string;
  model: string;
}): Promise<{ quota: QuotaRecord; date: string; used: ReturnType<typeof sumDailyUsage> }> => {
  const store = getStore();
  const quota = (await store.getQuotaByUserId(params.userId)) ?? getDefaultQuota(params.userId);

  if (quota.modelAllowlist.length > 0 && !quota.modelAllowlist.includes(params.model)) {
    throw Object.assign(new Error('Model is not allowed for this user'), {
      status: 403,
      type: 'permission_error',
      code: 'model_not_allowed'
    });
  }

  const date = todayKey();
  const used = sumDailyUsage(await store.getUsageDaily({ userId: params.userId, date }));

  if (used.requestCount >= quota.dailyRequestLimit) {
    throw Object.assign(new Error('Daily request quota exceeded'), {
      status: 429,
      type: 'rate_limit_error',
      code: 'quota_exceeded'
    });
  }

  if (used.totalTokens >= quota.dailyTokenLimit) {
    throw Object.assign(new Error('Daily token quota exceeded'), {
      status: 429,
      type: 'rate_limit_error',
      code: 'quota_exceeded'
    });
  }

  return { quota, date, used };
};
