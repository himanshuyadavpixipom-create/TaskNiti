import { forwardRef } from 'react';
import { cn } from '@/lib/utils';

type Variant = 'primary' | 'secondary' | 'ghost' | 'outline' | 'danger';
type Size = 'sm' | 'md' | 'lg' | 'icon';

const VARIANTS: Record<Variant, string> = {
  primary: 'bg-primary text-primary-fg hover:bg-primary-hover active:bg-primary-pressed',
  secondary: 'bg-secondary text-secondary-fg hover:bg-secondary-hover',
  ghost: 'bg-transparent text-ink hover:bg-surface-hover',
  outline: 'border border-line bg-surface text-ink hover:bg-surface-hover',
  danger: 'bg-danger-bg text-danger-fg hover:brightness-95',
};

const SIZES: Record<Size, string> = {
  sm: 'h-8 px-3 text-[13px] gap-1.5 pointer-coarse:h-10',
  md: 'h-10 px-4 text-sm gap-2 pointer-coarse:h-11',
  lg: 'h-12 px-6 text-[15px] gap-2',
  icon: 'h-9 w-9 p-0 pointer-coarse:h-11 pointer-coarse:w-11',
};

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
  size?: Size;
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  { variant = 'outline', size = 'md', className, type = 'button', ...props },
  ref,
) {
  return (
    <button
      ref={ref}
      type={type}
      className={cn(
        'inline-flex shrink-0 items-center justify-center whitespace-nowrap rounded-lg font-semibold transition-colors duration-150 disabled:pointer-events-none disabled:opacity-50',
        VARIANTS[variant],
        SIZES[size],
        className,
      )}
      {...props}
    />
  );
});

export const IconButton = forwardRef<HTMLButtonElement, ButtonProps & { label: string }>(function IconButton(
  { label, className, variant = 'ghost', ...props },
  ref,
) {
  return (
    <Button
      ref={ref}
      variant={variant}
      aria-label={label}
      title={label}
      size="icon"
      className={className}
      {...props}
    />
  );
});
