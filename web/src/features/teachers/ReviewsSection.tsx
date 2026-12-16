'use client';

import { CloudOff, Flag, MessageCircle, PenLine, Star } from 'lucide-react';
import React, { useCallback, useEffect, useState } from 'react';

import {
  Badge,
  ButtonLink,
  Card,
  CardSkeletonList,
  ConfirmDialog,
  Rating,
  StateMessage,
} from '@/components';
import { messageOf } from '@/lib/errors';
import { useAuthStore } from '@/store/authStore';
import { fetchTeacherById, reportReview } from './api';
import { breakdownMetricValue } from './compare';
import { METRIC_LABELS, type TeacherDetail, type TeacherQualityKey } from './data';
import { ReviewItem } from './ReviewItem';
import { ScoreBar } from './ScoreBar';

/** Scores and review text. Loaded in the browser, so review content is never
 *  in the HTML sent to someone who isn't signed in. */
export function ReviewsSection({ teacherId }: { teacherId: string }) {
  const userId = useAuthStore((s) => s.user?.id);
  const [detail, setDetail] = useState<TeacherDetail | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [reporting, setReporting] = useState<string | null>(null);
  const [reported, setReported] = useState<Set<string>>(new Set());

  const load = useCallback(async () => {
    try {
      setDetail(await fetchTeacherById(teacherId, userId));
      setError(null);
    } catch (err) {
      setError(messageOf(err));
    }
  }, [teacherId, userId]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- state is set after the request resolves
    void load();
  }, [load]);

  if (!detail) {
    return error ? (
      <StateMessage
        icon={CloudOff}
        title="We couldn’t load the reviews"
        subtitle={error}
        onRetry={load}
      />
    ) : (
      <CardSkeletonList count={3} />
    );
  }

  return (
    <>
      <Card className="grid gap-6 md:grid-cols-[auto_minmax(0,1fr)] md:gap-10">
        <div>
          <Rating value={detail.rating} count={detail.reviewCount} />
          <div className="mt-4 flex flex-wrap gap-2 md:flex-col">
            <ButtonLink
              href={`/teachers/${teacherId}/add-review`}
              icon={PenLine}
              label="Write a review"
            />
            <ButtonLink
              href={`/questions?askTeacherId=${teacherId}&askTeacherName=${encodeURIComponent(detail.name)}&openAsk=1`}
              icon={MessageCircle}
              label="Ask a question"
              variant="ghost"
            />
          </div>
        </div>
        {detail.breakdown && (
          <div className="space-y-3 self-center">
            {(Object.keys(METRIC_LABELS) as TeacherQualityKey[]).map((key) => (
              <ScoreBar
                key={key}
                label={METRIC_LABELS[key]}
                value={breakdownMetricValue(detail.breakdown, key)}
              />
            ))}
          </div>
        )}
      </Card>

      {detail.myPendingReviews.length > 0 && (
        <section className="mt-8">
          <h2 className="mb-3 text-xl font-bold text-foreground">Your reviews awaiting approval</h2>
          <div className="space-y-5 rounded-surface border border-line bg-card p-4 sm:p-5">
            {detail.myPendingReviews.map((review) => (
              <ReviewItem key={review.id} review={review}>
                <Badge tone="warn">Only you can see this</Badge>
              </ReviewItem>
            ))}
          </div>
        </section>
      )}

      <section className="mt-8">
        <h2 className="mb-3 text-xl font-bold text-foreground">Student reviews</h2>
        {detail.reviews.length === 0 ? (
          <div className="rounded-surface border border-line bg-card">
            <StateMessage
              icon={Star}
              title="No reviews yet"
              subtitle="Taken a course with this teacher? Your review helps the next batch choose."
            />
          </div>
        ) : (
          <ul className="divide-y divide-line rounded-surface border border-line bg-card">
            {detail.reviews.map((review) => (
              <li key={review.id} className="p-4 sm:p-5">
                <ReviewItem review={review}>
                  {reported.has(review.id) ? (
                    <span role="status" className="text-sm text-muted">
                      Reported. An admin will look at it.
                    </span>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setReporting(review.id)}
                      aria-label={`Report the review by ${review.author}, ${review.createdAt}`}
                      className="inline-flex min-h-8 items-center gap-1.5 text-sm text-muted hover:text-foreground hover:underline"
                    >
                      <Flag size={14} aria-hidden />
                      Report
                    </button>
                  )}
                </ReviewItem>
              </li>
            ))}
          </ul>
        )}
      </section>

      {reporting && (
        <ConfirmDialog
          title="Report this review?"
          confirmLabel="Report review"
          onClose={() => setReporting(null)}
          onConfirm={async () => {
            await reportReview(reporting);
            setReported((prev) => new Set(prev).add(reporting));
          }}
        >
          Report abuse, personal details or spam. An admin will check it; the review stays up until
          then. Disagreeing with it isn’t a reason to report.
        </ConfirmDialog>
      )}
    </>
  );
}
