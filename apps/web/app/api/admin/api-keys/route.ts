import { z } from 'zod';
import { createUserApiKey, listUserApiKeys } from '@llm-gate/service/dashboard/summary';
import { jsonError, jsonOk } from '@/lib/http';
import { getServerSession } from '@/lib/session';

const createSchema = z.object({
  name: z.string().trim().min(1).max(64),
  usageLimit: z.number().int().positive().nullable().optional(),
  remark: z.string().trim().max(500).optional()
});

const errorStatus = (error: unknown) =>
  typeof error === 'object' && error !== null && 'status' in error && typeof error.status === 'number' ? error.status : 500;

export async function GET() {
  const session = await getServerSession();
  if (!session) return jsonError('Unauthorized', 401);

  try {
    return jsonOk(await listUserApiKeys(session));
  } catch (error) {
    return jsonError(error instanceof Error ? error.message : 'API Key list failed', errorStatus(error));
  }
}

export async function POST(request: Request) {
  const session = await getServerSession();
  if (!session) return jsonError('Unauthorized', 401);

  const parsed = createSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return jsonError('Invalid API key payload', 400);

  try {
    return jsonOk(await createUserApiKey(session, parsed.data));
  } catch (error) {
    return jsonError(error instanceof Error ? error.message : 'API Key create failed', errorStatus(error));
  }
}
