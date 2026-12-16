import type { LucideIcon } from 'lucide-react';
import React from 'react';

import { isSessionExpired } from '@/lib/edgeFunction';
import { Button } from './Button';
import { SignInLink } from './SignInLink';

interface StateMessageProps {
  icon: LucideIcon;
  title: string;
  subtitle?: string;
  retryLabel?: string;
  onRetry?: () => void;
  /** Set when this is the page's only heading, e.g. 404. */
  as?: 'h1' | 'p';
  children?: React.ReactNode;
}

/** Empty and failed states for a whole list or page. */
export function StateMessage({
  icon: Icon,
  title,
  subtitle,
  retryLabel = 'Try again',
  onRetry,
  as: Title = 'p',
  children,
}: StateMessageProps) {
  const expired = isSessionExpired(subtitle);
  return (
    <div className="flex flex-col items-center px-6 py-14 text-center">
      <span className="flex h-12 w-12 items-center justify-center rounded-full bg-inset text-muted">
        <Icon size={22} aria-hidden />
      </span>
      <Title className="mt-4 text-lg font-bold text-foreground">{title}</Title>
      {subtitle && <p className="mt-1 max-w-md leading-7 text-muted">{subtitle}</p>}
      {expired ? (
        <SignInLink className="mt-5 inline-flex min-h-11 items-center rounded-control bg-accent px-5 font-semibold text-white hover:bg-accent-strong">
          Sign in again
        </SignInLink>
      ) : (
        onRetry && <Button label={retryLabel} variant="ghost" onPress={onRetry} className="mt-5" />
      )}
      {children && <div className="mt-5 flex flex-wrap justify-center gap-2">{children}</div>}
    </div>
  );
}
