'use client';

import * as React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { cn } from '@/lib/utils';
import { useRouter } from 'next/navigation';
import { AlertTriangle, BarChart3, Flag, Users, ShieldCheck, LogOut } from 'lucide-react';
import { useQuery } from '@tanstack/react-query';
import { getClient } from '@/lib/api';

const nav = [
  { href: '/', label: 'Overview', icon: BarChart3 },
  { href: '/reports', label: 'Reports', icon: Flag },
  { href: '/users', label: 'Users', icon: Users },
  { href: '/safety', label: 'Safety', icon: ShieldCheck },
];

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();

  const isAuthed = typeof window !== 'undefined' && !!window.localStorage.getItem('unsaid:admin:access');
  const me = useQuery({
    queryKey: ['admin-me'],
    queryFn: () => getClient().me(),
    enabled: isAuthed,
    retry: false,
  });

  React.useEffect(() => {
    if (!isAuthed) router.push('/login');
  }, [isAuthed, router]);

  if (pathname === '/login') return <>{children}</>;
  if (!isAuthed || me.isError) return null;

  return (
    <div className="grid min-h-screen grid-cols-[240px_1fr]">
      <aside className="border-r border-neutral-200 bg-white p-4">
        <div className="px-2 pb-6 pt-2 text-sm font-semibold tracking-tight">Unsaid admin</div>
        <nav className="space-y-1">
          {nav.map((n) => {
            const Icon = n.icon;
            const active = pathname === n.href;
            return (
              <Link
                key={n.href}
                href={n.href}
                className={cn(
                  'flex items-center gap-2 rounded-lg px-3 py-2 text-sm',
                  active ? 'bg-neutral-100 text-neutral-900' : 'text-neutral-600 hover:bg-neutral-50 hover:text-neutral-900',
                )}
              >
                <Icon className="h-4 w-4" />
                {n.label}
              </Link>
            );
          })}
        </nav>
        <button
          onClick={() => {
            window.localStorage.removeItem('unsaid:admin:access');
            window.localStorage.removeItem('unsaid:admin:refresh');
            router.push('/login');
          }}
          className="mt-6 flex w-full items-center gap-2 rounded-lg px-3 py-2 text-sm text-neutral-600 hover:bg-neutral-50"
        >
          <LogOut className="h-4 w-4" /> Sign out
        </button>
      </aside>
      <main className="p-8">{children}</main>
    </div>
  );
}
