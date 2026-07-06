import { cookies } from 'next/headers';
import { jsonOk } from '@/lib/http';
import { sessionCookieName } from '@/lib/session';

export async function POST() {
  const jar = await cookies();
  jar.delete(sessionCookieName);
  return jsonOk({ ok: true });
}
