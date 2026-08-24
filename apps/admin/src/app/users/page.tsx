'use client';

import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { getClient } from '@/lib/api';
import { useToast } from '../toast';

export default function AdminUsersPage() {
  const [q, setQ] = useState('');
  const list = useQuery({ queryKey: ['admin-users', q], queryFn: () => getClient().adminListUsers({ q: q || undefined }) });
  const qc = useQueryClient();
  const { push } = useToast();
  const suspend = useMutation({
    mutationFn: (id: string) => getClient().adminSuspendUser(id, 'Manual suspension from admin console.'),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['admin-users'] });
      push({ title: 'User suspended' });
    },
  });
  return (
    <div>
      <h1 className="text-2xl font-semibold">Users</h1>
      <p className="mt-1 text-sm text-neutral-500">Find and review accounts.</p>
      <input
        value={q}
        onChange={(e) => setQ(e.target.value)}
        placeholder="Search by email…"
        className="mt-4 h-10 w-full max-w-sm rounded-lg border border-neutral-200 px-3 text-sm"
      />
      <div className="mt-5 divide-y divide-neutral-200 overflow-hidden rounded-xl border border-neutral-200 bg-white">
        {list.data?.items.map((u) => (
          <div key={u.id} className="flex items-center gap-3 px-4 py-3">
            <div className="grid h-9 w-9 place-items-center rounded-full bg-neutral-100 text-sm font-medium text-neutral-700">
              {u.identity.displayName.split(' ').map((p) => p[0]).slice(0, 2).join('')}
            </div>
            <div className="flex-1">
              <p className="text-sm font-medium">{u.identity.displayName}</p>
              <p className="text-[12px] text-neutral-500">{u.status} · {u.postCount} posts · {u.reportCount} reports</p>
            </div>
            {u.status === 'active' && (
              <button
                onClick={() => suspend.mutate(u.id)}
                className="rounded-lg border border-red-300 bg-red-50 px-3 py-1.5 text-sm text-red-700 hover:bg-red-100"
              >
                Suspend
              </button>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
