import { cn } from '@/lib/utils';

/** TaskNiti app icon: lime squircle, teal T and check. Geometry: docs/guidelines/logo-usage.md */
export function BrandIcon({ className = 'h-8 w-8', bare = false }: { className?: string; bare?: boolean }) {
  return (
    <svg viewBox="0 0 512 512" className={cn('shrink-0', className)} fill="none" aria-hidden="true" focusable="false">
      {!bare && <rect width="512" height="512" rx="115" fill="#C9F136" />}
      <g fill={bare ? 'currentColor' : '#123738'}>
        <rect x="116" y="112" width="280" height="62" rx="20" />
        <rect x="226" y="140" width="60" height="214" rx="20" />
      </g>
      <polyline points="146,304 210,366 374,236" stroke={bare ? 'var(--bg)' : '#C9F136'} strokeWidth="86" strokeLinecap="round" strokeLinejoin="round" />
      <polyline points="146,304 210,366 374,236" stroke={bare ? 'currentColor' : '#123738'} strokeWidth="58" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

/** Icon + "Task" (regular) + "Niti" (extra bold). */
export function BrandLogo({
  className,
  onDark = false,
  iconOnly = false,
  size = 'md',
}: {
  className?: string;
  onDark?: boolean;
  iconOnly?: boolean;
  size?: 'sm' | 'md' | 'lg';
}) {
  const icon = size === 'lg' ? 'h-10 w-10' : size === 'sm' ? 'h-7 w-7' : 'h-8 w-8';
  const text = size === 'lg' ? 'text-[28px]' : size === 'sm' ? 'text-lg' : 'text-[22px]';
  return (
    <span className={cn('inline-flex items-center gap-2.5', className)}>
      <BrandIcon className={icon} />
      {!iconOnly && (
        <span className={cn('leading-none tracking-tight', text, onDark ? 'text-white' : 'text-ink')} aria-label="TaskNiti">
          <span className="font-normal">Task</span>
          <span className="font-extrabold">Niti</span>
        </span>
      )}
    </span>
  );
}
