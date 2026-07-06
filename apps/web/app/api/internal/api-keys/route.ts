import { z } from 'zod';
import { createUserApiKey } from '@llm-gate/service/dashboard/summary';
import { jsonError, jsonOk } from '@/lib/http';
import { getServerSession } from '@/lib/session';

const createSchema = z.object({
  name: z.string().min(1).max(64)
});

export async function POST(request: Request) {
  const session = await getServerSession();
  if (!session) return jsonError('Unauthorized', 401);

  const parsed = createSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return jsonError('Invalid API key payload', 400);

  return jsonOk(await createUserApiKey(session, { name: parsed.data.name }));
}
