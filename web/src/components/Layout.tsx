import { ChevronLeft } from 'lucide-react';
import Link from 'next/link';
import React from 'react';

export const APP_CONTAINER_CLASS = 'mx-auto w-full max-w-[1200px] px-4 sm:px-6';

/** Page container. Every page lines up with the header; `narrow` keeps forms
 *  and long text to a readable width without moving that left edge. */
export function PageShell({
  children,
  narrow = false,
  className = '',
}: {
  children: React.ReactNode;
  narrow?: boolean;
  className?: string;
}) {
  return (
    <div className={`animate-fade-in ${APP_CONTAINER_CLASS} py-8 sm:py-10 ${className}`}>
      {narrow ? <div className="max-w-[768px]">{children}</div> : children}
    </div>
  );
}

export function BackLink({ href, label }: { href: string; label: string }) {
  return (
    <Link
      href={href}
      className="-ml-1 mb-4 inline-flex min-h-9 items-center gap-1 text-sm font-semibold text-link hover:underline"
    >
      <ChevronLeft size={17} aria-hidden />
      {label}
    </Link>
  );
}

/** The page's one h1, a plain-language line under it, and its main action. */
export function PageHeader({
  title,
  description,
  actions,
}: {
  title: string;
  description?: React.ReactNode;
  actions?: React.ReactNode;
}) {
  return (
    <div className="mb-6 flex flex-col gap-4 sm:mb-8 sm:flex-row sm:items-end sm:justify-between">
      <div className="min-w-0">
        <h1 className="text-[1.75rem] font-bold leading-tight tracking-tight text-foreground sm:text-4xl">
          {title}
        </h1>
        {description && (
          <p className="mt-2 max-w-2xl text-base leading-7 text-muted">{description}</p>
        )}
      </div>
      {actions && <div className="flex shrink-0 flex-wrap gap-2">{actions}</div>}
    </div>
  );
}

export function SectionHeading({
  title,
  href,
  linkLabel,
}: {
  title: string;
  href?: string;
  linkLabel?: string;
}) {
  return (
    <div className="mb-4 flex items-baseline justify-between gap-4">
      <h2 className="text-xl font-bold text-foreground">{title}</h2>
      {href && (
        <Link href={href} className="shrink-0 text-sm font-semibold text-link hover:underline">
          {linkLabel}
        </Link>
      )}
    </div>
  );
}
