import type { LucideIcon } from 'lucide-react';
import Link from 'next/link';
import React from 'react';

type Variant = 'primary' | 'ghost' | 'danger';
type Size = 'md' | 'sm';

const BASE =
  'inline-flex items-center justify-center gap-2 rounded-control font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-55';
const SIZES: Record<Size, string> = {
  md: 'min-h-11 px-5 py-2 text-[0.9375rem]',
  sm: 'min-h-9 px-3 py-1.5 text-sm',
};
const VARIANTS: Record<Variant, string> = {
  primary: 'bg-accent text-white enabled:hover:bg-accent-strong [a&]:hover:bg-accent-strong',
  ghost: 'border border-line bg-card text-foreground enabled:hover:bg-inset [a&]:hover:bg-inset',
  danger: 'border border-danger/40 bg-danger-soft text-danger enabled:hover:border-danger',
};

function classes(variant: Variant, size: Size, className?: string) {
  return `${BASE} ${SIZES[size]} ${VARIANTS[variant]} ${className ?? ''}`;
}

interface SharedProps {
  label: string;
  icon?: LucideIcon;
  variant?: Variant;
  size?: Size;
  className?: string;
}

interface ButtonProps extends SharedProps {
  onPress?: () => void;
  disabled?: boolean;
  loading?: boolean;
  type?: 'button' | 'submit';
  /** Accessible name when the visible label needs more context in a list. */
  ariaLabel?: string;
}

export function Button({
  label,
  icon: Icon,
  onPress,
  variant = 'primary',
  size = 'md',
  disabled = false,
  loading = false,
  className,
  type = 'button',
  ariaLabel,
}: ButtonProps) {
  return (
    <button
      type={type}
      onClick={onPress}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      aria-label={ariaLabel}
      className={classes(variant, size, className)}
    >
      {loading ? (
        <span
          aria-hidden
          className="h-4 w-4 animate-spin rounded-full border-2 border-current border-r-transparent"
        />
      ) : (
        Icon && <Icon size={size === 'sm' ? 15 : 17} aria-hidden />
      )}
      {label}
    </button>
  );
}

interface ButtonLinkProps extends SharedProps {
  href: string;
  /** Opens another site, or a file, in a new tab. */
  external?: boolean;
  ariaLabel?: string;
}

/** A link that looks like a button. Use this for navigation instead of
 *  wrapping a Button in a Link, which nests two interactive elements. */
export function ButtonLink({
  label,
  icon: Icon,
  href,
  external = false,
  variant = 'primary',
  size = 'md',
  className,
  ariaLabel,
}: ButtonLinkProps) {
  const content = (
    <>
      {Icon && <Icon size={size === 'sm' ? 15 : 17} aria-hidden />}
      {label}
    </>
  );
  const shared = { className: classes(variant, size, className), 'aria-label': ariaLabel };
  return external ? (
    <a href={href} target="_blank" rel="noopener noreferrer" {...shared}>
      {content}
    </a>
  ) : (
    <Link href={href} {...shared}>
      {content}
    </Link>
  );
}
