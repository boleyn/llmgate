import { redirect } from 'next/navigation';
import { getServerSession } from '@/lib/session';
import { DashboardClient } from '@/components/DashboardClient';

export default async function DashboardPage() {
  const session = await getServerSession();
  if (!session) redirect('/login');

  return <DashboardClient />;
}
