'use client';

import * as React from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { getClient } from '@/lib/api';
import { useRouter } from 'next/navigation';

const schema = z.object({
  email: z.string().email('Enter a valid email.'),
  password: z.string().min(1, 'Enter your password.'),
});

type FormValues = z.infer<typeof schema>;

export default function AdminLoginPage() {
  const router = useRouter();
  const [serverError, setServerError] = React.useState<string | null>(null);
  const [debug, setDebug] = React.useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<FormValues>({
    mode: 'onSubmit',
    defaultValues: { email: '', password: '' },
  });

  const onSubmit = async (v: FormValues) => {
    setServerError(null);
    setDebug(null);
    try {
      setDebug(`POST ${process.env.NEXT_PUBLIC_API_BASE_URL ?? 'http://localhost:8000'}/v1/auth/login`);
      const r = await getClient().login(v);
      window.localStorage.setItem('unsaid:admin:access', r.accessToken);
      window.localStorage.setItem('unsaid:admin:refresh', r.refreshToken);
      setDebug('Login OK, redirecting…');
      router.push('/');
    } catch (e: unknown) {
      const msg = e instanceof Error ? e.message : String(e);
      setServerError(msg || 'Invalid credentials or not an admin account.');
      setDebug(`Error: ${msg}`);
    }
  };

  return (
    <main className="grid min-h-screen place-items-center px-4">
      <form
        onSubmit={handleSubmit(onSubmit)}
        className="w-full max-w-sm rounded-2xl border border-neutral-200 bg-white p-6 shadow-sm"
        noValidate
      >
        <h1 className="text-lg font-semibold">Unsaid admin</h1>
        <p className="mt-1 text-sm text-neutral-500">Sign in with an admin account.</p>
        <div className="mt-5 space-y-3">
          <div>
            <label htmlFor="email" className="sr-only">Email</label>
            <input
              id="email"
              type="email"
              autoComplete="email"
              placeholder="Email"
              {...register('email', {
                required: 'Enter your email.',
                pattern: { value: /^[^\s@]+@[^\s@]+\.[^\s@]+$/, message: 'Enter a valid email.' },
              })}
              className="h-10 w-full rounded-lg border border-neutral-200 px-3 text-sm"
            />
            {errors.email && <p className="mt-1 text-xs text-red-600">{errors.email.message}</p>}
          </div>
          <div>
            <label htmlFor="password" className="sr-only">Password</label>
            <input
              id="password"
              type="password"
              autoComplete="current-password"
              placeholder="Password"
              {...register('password', { required: 'Enter your password.' })}
              className="h-10 w-full rounded-lg border border-neutral-200 px-3 text-sm"
            />
            {errors.password && <p className="mt-1 text-xs text-red-600">{errors.password.message}</p>}
          </div>
          {serverError && <p className="text-sm text-red-600">{serverError}</p>}
          <button
            type="submit"
            disabled={isSubmitting}
            className="h-10 w-full rounded-lg bg-neutral-900 text-sm font-medium text-white hover:bg-neutral-800 disabled:opacity-60"
          >
            {isSubmitting ? 'Signing in…' : 'Sign in'}
          </button>
          {debug && <p className="break-all text-[11px] text-neutral-400">{debug}</p>}
        </div>
        <p className="mt-4 text-center text-[12px] text-neutral-500">
          Demo: demo@unsaid.com / demo12345demo
        </p>
      </form>
    </main>
  );
}
