import React from 'react';

/** Plain surface with a hairline border. */
export function Card({ className, ...rest }: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={`rounded-surface border border-line bg-card p-4 sm:p-5 ${className ?? ''}`}
      {...rest}
    />
  );
}
