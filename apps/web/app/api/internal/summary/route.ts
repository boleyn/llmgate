import { getDashboardSummary } from '@llm-gate/service/dashboard/summary';
import { jsonError, jsonOk } from '@/lib/http';
import { getServerSession } from '@/lib/session';

export async function GET() {
  const session = await getServerSession();
  if (!session) return jsonError('Unauthorized', 401);

  return jsonOk(await getDashboardSummary(session));
}
