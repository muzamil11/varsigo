import React from 'react';

import { Rating } from '@/components';
import { formatCourse } from '@/features/courses/types';
import { METRIC_LABELS, reviewOverall, type TeacherQualityKey, type TeacherReview } from './data';

const KEYS = Object.keys(METRIC_LABELS) as TeacherQualityKey[];

/** One student review, used on the teacher page and in comparisons. */
export function ReviewItem({
  review,
  children,
  compact = false,
}: {
  review: TeacherReview;
  children?: React.ReactNode;
  compact?: boolean;
}) {
  return (
    <article>
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1">
        <p className="text-sm text-muted">
          <span className="font-semibold text-foreground">{review.author}</span>
          {' · '}
          {review.createdAt}
          {review.course && ` · ${formatCourse(review.course)}`}
        </p>
        <Rating value={reviewOverall(review)} />
      </div>
      {review.comment && (
        <p className="mt-2 max-w-4xl whitespace-pre-line leading-7 text-foreground [overflow-wrap:anywhere]">
          {review.comment}
        </p>
      )}
      <div className="mt-2 flex flex-wrap items-center justify-between gap-x-6 gap-y-1">
        {!compact && (
          <ul className="flex flex-wrap gap-x-4 gap-y-1 text-sm text-muted">
            {KEYS.map((key) => (
              <li key={key}>
                {METRIC_LABELS[key]}{' '}
                <span className="font-semibold text-foreground">
                  {review[key] > 0 ? `${review[key]}/5` : 'not rated'}
                </span>
              </li>
            ))}
          </ul>
        )}
        {children}
      </div>
    </article>
  );
}
