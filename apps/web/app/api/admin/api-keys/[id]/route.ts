import { z } from 'zod';
import { deleteUserApiKey, updateUserApiKey } from '@llm-gate/service/dashboard/summary';
import { jsonError, jsonOk } from '@/lib/http';
import { getServerSession } from '@/lib/session';

const updateSchema = z.object({
  name: z.string().trim().min(1).max(64).optional(),
  usageLimit: z.number().int().positive().nullable().optional(),
  remark: z.string().trim().max(500).optional(),
  status: z.enum(['active', 'disabled']).optional()
});

const errorStatus = (error: unknown) =>
  typeof error === 'object' && error !== null && 'status' in error && typeof error.status === 'number' ? error.status : 500;

export async function PUT(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await getServerSession();
  if (!session) return jsonError('Unauthorized', 401);

  const parsed = updateSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return jsonError('Invalid API key payload', 400);

  try {
    const { id } = await params;
    return jsonOk(await updateUserApiKey(session, id, parsed.data));
  } catch (error) {
    return jsonError(error instanceof Error ? error.message : 'API Key update failed', errorStatus(error));
  }
}

export async function DELETE(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await getServerSession();
  if (!session) return jsonError('Unauthorized', 401);

  try {
    const { id } = await params;
    return jsonOk(await deleteUserApiKey(session, id));
  } catch (error) {
    return jsonError(error instanceof Error ? error.message : 'API Key delete failed', errorStatus(error));
  }
}
