import { listAdminUsers } from '@llm-gate/service/dashboard/summary';
import { jsonError, jsonOk } from '@/lib/http';
import { getServerSession } from '@/lib/session';

export async function GET() {
  const session = await getServerSession();
  if (!session) return jsonError('Unauthorized', 401);

  try {
    return jsonOk(await listAdminUsers(session));
  } catch (error) {
    return jsonError(error instanceof Error ? error.message : 'Admin request failed', 403);
  }
}
