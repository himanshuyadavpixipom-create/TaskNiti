'use client';

import * as RP from '@radix-ui/react-popover';
import { createContext, useContext, useState } from 'react';
import { cn } from '@/lib/utils';

const CloseCtx = createContext<() => void>(() => {});
export const usePopoverClose = () => useContext(CloseCtx);

export function Popover({
  trigger,
  children,
  align = 'start',
  className,
  asChildTrigger = true,
  triggerLabel,
}: {
  trigger: React.ReactNode;
  children: React.ReactNode;
  align?: 'start' | 'center' | 'end';
  className?: string;
  asChildTrigger?: boolean;
  triggerLabel?: string;
}) {
  const [open, setOpen] = useState(false);
  return (
    <RP.Root open={open} onOpenChange={setOpen}>
      <RP.Trigger asChild={asChildTrigger} aria-label={triggerLabel}>
        {trigger as React.ReactElement}
      </RP.Trigger>
      <RP.Portal>
        <RP.Content
          align={align}
          sideOffset={6}
          collisionPadding={12}
          className={cn(
            'z-[70] max-h-[min(420px,var(--radix-popover-content-available-height))] w-64 animate-pop overflow-y-auto rounded-xl border border-line bg-surface p-1.5 text-body shadow-lg focus:outline-none',
            className,
          )}
        >
          <CloseCtx.Provider value={() => setOpen(false)}>{children}</CloseCtx.Provider>
        </RP.Content>
      </RP.Portal>
    </RP.Root>
  );
}

export function Option({
  selected,
  onSelect,
  children,
  className,
}: {
  selected?: boolean;
  onSelect: () => void;
  children: React.ReactNode;
  className?: string;
}) {
  const close = usePopoverClose();
  return (
    <button
      type="button"
      role="option"
      aria-selected={selected}
      onClick={() => {
        onSelect();
        close();
      }}
      className={cn(
        'flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-sm font-medium text-body transition-colors hover:bg-surface-hover pointer-coarse:py-3',
        selected && 'bg-surface-hover text-ink',
        className,
      )}
    >
      {children}
    </button>
  );
}
