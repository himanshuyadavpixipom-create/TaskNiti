import { cn } from '@/lib/utils';

export function PageHeader({
  title,
  subtitle,
  actions,
  leading,
  className,
}: {
  title: string;
  subtitle?: string;
  actions?: React.ReactNode;
  leading?: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={cn('flex flex-wrap items-start justify-between gap-x-4 gap-y-3', className)}>
      <div className="flex min-w-0 items-center gap-3">
        {leading}
        <div className="min-w-0">
          <h1 className="text-2xl font-extrabold leading-tight tracking-tight text-ink sm:text-[28px]">{title}</h1>
          {subtitle && <p className="mt-0.5 text-sm text-muted sm:text-[15px]">{subtitle}</p>}
        </div>
      </div>
      {actions && <div className="flex items-center gap-2">{actions}</div>}
    </div>
  );
}

export function Page({ children, wide = false, className }: { children: React.ReactNode; wide?: boolean; className?: string }) {
  return (
    <div className={cn('mx-auto w-full px-4 pb-6 pt-5 sm:px-6 sm:pt-7 lg:px-8', wide ? 'max-w-[2000px]' : 'max-w-[1240px] 3xl:max-w-[1440px]', className)}>{children}</div>
  );
}

export function Skeleton({ className }: { className?: string }) {
  return <div className={cn('skeleton', className)} aria-hidden="true" />;
}
