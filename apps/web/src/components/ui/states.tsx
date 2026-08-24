import * as React from 'react';
import { cn } from '@/lib/utils';

export function EmptyState({
  title,
  description,
  action,
  className,
}: {
  title: string;
  description?: string;
  action?: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={cn('flex flex-col items-center justify-center text-center px-6 py-16', className)}>
      <div className="mb-5 flex h-14 w-14 items-center justify-center rounded-2xl bg-surface-muted">
        <span className="text-2xl">🌙</span>
      </div>
      <h3 className="text-lg font-semibold text-text">{title}</h3>
      {description && <p className="mt-1.5 max-w-sm text-sm text-text-muted text-pretty">{description}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

export function ErrorState({
  title = 'Something went wrong',
  description = 'Please try again. If it keeps happening, reach out from settings.',
  onRetry,
  className,
}: {
  title?: string;
  description?: string;
  onRetry?: () => void;
  className?: string;
}) {
  return (
    <div className={cn('flex flex-col items-center justify-center text-center px-6 py-16', className)}>
      <div className="mb-5 flex h-14 w-14 items-center justify-center rounded-2xl bg-danger/10">
        <span className="text-2xl">🕯️</span>
      </div>
      <h3 className="text-lg font-semibold text-text">{title}</h3>
      <p className="mt-1.5 max-w-sm text-sm text-text-muted text-pretty">{description}</p>
      {onRetry && (
        <button
          onClick={onRetry}
          className="mt-5 inline-flex h-10 items-center rounded-xl border border-border bg-surface px-4 text-sm font-medium text-text hover:bg-surface-muted"
        >
          Try again
        </button>
      )}
    </div>
  );
}
