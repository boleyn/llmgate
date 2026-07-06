import crypto from 'node:crypto';
import type { ChatUsage } from '@llm-gate/global';
import { env } from '../env';

export const API_KEY_PREFIX = 'llmg';
const encryptionAlgorithm = 'aes-256-gcm';

const getEncryptionKey = () =>
  crypto
    .createHash('sha256')
    .update(env.API_KEY_ENCRYPTION_SECRET ?? env.API_KEY_PEPPER)
    .digest();

export const generateApiKey = (): { key: string; prefix: string; hash: string } => {
  const secret = crypto.randomBytes(28).toString('base64url');
  const key = `${API_KEY_PREFIX}_${secret}`;
  return {
    key,
    prefix: key.slice(0, 14),
    hash: hashApiKey(key)
  };
};

export const hashApiKey = (apiKey: string): string =>
  crypto.createHmac('sha256', env.API_KEY_PEPPER).update(apiKey).digest('hex');

export const encryptApiKey = (apiKey: string): string => {
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv(encryptionAlgorithm, getEncryptionKey(), iv);
  const encrypted = Buffer.concat([cipher.update(apiKey, 'utf8'), cipher.final()]);
  const tag = cipher.getAuthTag();
  return [iv, tag, encrypted].map((part) => part.toString('base64url')).join('.');
};

export const decryptApiKey = (encryptedKey: string): string => {
  const [ivValue, tagValue, encryptedValue] = encryptedKey.split('.');
  if (!ivValue || !tagValue || !encryptedValue) throw new Error('Invalid encrypted API key');

  const decipher = crypto.createDecipheriv(encryptionAlgorithm, getEncryptionKey(), Buffer.from(ivValue, 'base64url'));
  decipher.setAuthTag(Buffer.from(tagValue, 'base64url'));
  return Buffer.concat([
    decipher.update(Buffer.from(encryptedValue, 'base64url')),
    decipher.final()
  ]).toString('utf8');
};

export const parseBearerToken = (authorization: string | null): string | null => {
  if (!authorization) return null;
  const [scheme, token] = authorization.trim().split(/\s+/);
  if (scheme?.toLowerCase() !== 'bearer' || !token) return null;
  return token;
};

export const normalizeUsageLimit = (value: number | null | undefined): number | undefined =>
  typeof value === 'number' && Number.isFinite(value) ? value : undefined;

export const usageFromChatUsage = (usage?: ChatUsage) => ({
  totalTokens: usage?.total_tokens ?? 0,
  promptTokens: usage?.prompt_tokens ?? 0,
  completionTokens: usage?.completion_tokens ?? 0
});
