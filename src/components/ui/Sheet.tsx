'use client';

import * as Dialog from '@radix-ui/react-dialog';
import { X } from 'lucide-react';
import { cn } from '@/lib/utils';
import { IconButton } from './Button';

interface SheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description?: string;
  /** "panel": right slide-over on tablet and desktop, full-height sheet on phones. "dialog": centred modal. */
  variant?: 'panel' | 'dialog';
  hideTitle?: boolean;
  children: React.ReactNode;
  className?: string;
}

export function Sheet({ open, onOpenChange, title, description, variant = 'dialog', hideTitle, children, className }: SheetProps) {
  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 animate-fade-in bg-teal-950/55" />
        <Dialog.Content
          aria-describedby={description ? undefined : undefined}
          className={cn(
            'fixed z-50 flex flex-col bg-surface text-body shadow-lg focus:outline-none',
            variant === 'panel'
              ? 'inset-x-0 bottom-0 top-[max(var(--safe-top),12px)] animate-slide-in-up rounded-t-2xl md:inset-y-0 md:left-auto md:right-0 md:w-[min(560px,92vw)] md:animate-slide-in-right md:rounded-none md:rounded-l-2xl md:border-l md:border-line lg:w-[560px] 3xl:w-[640px]'
              : 'left-1/2 top-1/2 max-h-[calc(100dvh-32px)] w-[calc(100vw-32px)] max-w-md -translate-x-1/2 -translate-y-1/2 animate-pop overflow-hidden rounded-2xl border border-line',
            className,
          )}
        >
          <div className={cn(hideTitle ? 'sr-only' : 'flex items-start justify-between gap-4 border-b border-line px-5 py-4')}>
            <div className="min-w-0">
              <Dialog.Title className="text-base font-bold text-ink">{title}</Dialog.Title>
              {description ? (
                <Dialog.Description className="mt-0.5 text-sm text-muted">{description}</Dialog.Description>
              ) : (
                <Dialog.Description className="sr-only">{title}</Dialog.Description>
              )}
            </div>
            {!hideTitle && (
              <Dialog.Close asChild>
                <IconButton label="Close">
                  <X size={18} strokeWidth={1.5} />
                </IconButton>
              </Dialog.Close>
            )}
          </div>
          {children}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
