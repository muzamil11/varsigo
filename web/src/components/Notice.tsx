'use client';

import { AlertTriangle, CheckCircle2, Info } from 'lucide-react';
import React from 'react';

import { isSessionExpired } from '@/lib/edgeFunction';
import { Button } from './Button';
import { SignInLink } from './SignInLink';

const TONES = {
  info: { box: 'border-line bg-inset text-foreground', icon: Info },
  ok: { box: 'border-ok/30 bg-ok-soft text-ok', icon: CheckCircle2 },
  warn: { box: 'border-warn/30 bg-warn-soft text-warn', icon: AlertTriangle },
  danger: { box: 'border-danger/30 bg-danger-soft text-danger', icon: AlertTriangle },
};

interface NoticeProps {
  tone?: keyof typeof TONES;
  children: React.ReactNode;
  onRetry?: () => void;
  className?: string;
}

/** Inline feedback beside the thing it is about. */
export function Notice({ tone = 'info', children, onRetry, className }: NoticeProps) {
  const { box, icon: Icon } = TONES[tone];
  return (
    <div
      role={tone === 'danger' ? 'alert' : 'status'}
      className={`flex items-start gap-2.5 rounded-control border px-3.5 py-3 text-sm leading-6 ${box} ${className ?? ''}`}
    >
      <Icon size={17} className="mt-1 shrink-0" aria-hidden />
      <div className="min-w-0 flex-1">{children}</div>
      {onRetry && <Button label="Try again" size="sm" variant="ghost" onPress={onRetry} />}
    </div>
  );
}

/** Failure message for an action. Offers sign-in when that is the remedy. */
export function ErrorNotice({
  message,
  onRetry,
  className,
}: {
  message: string | null;
  onRetry?: () => void;
  className?: string;
}) {
  if (!message) return null;
  const expired = isSessionExpired(message);
  return (
    <Notice tone="danger" onRetry={expired ? undefined : onRetry} className={className}>
      {message}{' '}
      {expired && <SignInLink className="font-semibold underline">Sign in again</SignInLink>}
    </Notice>
  );
}
