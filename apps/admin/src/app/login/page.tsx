'use client';

import * as React from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { getClient } from '@/lib/api';
import { useRouter } from 'next/navigation';

const schema = z.object({ email: z.string().email(), password: z.string().min(1) });

export default function AdminLoginPage() {
  const router = useRouter();
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm<z.infer<typeof schema>>({ resolver: async (v) => (schema.safeParse(v) as any) });
  const [err, setErr] = React.useState<string | null>(null);
  return (
    <main className="grid min-h-screen place-items-center px-4">
      <form
        onSubmit={handleSubmit(async (v) => {
          try {
            const r = await getClient().login(v);
            window.localStorage.setItem('unsaid:admin:access', r.accessToken);
            window.localStorage.setItem('unsaid:admin:refresh', r.refreshToken);
            router.push('/');
          } catch (e) {
            setErr('Invalid credentials or not an admin account.');
          }
        })}
        className="w-full max-w-sm rounded-2xl border border-neutral-200 bg-white p-6 shadow-sm"
      >
        <h1 className="text-lg font-semibold">Unsaid admin</h1>
        <p className="mt-1 text-sm text-neutral-500">Sign in with an admin account.</p>
        <div className="mt-5 space-y-3">
          <input type="email" placeholder="Email" {...register('email')} className="h-10 w-full rounded-lg border border-neutral-200 px-3 text-sm" />
          <input type="password" placeholder="Password" {...register('password')} className="h-10 w-full rounded-lg border border-neutral-200 px-3 text-sm" />
          {err && <p className="text-sm text-red-600">{err}</p>}
          <button disabled={isSubmitting} className="h-10 w-full rounded-lg bg-neutral-900 text-sm font-medium text-white hover:bg-neutral-800">
            {isSubmitting ? 'Signing in…' : 'Sign in'}
          </button>
        </div>
      </form>
    </main>
  );
}
