import { describe, expect, it } from 'vitest';
import { sumDailyUsage, todayKey } from '@llm-gate/service/quota/daily';

describe('daily quota helpers', () => {
  it('formats the day using the configured timezone', () => {
    expect(todayKey('Asia/Shanghai', new Date('2026-06-22T18:00:00.000Z'))).toBe('2026-06-23');
  });

  it('sums daily usage rows', () => {
    expect(
      sumDailyUsage([
        {
          id: 'a',
          date: '2026-06-23',
          userId: 'u',
          model: 'm1',
          totalTokens: 10,
          promptTokens: 4,
          completionTokens: 6,
          requestCount: 1
        },
        {
          id: 'b',
          date: '2026-06-23',
          userId: 'u',
          model: 'm2',
          totalTokens: 7,
          promptTokens: 3,
          completionTokens: 4,
          requestCount: 2
        }
      ])
    ).toEqual({ totalTokens: 17, promptTokens: 7, completionTokens: 10, requestCount: 3 });
  });
});
