import { cookies } from 'next/headers';
import { verifySessionToken } from '@llm-gate/service/auth/session';

export const sessionCookieName = 'llm_gate_session';

export const getServerSession = async () => {
  const jar = await cookies();
  return verifySessionToken(jar.get(sessionCookieName)?.value);
};
