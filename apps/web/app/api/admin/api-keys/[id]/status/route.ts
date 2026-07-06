import { z } from 'zod';
import { updateUserApiKey } from '@llm-gate/service/dashboard/summary';
import { jsonError, jsonOk } from '@/lib/http';
import { getServerSession } from '@/lib/session';

const statusSchema = z.object({
  status: z.enum(['active', 'disabled'])
});

const errorStatus = (error: unknown) =>
  typeof error === 'object' && error !== null && 'status' in error && typeof error.status === 'number' ? error.status : 500;

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await getServerSession();
  if (!session) return jsonError('Unauthorized', 401);

  const parsed = statusSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return jsonError('Invalid API key status payload', 400);

  try {
    const { id } = await params;
    return jsonOk(await updateUserApiKey(session, id, parsed.data));
  } catch (error) {
    return jsonError(error instanceof Error ? error.message : 'API Key status update failed', errorStatus(error));
  }
}
