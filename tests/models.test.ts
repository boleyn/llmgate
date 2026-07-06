import { beforeEach, describe, expect, it, vi } from 'vitest';
import { normalizeModels } from '@llm-gate/global';
import {
  clearAdminModelsCache,
  clearGatewayModelsCache,
  getGatewayModels,
  listAdminModels,
  setAdminModelStatus
} from '@llm-gate/service/gateway/models';

describe('model normalization', () => {
  beforeEach(() => {
    clearAdminModelsCache();
    clearGatewayModelsCache();
    vi.unstubAllGlobals();
  });

  it('returns OpenAI-compatible model list objects', () => {
    expect(normalizeModels([{ id: 'gpt-5.3-codex' }])).toEqual({
      object: 'list',
      data: [
        {
          id: 'gpt-5.3-codex',
          object: 'model',
          created: 0,
          owned_by: 'llm-gate'
        }
      ]
    });
  });

  it('virtually paginates and searches default gateway models', async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        data: [
          ...Array.from({ length: 13 }, (_, index) => ({
            id: `deepseek-v3.${index + 1}`,
            owned_by: 'default-gateway',
            provider: 'deepseek'
          })),
          { id: 'qwen-plus', owned_by: 'default-gateway', provider: 'qwen' },
        ]
      })
    });
    vi.stubGlobal('fetch', fetchMock);

    const firstPage = await listAdminModels({ current: 1, size: 12, keyword: 'deepseek' });
    expect(firstPage).toMatchObject({
      total: 13,
      current: 1,
      size: 12
    });
    expect(firstPage.records).toHaveLength(12);
    expect(firstPage.records[0]).toMatchObject({
      id: 'deepseek-v3.1',
      name: 'deepseek-v3.1',
      provider: 'deepseek',
      ownedBy: 'default-gateway'
    });

    await expect(listAdminModels({ current: 2, size: 12, keyword: 'deepseek' })).resolves.toMatchObject({
      records: [{ id: 'deepseek-v3.13' }],
      total: 13,
      current: 2,
      size: 12
    });
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('filters disabled models from the public v1 model list', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        ok: true,
        json: async () => ({
          data: [{ id: 'visible-model' }, { id: 'hidden-model' }]
        })
      })
    );

    await setAdminModelStatus('hidden-model', 'disabled');

    await expect(getGatewayModels()).resolves.toEqual({
      object: 'list',
      data: [
        {
          id: 'visible-model',
          object: 'model',
          created: 0,
          owned_by: 'llm-gate'
        }
      ]
    });

    await expect(listAdminModels({ keyword: 'hidden-model' })).resolves.toMatchObject({
      records: [{ id: 'hidden-model', status: 'disabled' }],
      total: 1
    });
  });
});
