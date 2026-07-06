import { getUserApiKeySecret } from '@llm-gate/service/dashboard/summary';
import { jsonError, jsonOk } from '@/lib/http';
import { getServerSession } from '@/lib/session';

const errorStatus = (error: unknown) =>
  typeof error === 'object' && error !== null && 'status' in error && typeof error.status === 'number' ? error.status : 500;

export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await getServerSession();
  if (!session) return jsonError('Unauthorized', 401);

  try {
    const { id } = await params;
    return jsonOk(await getUserApiKeySecret(session, id));
  } catch (error) {
    return jsonError(error instanceof Error ? error.message : 'API Key not found', errorStatus(error));
  }
}
