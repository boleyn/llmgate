import crypto from 'node:crypto';
import type { UserRole } from '@llm-gate/global';
import { env } from '../env';

export interface SessionPayload {
  userId: string;
  account: string;
  role: UserRole;
  exp: number;
}

const encode = (value: unknown): string => Buffer.from(JSON.stringify(value)).toString('base64url');
const decode = <T>(value: string): T => JSON.parse(Buffer.from(value, 'base64url').toString('utf8')) as T;

const sign = (payload: string): string =>
  crypto.createHmac('sha256', env.SESSION_SECRET).update(payload).digest('base64url');

export const createSessionToken = (
  payload: Omit<SessionPayload, 'exp'>,
  ttlSeconds = 60 * 60 * 24 * 7
): string => {
  const body = encode({ ...payload, exp: Math.floor(Date.now() / 1000) + ttlSeconds });
  return `${body}.${sign(body)}`;
};

export const verifySessionToken = (token?: string): SessionPayload | null => {
  if (!token) return null;
  const [body, signature] = token.split('.');
  if (!body || !signature || sign(body) !== signature) return null;

  const payload = decode<SessionPayload>(body);
  if (payload.exp < Math.floor(Date.now() / 1000)) return null;
  return payload;
};
