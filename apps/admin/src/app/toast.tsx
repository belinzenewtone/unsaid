'use client';

import { useState } from 'react';

interface ToastItem { id: string; title: string }

let pushFn: ((t: Omit<ToastItem, 'id'>) => void) | null = null;
export function setPush(fn: typeof pushFn) { pushFn = fn; }
export function useToast() { return { push: (t: Omit<ToastItem, 'id'>) => pushFn?.(t) } }

export function ToastHost({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<ToastItem[]>([]);
  setPush((t) => setItems((p) => [...p, { ...t, id: Math.random().toString(36).slice(2) }]));
  return (
    <>
      {children}
      <div className="pointer-events-none fixed bottom-4 right-4 z-50 space-y-2">
        {items.map((it) => (
          <div
            key={it.id}
            className="pointer-events-auto rounded-xl border border-neutral-200 bg-white px-4 py-3 text-sm shadow-md"
          >
            {it.title}
          </div>
        ))}
      </div>
    </>
  );
}
