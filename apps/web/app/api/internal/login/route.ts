import { z } from 'zod';
import { cookies } from 'next/headers';
import { loginWithPassword } from '@llm-gate/service/dashboard/summary';
import { jsonError, jsonOk } from '@/lib/http';
import { sessionCookieName } from '@/lib/session';

const loginSchema = z.object({
  account: z.string().min(1),
  password: z.string().min(1)
});

export async function POST(request: Request) {
  const parsed = loginSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return jsonError('Invalid login payload', 400);

  const result = await loginWithPassword(parsed.data.account, parsed.data.password);
  if (!result) return jsonError('Invalid account or password', 401);

  const jar = await cookies();
  jar.set(sessionCookieName, result.token, {
    httpOnly: true,
    sameSite: 'lax',
    path: '/',
    maxAge: 60 * 60 * 24 * 7
  });

  return jsonOk({
    id: result.user.id,
    account: result.user.account,
    name: result.user.name,
    role: result.user.role
  });
}
