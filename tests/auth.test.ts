import { describe, expect, it } from 'vitest';
import { decryptApiKey, encryptApiKey, hashApiKey, parseBearerToken } from '@llm-gate/service/auth/api-key';
import { createUserApiKey, deleteUserApiKey, listUserApiKeys, loginWithPassword } from '@llm-gate/service/dashboard/summary';
import { getStore } from '@llm-gate/service/db/store';
import { authenticateGatewayRequest, GatewayAuthError } from '@llm-gate/service/gateway/authenticate';

const adminSession = { userId: 'user_admin', account: 'admin', role: 'admin' as const };

describe('api key auth helpers', () => {
  it('keeps the default admin password login working', async () => {
    await expect(loginWithPassword('admin', 'admin123')).resolves.toMatchObject({
      user: { account: 'admin', role: 'admin' }
    });
  });

  it('parses bearer tokens', () => {
    expect(parseBearerToken('Bearer llmg_test')).toBe('llmg_test');
    expect(parseBearerToken('bearer llmg_test')).toBe('llmg_test');
    expect(parseBearerToken('Basic nope')).toBeNull();
    expect(parseBearerToken(null)).toBeNull();
  });

  it('hashes API keys deterministically without returning the raw value', () => {
    const hash = hashApiKey('llmg_secret');
    expect(hash).toBe(hashApiKey('llmg_secret'));
    expect(hash).not.toContain('llmg_secret');
  });

  it('encrypts API keys for later reveal without storing the raw value', () => {
    const encrypted = encryptApiKey('llmg_repeatable_secret');
    expect(encrypted).not.toContain('llmg_repeatable_secret');
    expect(decryptApiKey(encrypted)).toBe('llmg_repeatable_secret');
  });

  it('rejects an API key after its usage limit is reached', async () => {
    const created = await createUserApiKey(adminSession, { name: 'Limited test key', usageLimit: 1 });

    await expect(authenticateGatewayRequest(`Bearer ${created.key}`)).resolves.toMatchObject({
      apiKey: { id: created.id }
    });

    await getStore().incrementApiKeyUsage(created.id, {
      usedCount: 1,
      totalTokens: 9,
      promptTokens: 4,
      completionTokens: 5,
      lastUsedAt: new Date()
    });

    await expect(authenticateGatewayRequest(`Bearer ${created.key}`)).rejects.toMatchObject<GatewayAuthError>({
      status: 429,
      code: 'quota_exceeded'
    });
  });

  it('does not include a default dev API key in the dashboard list', async () => {
    const keys = await listUserApiKeys(adminSession);
    expect(keys.some((key) => key.prefix.includes('llmg_dev_local'))).toBe(false);
  });

  it('deletes only the selected API key', async () => {
    const first = await createUserApiKey(adminSession, { name: 'Delete target' });
    const second = await createUserApiKey(adminSession, { name: 'Keep target' });

    await deleteUserApiKey(adminSession, first.id);
    const keys = await listUserApiKeys(adminSession);

    expect(keys.some((key) => key.id === first.id)).toBe(false);
    expect(keys.some((key) => key.id === second.id)).toBe(true);
  });

  it('treats deleting an already-missing API key as idempotent', async () => {
    await expect(deleteUserApiKey(adminSession, 'key_missing_for_test')).resolves.toEqual({
      id: 'key_missing_for_test',
      deleted: false
    });
  });
});
