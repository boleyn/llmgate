import type { ChatCompletionResponse, ChatUsage } from '@llm-gate/global';
import { env } from '../env';
import { getStore } from '../db/store';
import { authenticateGatewayRequest, gatewayErrorResponse } from './authenticate';
import { assertQuotaAvailable } from '../quota/daily';

const getTokenUsage = (usage?: ChatUsage) => ({
  totalTokens: usage?.total_tokens ?? 0,
  promptTokens: usage?.prompt_tokens ?? 0,
  completionTokens: usage?.completion_tokens ?? 0
});

export const proxyChatCompletion = async (request: Request): Promise<Response> => {
  const startedAt = Date.now();
  let body: Record<string, unknown>;

  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return Response.json(
      { error: { message: 'Invalid JSON body', type: 'invalid_request_error', code: 'invalid_json' } },
      { status: 400 }
    );
  }

  try {
    const model = typeof body.model === 'string' ? body.model : '';
    if (!model) {
      return Response.json(
        { error: { message: 'model is required', type: 'invalid_request_error', code: 'missing_model' } },
        { status: 400 }
      );
    }

    const { user, apiKey } = await authenticateGatewayRequest(request.headers.get('authorization'));
    const { date } = await assertQuotaAvailable({ userId: user.id, model });

    const upstream = await fetch(`${env.UPSTREAM_BASE_URL}/v1/chat/completions`, {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        accept: 'application/json'
      },
      body: JSON.stringify(body)
    });

    const text = await upstream.text();
    let payload: ChatCompletionResponse | Record<string, unknown>;
    try {
      payload = JSON.parse(text) as ChatCompletionResponse;
    } catch {
      payload = { error: { message: text || 'Upstream returned non-JSON response' } };
    }

    if (!upstream.ok) {
      await getStore().createUsageEvent({
        userId: user.id,
        apiKeyId: apiKey.id,
        model,
        totalTokens: 0,
        promptTokens: 0,
        completionTokens: 0,
        httpStatus: upstream.status,
        latencyMs: Date.now() - startedAt,
        status: 'upstream_error'
      });
      return Response.json(payload, { status: upstream.status });
    }

    const response = payload as ChatCompletionResponse;
    const usage = getTokenUsage(response.usage);
    const status = response.usage ? 'success' : 'usage_missing';

    await getStore().createUsageEvent({
      userId: user.id,
      apiKeyId: apiKey.id,
      model: response.model ?? model,
      channel: typeof response.channel === 'string' ? response.channel : undefined,
      ...usage,
      httpStatus: upstream.status,
      latencyMs: Date.now() - startedAt,
      upstreamRequestId: response.id,
      status
    });

    await getStore().incrementUsageDaily({
      userId: user.id,
      apiKeyId: apiKey.id,
      model: response.model ?? model,
      channel: typeof response.channel === 'string' ? response.channel : undefined,
      ...usage,
      httpStatus: upstream.status,
      latencyMs: Date.now() - startedAt,
      upstreamRequestId: response.id,
      status,
      date
    });

    await getStore().incrementApiKeyUsage(apiKey.id, {
      usedCount: 1,
      ...usage,
      lastUsedAt: new Date()
    });

    return Response.json(response, { status: upstream.status });
  } catch (error) {
    return gatewayErrorResponse(error);
  }
};
