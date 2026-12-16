'use client';

import { Check } from 'lucide-react';
import React, { useState } from 'react';

import { Badge, Button, ConfirmDialog, ErrorNotice, StateMessage } from '@/components';
import { approveReview, fetchPendingReviews, rejectReview } from '@/features/admin/api';
import type { AdminReview } from '@/features/admin/data';
import {
  AdminHeading,
  AdminLoad,
  LIST_CLASS,
  ROW_CLASS,
  useAdminData,
  useRowAction,
} from '@/features/admin/ui';

const FLAG_LABELS: Record<string, string> = {
  thin_comment: 'Very short',
  repeated_characters: 'Repeated characters',
  mostly_caps: 'Mostly capitals',
  possible_abuse: 'Possible abuse',
};

const score = (value: number | null) => (value ? `${value}/5` : 'not rated');

export default function AdminReviewsPage() {
  const state = useAdminData(fetchPendingReviews);
  const { busyId, error, run } = useRowAction(state.reload);
  const [deleting, setDeleting] = useState<AdminReview | null>(null);

  return (
    <>
      <AdminHeading title="Reviews">
        New reviews, and published ones that students have reported.
      </AdminHeading>
      <ErrorNotice message={error} className="mb-4" />
      <AdminLoad state={state} what="the reviews">
        {(reviews) =>
          reviews.length === 0 ? (
            <StateMessage icon={Check} title="Nothing waiting" />
          ) : (
            <ul className={LIST_CLASS}>
              {reviews.map((review) => (
                <li key={review.id} className={ROW_CLASS}>
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="font-bold text-foreground">{review.teacherName}</h3>
                      {review.approved && <Badge tone="neutral">Published</Badge>}
                      {review.reported && <Badge tone="danger">Reported</Badge>}
                      {review.qualityFlags.map((flag) => (
                        <Badge key={flag} tone="warn">
                          {FLAG_LABELS[flag] ?? flag}
                        </Badge>
                      ))}
                    </div>
                    <p className="mt-0.5 text-sm text-muted">
                      {[review.submittedBy, review.createdAt, review.courseName]
                        .filter(Boolean)
                        .join(' · ')}
                    </p>
                    {review.comment && (
                      <p className="mt-2 whitespace-pre-line leading-7 text-foreground [overflow-wrap:anywhere]">
                        {review.comment}
                      </p>
                    )}
                    <p className="mt-2 text-sm text-muted">
                      Teaching {score(review.teachingScore)} · Grading {score(review.gradingScore)} ·
                      Attendance {score(review.attendanceScore)} · Approachability{' '}
                      {score(review.helpfulnessScore)}
                    </p>
                  </div>
                  <div className="flex shrink-0 gap-2">
                    <Button
                      label={review.approved ? 'Keep' : 'Approve'}
                      ariaLabel={`${review.approved ? 'Keep' : 'Approve'} review of ${review.teacherName}`}
                      size="sm"
                      loading={busyId === review.id}
                      onPress={() => run(review.id, () => approveReview(state.email, review.id))}
                    />
                    <Button
                      label="Delete"
                      ariaLabel={`Delete review of ${review.teacherName}`}
                      size="sm"
                      variant="danger"
                      disabled={busyId === review.id}
                      onPress={() => setDeleting(review)}
                    />
                  </div>
                </li>
              ))}
            </ul>
          )
        }
      </AdminLoad>
      {deleting && (
        <ConfirmDialog
          title={`Delete this review of ${deleting.teacherName}?`}
          confirmLabel="Delete review"
          onClose={() => setDeleting(null)}
          onConfirm={async () => {
            await rejectReview(state.email, deleting.id);
            await state.reload();
          }}
        >
          It’s removed for good, and the student isn’t told.
        </ConfirmDialog>
      )}
    </>
  );
}
