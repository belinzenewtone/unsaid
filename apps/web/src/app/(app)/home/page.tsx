'use client';

import { FeedView } from '@/components/feed-view';

export default function HomePage() {
  return (
    <div>
      <div className="mb-5 flex items-baseline justify-between">
        <h1 className="text-2xl font-semibold tracking-tight">Today</h1>
        <span className="text-[12px] uppercase tracking-widest text-text-subtle">community</span>
      </div>
      <FeedView />
    </div>
  );
}
