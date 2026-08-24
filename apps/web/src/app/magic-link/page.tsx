'use client';

import * as React from 'react';
import Link from 'next/link';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { magicLinkRequestSchema, type MagicLinkRequestInput } from '@unsaid/validation';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { getClient } from '@/lib/api';
import { useToast } from '@/components/ui/toast';

export default function MagicLinkPage() {
  const { push } = useToast();
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<MagicLinkRequestInput>({ resolver: zodResolver(magicLinkRequestSchema) });
  const [sent, setSent] = React.useState(false);

  async function onSubmit(values: MagicLinkRequestInput) {
    try {
      await getClient().requestMagicLink(values);
      setSent(true);
      push({ title: 'Check your email', description: 'If an account exists, a link is on its way.' });
    } catch {
      setSent(true);
    }
  }

  return (
    <main className="container max-w-md py-16">
      <Link href="/login" className="mb-8 inline-block text-sm text-text-muted hover:text-text">← Back</Link>
      <h1 className="text-3xl font-semibold tracking-tight">Email me a sign-in link</h1>
      <p className="mt-2 text-text-muted">We&rsquo;ll send you a one-time link to sign in without a password.</p>
      {sent ? (
        <div className="mt-8 rounded-2xl border border-border bg-surface p-5 text-sm text-text-muted">
          If an account exists for that email, a link is on its way. It expires in 15 minutes.
        </div>
      ) : (
        <form className="mt-8 space-y-4" onSubmit={handleSubmit(onSubmit)} noValidate>
          <div>
            <label className="mb-1.5 block text-sm font-medium text-text">Email</label>
            <Input type="email" autoComplete="email" {...register('email')} />
            {errors.email && <p className="mt-1 text-[13px] text-danger">{errors.email.message}</p>}
          </div>
          <Button type="submit" size="lg" className="w-full" disabled={isSubmitting}>
            {isSubmitting ? 'Sending…' : 'Send link'}
          </Button>
        </form>
      )}
    </main>
  );
}
