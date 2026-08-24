'use client';

import * as React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Home, Compass, Sparkles, BookHeart, MessageCircle, LogOut, ShieldCheck } from 'lucide-react';
import { Avatar } from '@/components/ui/avatar';
import { useAuth } from '@/lib/auth-store';
import { useLogout } from '@/components/auth-bootstrap';
import { cn } from '@/lib/utils';

const nav = [
  { href: '/home', label: 'Home', icon: Home },
  { href: '/explore', label: 'Explore', icon: Compass },
  { href: '/match', label: 'Match', icon: Sparkles },
  { href: '/journal', label: 'Journal', icon: BookHeart },
  { href: '/messages', label: 'Messages', icon: MessageCircle },
];

export function TopBar() {
  const pathname = usePathname();
  const identity = useAuth((s) => s.identity);
  return (
    <header className="sticky top-0 z-40 border-b border-border bg-background/85 backdrop-blur-md">
      <div className="container flex h-16 items-center gap-4">
        <Link href="/home" className="flex items-center gap-2 text-text">
          <span className="grid h-8 w-8 place-items-center rounded-lg bg-brand text-text-inverse">
            <span className="text-sm font-semibold">U</span>
          </span>
          <span className="text-[15px] font-semibold tracking-tight">unsaid</span>
        </Link>
        <nav className="ml-2 hidden items-center gap-1 md:flex">
          {nav.map((n) => {
            const Icon = n.icon;
            const active = pathname?.startsWith(n.href);
            return (
              <Link
                key={n.href}
                href={n.href}
                className={cn(
                  'inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-sm transition-colors',
                  active ? 'bg-surface-muted text-text' : 'text-text-muted hover:text-text',
                )}
              >
                <Icon className="h-4 w-4" />
                {n.label}
              </Link>
            );
          })}
        </nav>
        <div className="ml-auto flex items-center gap-2">
          <Link
            href="/compose"
            className="hidden h-10 items-center gap-1.5 rounded-2xl bg-brand px-4 text-sm font-medium text-text-inverse hover:bg-brand-soft md:inline-flex"
          >
            Share
          </Link>
          <Avatar name={identity?.displayName ?? 'Friend'} seed={identity?.avatarSeed} />
        </div>
      </div>
    </header>
  );
}

export function BottomNav() {
  const pathname = usePathname();
  return (
    <nav className="fixed inset-x-0 bottom-0 z-40 border-t border-border bg-background/90 backdrop-blur-md md:hidden">
      <div className="mx-auto flex h-16 max-w-md items-center justify-around px-2">
        {nav.map((n) => {
          const Icon = n.icon;
          const active = pathname?.startsWith(n.href);
          return (
            <Link
              key={n.href}
              href={n.href}
              className={cn(
                'inline-flex flex-col items-center gap-0.5 rounded-xl px-3 py-1.5 text-[11px]',
                active ? 'text-text' : 'text-text-muted',
              )}
            >
              <Icon className="h-5 w-5" />
              {n.label}
            </Link>
          );
        })}
      </div>
    </nav>
  );
}

export function MobileComposeFab() {
  return (
    <Link
      href="/compose"
      className="fixed bottom-20 right-4 z-30 grid h-14 w-14 place-items-center rounded-full bg-brand text-text-inverse shadow-lg md:hidden"
      aria-label="Share what is on your mind"
    >
      <span className="text-xl">＋</span>
    </Link>
  );
}

export function AccountMenu() {
  const identity = useAuth((s) => s.identity);
  const logout = useLogout();
  return (
    <div className="flex items-center gap-2">
      <Link href="/settings" className="text-sm text-text-muted hover:text-text">
        Settings
      </Link>
      <button
        onClick={logout}
        className="inline-flex items-center gap-1.5 rounded-xl border border-border bg-surface px-3 py-1.5 text-sm text-text-muted hover:text-text"
        aria-label="Sign out"
      >
        <LogOut className="h-3.5 w-3.5" />
        Sign out
      </button>
    </div>
  );
}

export function SafetyRibbon() {
  return (
    <div className="border-b border-border bg-surface-muted/60">
      <div className="container flex h-9 items-center gap-2 text-[12px] text-text-muted">
        <ShieldCheck className="h-3.5 w-3.5" />
        Your real identity is never shown. Posts are reviewed for safety.
      </div>
    </div>
  );
}
