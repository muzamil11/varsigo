import React from 'react';

/** Themed page background. */
export function Screen({ children, className }: { children: React.ReactNode; className?: string }) {
  return <div className={`min-h-full flex-1 bg-background ${className ?? ''}`}>{children}</div>;
}
