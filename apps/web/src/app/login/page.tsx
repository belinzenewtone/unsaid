'use client';

import * as React from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { loginSchema, type LoginInput } from '@unsaid/validation';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { getClient } from '@/lib/api';
import { useLoginSuccess } from '@/components/auth-bootstrap';

export default function LoginPage() {
  const router = useRouter();
  const onSuccess = useLoginSuccess();
  const [serverError, setServerError] = React.useState<string | null>(null);
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginInput>({ resolver: zodResolver(loginSchema) });

  async function onSubmit(values: LoginInput) {
    setServerError(null);
    try {
      const auth = await getClient().login(values);
      onSuccess(auth);
      router.push('/home');
    } catch (e: unknown) {
      const message = e instanceof Error ? e.message : 'Invalid email or password.';
      setServerError(message);
    }
  }

  return (
    <main className="container max-w-md py-16">
      <Link href="/" className="mb-8 inline-block text-sm text-text-muted hover:text-text">← Back</Link>
      <h1 className="text-3xl font-semibold tracking-tight">Welcome back</h1>
      <p className="mt-2 text-text-muted">Sign in to your private account.</p>
      <form className="mt-8 space-y-4" onSubmit={handleSubmit(onSubmit)} noValidate>
        <div>
          <label className="mb-1.5 block text-sm font-medium text-text">Email</label>
          <Input type="email" autoComplete="email" {...register('email')} />
          {errors.email && <p className="mt-1 text-[13px] text-danger">{errors.email.message}</p>}
        </div>
        <div>
          <label className="mb-1.5 block text-sm font-medium text-text">Password</label>
          <Input type="password" autoComplete="current-password" {...register('password')} />
          {errors.password && <p className="mt-1 text-[13px] text-danger">{errors.password.message}</p>}
        </div>
        {serverError && <p className="text-[13px] text-danger">{serverError}</p>}
        <Button type="submit" size="lg" className="w-full" disabled={isSubmitting}>
          {isSubmitting ? 'Signing in…' : 'Sign in'}
        </Button>
      </form>
      <div className="mt-6 flex items-center justify-between text-sm">
        <Link className="text-text-muted underline" href="/magic-link">Email me a sign-in link</Link>
        <Link className="text-text underline" href="/signup">Create an account</Link>
      </div>
    </main>
  );
}
