import { openAIError } from '@llm-gate/global';
import { hashApiKey, parseBearerToken } from '../auth/api-key';
import { getStore } from '../db/store';

export class GatewayAuthError extends Error {
  constructor(
    message: string,
    readonly status: number,
    readonly type: string,
    readonly code: string
  ) {
    super(message);
  }
}

export const gatewayErrorResponse = (error: unknown) => {
  if (error instanceof GatewayAuthError) {
    return Response.json(openAIError(error.message, error.type, error.code), { status: error.status });
  }

  const shaped = error as { status?: number; type?: string; code?: string; message?: string };
  return Response.json(
    openAIError(
      shaped.message ?? 'Gateway request failed',
      shaped.type ?? 'api_error',
      shaped.code ?? 'gateway_error'
    ),
    { status: shaped.status ?? 500 }
  );
};

export const authenticateGatewayRequest = async (authorization: string | null) => {
  const token = parseBearerToken(authorization);
  if (!token) {
    throw new GatewayAuthError('Missing Bearer API key', 401, 'authentication_error', 'missing_api_key');
  }

  const store = getStore();
  const apiKey = await store.getApiKeyByHash(hashApiKey(token));
  if (!apiKey || apiKey.status !== 'active') {
    throw new GatewayAuthError('Invalid API key', 401, 'authentication_error', 'invalid_api_key');
  }

  if (apiKey.expiresAt && apiKey.expiresAt.getTime() < Date.now()) {
    throw new GatewayAuthError('API key expired', 401, 'authentication_error', 'api_key_expired');
  }

  if (apiKey.usageLimit !== undefined && apiKey.usedCount >= apiKey.usageLimit) {
    throw new GatewayAuthError('API key usage limit exceeded', 429, 'rate_limit_error', 'quota_exceeded');
  }

  const user = await store.getUserById(apiKey.userId);
  if (!user || user.status !== 'active') {
    throw new GatewayAuthError('User is disabled', 403, 'permission_error', 'user_disabled');
  }

  return { apiKey, user };
};
