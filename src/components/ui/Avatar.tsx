import { cn, initials } from '@/lib/utils';

const TONES = [
  'bg-mint-300 text-teal-900',
  'bg-lime-300 text-teal-900',
  'bg-teal-100 text-teal-900',
  'bg-mint-200 text-teal-900',
  'bg-lime-200 text-teal-900',
  'bg-teal-200 text-teal-900',
  'bg-info-bg text-info-fg',
  'bg-warning-bg text-warning-fg',
];

function tone(name: string) {
  let h = 0;
  for (let i = 0; i < name.length; i++) h = name.charCodeAt(i) + ((h << 5) - h);
  return TONES[Math.abs(h) % TONES.length];
}

export function Avatar({ name, className = 'h-7 w-7 text-[11px]' }: { name: string; className?: string }) {
  return (
    <span
      role="img"
      aria-label={name}
      title={name}
      className={cn('inline-flex shrink-0 select-none items-center justify-center rounded-full font-bold', tone(name), className)}
    >
      {initials(name)}
    </span>
  );
}
