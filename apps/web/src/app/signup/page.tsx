'use client';

import * as React from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { signupSchema, type SignupInput } from '@unsaid/validation';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { getClient } from '@/lib/api';
import { useLoginSuccess } from '@/components/auth-bootstrap';
import { useToast } from '@/components/ui/toast';
import { ShieldCheck } from 'lucide-react';

export default function SignupPage() {
  const router = useRouter();
  const onSuccess = useLoginSuccess();
  const { push } = useToast();
  const [serverError, setServerError] = React.useState<string | null>(null);
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<SignupInput>({
    resolver: zodResolver(signupSchema),
    // acceptTerms must NOT be pre-checked — pre-checked consent is not valid
    // under GDPR Art. 7. Default to undefined so the user must actively opt in.
    defaultValues: {},
  });

  async function onSubmit(values: SignupInput) {
    setServerError(null);
    try {
      const auth = await getClient().signup(values);
      onSuccess(auth);
      push({ title: 'Welcome to Unsaid', description: 'Your anonymous identity is ready.' });
      router.push('/home');
    } catch (e: unknown) {
      const message = e instanceof Error ? e.message : 'Something went wrong. Please try again.';
      setServerError(message);
    }
  }

  return (
    <main className="container max-w-md py-16">
      <Link href="/" className="mb-8 inline-block text-sm text-text-muted hover:text-text">← Back</Link>
      <h1 className="text-3xl font-semibold tracking-tight">Create your account</h1>
      <p className="mt-2 text-text-muted text-pretty">
        You&rsquo;ll get a private account and an anonymous public identity. Your real email is never
        shown to anyone.
      </p>
      <form className="mt-8 space-y-4" onSubmit={handleSubmit(onSubmit)} noValidate>
        <Field label="Email" error={errors.email?.message}>
          <Input type="email" autoComplete="email" placeholder="you@example.com" {...register('email')} />
        </Field>
        <Field label="Password" hint="At least 10 characters." error={errors.password?.message}>
          <Input type="password" autoComplete="new-password" {...register('password')} />
        </Field>
        <label className="flex items-start gap-2 text-sm text-text-muted">
          <input
            type="checkbox"
            className="mt-0.5 h-4 w-4 rounded border-border text-brand focus:ring-brand"
            {...register('acceptTerms')}
          />
          <span>
            I&rsquo;ve read and accept the <Link className="text-text underline" href="/terms">terms</Link> and{' '}
            <Link className="text-text underline" href="/privacy">privacy policy</Link>.
          </span>
        </label>
        {errors.acceptTerms && (
          <p className="text-[13px] text-danger">{errors.acceptTerms.message}</p>
        )}
        {serverError && <p className="text-[13px] text-danger">{serverError}</p>}
        <Button type="submit" size="lg" className="w-full" disabled={isSubmitting}>
          {isSubmitting ? 'Creating account…' : 'Create account'}
        </Button>
        <p className="flex items-center justify-center gap-1.5 text-[12px] text-text-subtle">
          <ShieldCheck className="h-3.5 w-3.5" />
          We never display your email publicly.
        </p>
      </form>
      <p className="mt-6 text-center text-sm text-text-muted">
        Already have an account?{' '}
        <Link className="text-text underline" href="/login">Sign in</Link>
      </p>
    </main>
  );
}

function Field({
  label,
  hint,
  error,
  children,
}: {
  label: string;
  hint?: string;
  error?: string;
  children: React.ReactNode;
}) {
  return (
    <div>
      <div className="mb-1.5 flex items-baseline justify-between">
        <label className="text-sm font-medium text-text">{label}</label>
        {hint && !error && <span className="text-[12px] text-text-subtle">{hint}</span>}
      </div>
      {children}
      {error && <p className="mt-1 text-[13px] text-danger">{error}</p>}
    </div>
  );
}
