import { Star } from 'lucide-react';
import React from 'react';

import { plural } from '@/lib/format';

/** Overall score with its sample size, which matters as much as the score. */
export function Rating({ value, count }: { value: number | null; count?: number }) {
  if (value === null) return <span className="text-sm text-muted">No reviews yet</span>;
  return (
    <span className="inline-flex items-center gap-1 text-sm text-muted">
      <Star size={15} className="fill-star text-star" aria-hidden />
      <span className="font-bold text-foreground">{value.toFixed(1)}</span>
      <span className="sr-only">out of 5</span>
      {count !== undefined && <span>({plural(count, 'review')})</span>}
    </span>
  );
}
