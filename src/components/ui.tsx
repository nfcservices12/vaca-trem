import { forwardRef, type ButtonHTMLAttributes, type InputHTMLAttributes, type ReactNode, type SelectHTMLAttributes, type TextareaHTMLAttributes } from 'react';
import { LuCircleAlert, LuLoaderCircle, LuRefreshCw } from 'react-icons/lu';

export const cx = (...c: (string | false | null | undefined)[]) => c.filter(Boolean).join(' ');

type Variant = 'primary' | 'dark' | 'outline' | 'ghost' | 'danger' | 'whatsapp';
const VARIANT: Record<Variant, string> = {
  primary: 'bg-blood text-white hover:bg-blood-dark shadow-sm',
  dark: 'bg-ink text-cream hover:bg-coal',
  outline: 'bg-paper text-ink ring-1 ring-inset ring-ink/15 hover:ring-ink/30 hover:bg-white',
  ghost: 'text-ink hover:bg-ink/5',
  danger: 'bg-paper text-blood ring-1 ring-inset ring-blood/30 hover:bg-blood hover:text-white',
  whatsapp: 'bg-[#1f8f4e] text-white hover:bg-[#187a41] shadow-sm',
};

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
  size?: 'sm' | 'md' | 'lg';
  loading?: boolean;
  icon?: ReactNode;
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  { variant = 'primary', size = 'md', loading, icon, className, children, disabled, ...rest },
  ref,
) {
  return (
    <button
      ref={ref}
      disabled={disabled || loading}
      className={cx(
        'inline-flex select-none items-center justify-center gap-2 rounded-full font-semibold transition active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50',
        size === 'sm' && 'h-9 px-3.5 text-sm',
        size === 'md' && 'h-11 px-5 text-[15px]',
        size === 'lg' && 'h-13 px-6 text-base',
        VARIANT[variant],
        className,
      )}
      {...rest}
    >
      {loading ? <LuLoaderCircle className="size-4 animate-spin" /> : icon}
      {children}
    </button>
  );
});

export function Spinner({ className }: { className?: string }) {
  return <LuLoaderCircle className={cx('animate-spin text-ash', className ?? 'size-6')} aria-label="Carregando" />;
}

export function PageLoader({ label = 'Carregando…' }: { label?: string }) {
  return (
    <div className="flex min-h-[40vh] flex-col items-center justify-center gap-3 text-ash" role="status">
      <Spinner />
      <span className="text-sm">{label}</span>
    </div>
  );
}

export function ErrorState({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return (
    <div className="mx-auto flex max-w-sm flex-col items-center gap-3 px-6 py-14 text-center" role="alert">
      <LuCircleAlert className="size-8 text-blood" />
      <p className="text-[15px] text-ink">{message}</p>
      {onRetry && (
        <Button variant="outline" size="sm" icon={<LuRefreshCw className="size-4" />} onClick={onRetry}>
          Tentar de novo
        </Button>
      )}
    </div>
  );
}

export function EmptyState({ icon, title, children }: { icon?: ReactNode; title: string; children?: ReactNode }) {
  return (
    <div className="flex flex-col items-center gap-2 px-6 py-14 text-center">
      {icon && <div className="mb-1 text-ash/70 [&>svg]:size-9">{icon}</div>}
      <p className="font-display text-xl text-ink">{title}</p>
      {children && <div className="max-w-xs text-sm text-ash">{children}</div>}
    </div>
  );
}

export function Badge({ children, tone = 'neutral', className }: { children: ReactNode; tone?: 'neutral' | 'sale' | 'demo' | 'off' | 'star'; className?: string }) {
  return (
    <span
      className={cx(
        'inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-bold uppercase tracking-wide',
        tone === 'neutral' && 'bg-ink/5 text-ink/70',
        tone === 'sale' && 'bg-blood text-white',
        tone === 'demo' && 'bg-brass/20 text-[#7a5a27] ring-1 ring-inset ring-brass/40',
        tone === 'off' && 'bg-ink/80 text-white',
        tone === 'star' && 'bg-ink text-bone',
        className,
      )}
    >
      {children}
    </span>
  );
}

const fieldBase =
  'w-full rounded-xl bg-paper px-3.5 text-[16px] text-ink ring-1 ring-inset ring-ink/15 placeholder:text-ash/60 transition focus:outline-none focus:ring-2 focus:ring-blood disabled:opacity-60';

export function Field({ label, hint, error, children, htmlFor, className }: { label: string; hint?: ReactNode; error?: string; children: ReactNode; htmlFor?: string; className?: string }) {
  return (
    <div className={cx('flex flex-col gap-1.5', className)}>
      <label htmlFor={htmlFor} className="text-sm font-semibold text-ink">
        {label}
      </label>
      {children}
      {error ? (
        <p className="text-[13px] font-medium text-blood">{error}</p>
      ) : hint ? (
        <p className="text-[13px] text-ash">{hint}</p>
      ) : null}
    </div>
  );
}

export const Input = forwardRef<HTMLInputElement, InputHTMLAttributes<HTMLInputElement> & { invalid?: boolean }>(function Input(
  { className, invalid, ...rest },
  ref,
) {
  return <input ref={ref} aria-invalid={invalid || undefined} className={cx(fieldBase, 'h-12', invalid && 'ring-2 ring-blood', className)} {...rest} />;
});

export function Textarea({ className, invalid, ...rest }: TextareaHTMLAttributes<HTMLTextAreaElement> & { invalid?: boolean }) {
  return <textarea aria-invalid={invalid || undefined} className={cx(fieldBase, 'min-h-24 py-3', invalid && 'ring-2 ring-blood', className)} {...rest} />;
}

export function Select({ className, invalid, children, ...rest }: SelectHTMLAttributes<HTMLSelectElement> & { invalid?: boolean }) {
  return (
    <select aria-invalid={invalid || undefined} className={cx(fieldBase, 'h-12 appearance-none bg-[length:16px] bg-[right_0.9rem_center] bg-no-repeat pr-10', invalid && 'ring-2 ring-blood', className)}
      style={{ backgroundImage: "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='%2375685e' stroke-width='2'%3E%3Cpath d='m6 9 6 6 6-6'/%3E%3C/svg%3E\")" }}
      {...rest}
    >
      {children}
    </select>
  );
}

export function Toggle({ checked, onChange, label, description, disabled }: { checked: boolean; onChange: (v: boolean) => void; label: string; description?: string; disabled?: boolean }) {
  return (
    <label className={cx('flex cursor-pointer items-start justify-between gap-4 py-1', disabled && 'cursor-not-allowed opacity-60')}>
      <span className="flex flex-col">
        <span className="text-[15px] font-semibold text-ink">{label}</span>
        {description && <span className="text-[13px] text-ash">{description}</span>}
      </span>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        aria-label={label}
        disabled={disabled}
        onClick={() => onChange(!checked)}
        className={cx('relative mt-0.5 h-7 w-12 shrink-0 rounded-full transition', checked ? 'bg-herb' : 'bg-ink/20')}
      >
        <span className={cx('absolute top-0.5 size-6 rounded-full bg-white shadow transition-all', checked ? 'left-[22px]' : 'left-0.5')} />
      </button>
    </label>
  );
}

export function Card({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={cx('rounded-[var(--radius-card)] bg-paper shadow-[var(--shadow-card)] ring-1 ring-ink/5', className)}>{children}</div>;
}
