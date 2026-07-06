import { z } from 'zod';
import { listAdminModels } from '@llm-gate/service/gateway/models';
import { jsonError, jsonOk } from '@/lib/http';
import { getServerSession } from '@/lib/session';

const querySchema = z.object({
  current: z.coerce.number().int().positive().default(1),
  size: z.coerce.number().int().positive().default(8),
  keyword: z.string().default(''),
  refresh: z
    .string()
    .optional()
    .transform((value) => value === 'true')
});

const errorStatus = (error: unknown) =>
  typeof error === 'object' && error !== null && 'status' in error && typeof error.status === 'number' ? error.status : 500;

export async function GET(request: Request) {
  const session = await getServerSession();
  if (!session) return jsonError('Unauthorized', 401);

  const url = new URL(request.url);
  const parsed = querySchema.safeParse({
    current: url.searchParams.get('current') ?? undefined,
    size: url.searchParams.get('size') ?? undefined,
    keyword: url.searchParams.get('keyword') ?? '',
    refresh: url.searchParams.get('refresh') ?? undefined
  });
  if (!parsed.success) return jsonError('Invalid models query', 400);

  try {
    return jsonOk(await listAdminModels(parsed.data));
  } catch (error) {
    return jsonError(error instanceof Error ? error.message : 'Model list failed', errorStatus(error));
  }
}
