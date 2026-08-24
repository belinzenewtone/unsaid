'use client';

import { useQuery } from '@tanstack/react-query';
import { getClient } from '@/lib/api';
import { AlertTriangle, Flag, MessageSquare, Users } from 'lucide-react';

function Stat({ label, value, icon: Icon }: { label: string; value: string | number; icon: React.ComponentType<{ className?: string }> }) {
  return (
    <div className="rounded-xl border border-neutral-200 bg-white p-5">
      <div className="flex items-start justify-between">
        <div>
          <p className="text-sm text-neutral-500">{label}</p>
          <p className="mt-1 text-2xl font-semibold tabular-nums">{value}</p>
        </div>
        <div className="rounded-lg bg-neutral-100 p-2 text-neutral-700">
          <Icon className="h-4 w-4" />
        </div>
      </div>
    </div>
  );
}

export default function AdminOverview() {
  const q = useQuery({ queryKey: ['admin-overview'], queryFn: () => getClient().adminOverview() });
  return (
    <div>
      <h1 className="text-2xl font-semibold">Overview</h1>
      <p className="mt-1 text-sm text-neutral-500">A snapshot of the last 24 hours.</p>

      <div className="mt-6 grid grid-cols-2 gap-3 md:grid-cols-3">
        <Stat label="Open reports" value={q.data?.openReports ?? '—'} icon={Flag} />
        <Stat label="Queue depth" value={q.data?.queueDepth ?? '—'} icon={MessageSquare} />
        <Stat label="High risk items" value={q.data?.highRiskItems ?? '—'} icon={AlertTriangle} />
        <Stat label="Active users (24h)" value={q.data?.activeUsers24h ?? '—'} icon={Users} />
        <Stat label="New posts (24h)" value={q.data?.newPosts24h ?? '—'} icon={MessageSquare} />
        <Stat label="Match success rate" value={`${Math.round((q.data?.matchSuccessRate ?? 0) * 100)}%`} icon={Users} />
      </div>
    </div>
  );
}
