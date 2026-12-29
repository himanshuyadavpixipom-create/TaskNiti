'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Check } from 'lucide-react';
import { Sheet } from '@/components/ui/Sheet';
import { Button } from '@/components/ui/Button';
import { useToast } from '@/components/ui/Toast';
import { useStore } from '@/lib/store';
import { cn, SPACE_COLORS, SPACE_COLOR_KEYS } from '@/lib/utils';
import type { SpaceColor } from '@/lib/types';
import { useOverlays } from './Overlays';

function Form({ onClose }: { onClose: () => void }) {
  const { addSpace } = useStore();
  const router = useRouter();
  const toast = useToast();
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [color, setColor] = useState<SpaceColor>('lime');

  return (
    <form
      className="space-y-4 px-5 py-4"
      onSubmit={(e) => {
        e.preventDefault();
        if (!name.trim()) return;
        const space = addSpace(name, color, description);
        toast.show('Space created.');
        onClose();
        router.push(`/spaces/${space.id}`);
      }}
    >
      <div>
        <label htmlFor="space-name" className="mb-1 block text-sm font-semibold text-ink">
          Space name
        </label>
        <input id="space-name" autoFocus value={name} onChange={(e) => setName(e.target.value)} placeholder="For example, Website redesign" className="h-11 w-full rounded-lg border border-line-control bg-surface px-3 text-ink placeholder:text-faint" />
      </div>
      <div>
        <label htmlFor="space-desc" className="mb-1 block text-sm font-semibold text-ink">
          Description <span className="font-normal text-muted">(optional)</span>
        </label>
        <input id="space-desc" value={description} onChange={(e) => setDescription(e.target.value)} className="h-11 w-full rounded-lg border border-line-control bg-surface px-3 text-ink" />
      </div>
      <fieldset>
        <legend className="mb-2 text-sm font-semibold text-ink">Colour</legend>
        <div className="flex flex-wrap gap-2">
          {SPACE_COLOR_KEYS.map((c) => (
            <label key={c} className="cursor-pointer">
              <input type="radio" name="space-color" value={c} checked={color === c} onChange={() => setColor(c)} className="peer sr-only" />
              <span className={cn('flex h-9 w-9 items-center justify-center rounded-full ring-offset-2 ring-offset-surface peer-checked:ring-2 peer-checked:ring-ring peer-focus-visible:ring-2 peer-focus-visible:ring-ring', SPACE_COLORS[c])}>
                {color === c && <Check size={16} strokeWidth={2.5} className="text-teal-900" />}
              </span>
              <span className="sr-only">{c}</span>
            </label>
          ))}
        </div>
      </fieldset>
      <div className="flex justify-end gap-2 pt-2">
        <Button variant="outline" onClick={onClose}>
          Cancel
        </Button>
        <Button type="submit" variant="primary" disabled={!name.trim()}>
          Create space
        </Button>
      </div>
    </form>
  );
}

export function NewSpaceDialog() {
  const { newSpaceOpen, setNewSpaceOpen } = useOverlays();
  return (
    <Sheet open={newSpaceOpen} onOpenChange={setNewSpaceOpen} title="Create space" description="A space holds the tasks for one project or client.">
      {newSpaceOpen && <Form onClose={() => setNewSpaceOpen(false)} />}
    </Sheet>
  );
}
