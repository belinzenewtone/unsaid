'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { getClient } from '@/lib/api';
import { useState } from 'react';
import { useToast } from '../toast';

export default function AdminReportsPage() {
  const [status, setStatus] = useState<'open' | 'reviewing' | 'resolved' | 'dismissed' | 'all'>('open');
  const list = useQuery({ queryKey: ['admin-reports', status], queryFn: () => getClient().adminListReports({ status: status === 'all' ? undefined : status }) });
  const qc = useQueryClient();
  const { push } = useToast();
  const resolve = useMutation({
    mutationFn: (args: { id: string; action: 'approve' | 'remove' | 'warn' | 'restrict' | 'suspend' | 'ban' | 'escalate' | 'reverse' }) =>
      getClient().adminResolveReport(args.id, args.action),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['admin-reports'] });
      push({ title: 'Action recorded' });
    },
  });
  return (
    <div>
      <h1 className="text-2xl font-semibold">Reports</h1>
      <p className="mt-1 text-sm text-neutral-500">Review content reported by the community.</p>

      <div className="mt-4 flex gap-2">
        {(['open', 'reviewing', 'resolved', 'dismissed', 'all'] as const).map((s) => (
          <button
            key={s}
            onClick={() => setStatus(s)}
            className={`rounded-lg border px-3 py-1.5 text-sm ${status === s ? 'border-neutral-900 bg-neutral-900 text-white' : 'border-neutral-200 bg-white text-neutral-700'}`}
          >
            {s}
          </button>
        ))}
      </div>

      <div className="mt-5 space-y-3">
        {list.data?.items.length === 0 && <p className="text-sm text-neutral-500">No reports.</p>}
        {list.data?.items.map((r) => (
          <div key={r.id} className="rounded-xl border border-neutral-200 bg-white p-4">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-sm font-medium">{r.targetType} · {r.reason}</p>
                <p className="mt-1 text-sm text-neutral-700">&ldquo;{r.snippet || '—'}&rdquo;</p>
                <p className="mt-2 text-[12px] text-neutral-500">risk {r.riskScore} · {new Date(r.createdAt).toLocaleString()}</p>
              </div>
              <div className="flex flex-wrap gap-2">
                <button onClick={() => resolve.mutate({ id: r.id, action: 'remove' })} className="rounded-lg border border-neutral-200 px-3 py-1.5 text-sm hover:bg-neutral-50">Remove</button>
                <button onClick={() => resolve.mutate({ id: r.id, action: 'warn' })} className="rounded-lg border border-neutral-200 px-3 py-1.5 text-sm hover:bg-neutral-50">Warn</button>
                <button onClick={() => resolve.mutate({ id: r.id, action: 'suspend' })} className="rounded-lg border border-red-300 bg-red-50 px-3 py-1.5 text-sm text-red-700 hover:bg-red-100">Suspend</button>
                <button onClick={() => resolve.mutate({ id: r.id, action: 'reverse' })} className="rounded-lg border border-neutral-200 px-3 py-1.5 text-sm hover:bg-neutral-50">Dismiss</button>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
