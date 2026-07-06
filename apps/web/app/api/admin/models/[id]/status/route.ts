import { z } from 'zod';
import { setAdminModelStatus } from '@llm-gate/service/gateway/models';
import { jsonError, jsonOk } from '@/lib/http';
import { getServerSession } from '@/lib/session';

const statusSchema = z.object({
  status: z.enum(['enabled', 'disabled'])
});

const errorStatus = (error: unknown) =>
  typeof error === 'object' && error !== null && 'status' in error && typeof error.status === 'number' ? error.status : 500;

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await getServerSession();
  if (!session) return jsonError('Unauthorized', 401);
  if (session.role !== 'admin') return jsonError('Admin permission required', 403);

  const parsed = statusSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return jsonError('Invalid model status payload', 400);

  try {
    const { id } = await params;
    return jsonOk(await setAdminModelStatus(decodeURIComponent(id), parsed.data.status));
  } catch (error) {
    return jsonError(error instanceof Error ? error.message : 'Model status update failed', errorStatus(error));
  }
}
