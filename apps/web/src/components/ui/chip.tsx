'use client';

import * as React from 'react';
import { cn } from '@/lib/utils';

type Tone = 'sad' | 'lonely' | 'anxious' | 'angry' | 'overwhelmed' | 'heartbroken' | 'confused' | 'hopeful' | 'happy' | 'grateful' | 'proud' | 'calm' | 'excited' | 'numb';

export interface ChipProps extends React.HTMLAttributes<HTMLSpanElement> {
  tone?: Tone;
  selected?: boolean;
}

const toneBg: Record<Tone, string> = {
  sad: 'bg-sad/12 text-sad',
  lonely: 'bg-lonely/12 text-lonely',
  anxious: 'bg-anxious/14 text-anxious',
  angry: 'bg-angry/12 text-angry',
  overwhelmed: 'bg-overwhelmed/14 text-overwhelmed',
  heartbroken: 'bg-heartbroken/14 text-heartbroken',
  confused: 'bg-confused/12 text-confused',
  hopeful: 'bg-hopeful/14 text-hopeful',
  happy: 'bg-happy/14 text-happy',
  grateful: 'bg-grateful/14 text-grateful',
  proud: 'bg-proud/12 text-proud',
  calm: 'bg-calm/14 text-calm',
  excited: 'bg-excited/14 text-excited',
  numb: 'bg-numb/14 text-numb',
};

export function Chip({ className, tone = 'calm', selected, children, ...props }: ChipProps) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[13px] font-medium transition-all',
        toneBg[tone],
        selected && 'ring-2 ring-offset-2 ring-offset-background',
        className,
      )}
      style={selected ? { ['--tw-ring-color' as string]: `var(--${tone})` } : undefined}
      {...props}
    >
      {children}
    </span>
  );
}
