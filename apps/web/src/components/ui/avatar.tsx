'use client';

import * as React from 'react';
import * as AvatarPrimitive from '@radix-ui/react-avatar';
import { cn } from '@/lib/utils';
import { initials } from '@/lib/utils';

export const Avatar = React.forwardRef<
  React.ElementRef<typeof AvatarPrimitive.Root>,
  React.ComponentPropsWithoutRef<typeof AvatarPrimitive.Root> & { seed?: string; name: string }
>(({ className, name, seed, ...props }, ref) => {
  const hash = React.useMemo(() => {
    let h = 0;
    const s = seed ?? name;
    for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0;
    return Math.abs(h);
  }, [seed, name]);
  const hue = hash % 360;
  return (
    <AvatarPrimitive.Root
      ref={ref}
      className={cn('relative flex h-10 w-10 shrink-0 overflow-hidden rounded-full', className)}
      {...props}
    >
      <AvatarPrimitive.Fallback
        className="flex h-full w-full items-center justify-center text-[12px] font-medium text-text-inverse"
        style={{ background: `linear-gradient(135deg, hsl(${hue} 30% 55%), hsl(${(hue + 40) % 360} 25% 45%))` }}
      >
        {initials(name)}
      </AvatarPrimitive.Fallback>
    </AvatarPrimitive.Root>
  );
});
Avatar.displayName = 'Avatar';
