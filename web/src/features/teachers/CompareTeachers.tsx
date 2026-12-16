'use client';

import { CloudOff } from 'lucide-react';
import Link from 'next/link';
import React, { useCallback, useEffect, useState } from 'react';

import {
  BackLink,
  Badge,
  ButtonLink,
  CardSkeletonList,
  PageHeader,
  PageShell,
  Rating,
  StateMessage,
} from '@/components';
import { messageOf } from '@/lib/errors';
import { plural } from '@/lib/format';
import { fetchTeachersForCompare } from './api';
import {
  breakdownMetricValue,
  computeMetricWinnerId,
  computeOverallWinnerId,
  summarizeForCompare,
} from './compare';
import {
  METRIC_LABELS,
  MIN_REVIEWS_FOR_QUALITY_TAG,
  type TeacherDetail,
  type TeacherListItem,
  type TeacherQualityKey,
} from './data';
import { ReviewItem } from './ReviewItem';
import { ScoreBar } from './ScoreBar';

const REVIEWS_SHOWN = 3;

/** Always receives at least two teachers; the page redirects otherwise. */
export function CompareTeachers({ teachers }: { teachers: TeacherListItem[] }) {
  const topId = computeOverallWinnerId(teachers);
  const ids = teachers.map((t) => t.id).join(',');
  const rows: { label: string; best: string | null; value: (t: TeacherListItem) => number | null }[] =
    [
      { label: 'Overall', best: topId, value: (t) => t.rating },
      ...(Object.keys(METRIC_LABELS) as TeacherQualityKey[]).map((key) => ({
        label: METRIC_LABELS[key],
        best: computeMetricWinnerId(teachers, key),
        value: (t: TeacherListItem) => breakdownMetricValue(t.breakdown, key),
      })),
    ];

  return (
    <PageShell>
      <BackLink href="/teachers" label="All teachers" />
      <PageHeader
        title="Compare teachers"
        description={`Scores are out of 5. The highest is marked only between teachers with ${MIN_REVIEWS_FOR_QUALITY_TAG} or more reviews, and never on a tie.`}
        actions={
          <ButtonLink href={`/teachers?compare=${ids}`} label="Change teachers" variant="ghost" />
        }
      />

      <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {teachers.map((teacher) => (
          <li key={teacher.id}>
            <Link
              href={`/teachers/${teacher.id}`}
              className="flex h-full flex-col rounded-surface border border-line bg-card p-4 hover:bg-inset"
            >
              <span className="font-bold text-foreground">{teacher.name}</span>
              <span className="mb-3 mt-0.5 text-sm text-muted">{teacher.department}</span>
              <span className="mt-auto">
                <Rating value={teacher.rating} count={teacher.reviewCount} />
              </span>
            </Link>
          </li>
        ))}
      </ul>

      <div className="mt-8 grid gap-x-10 gap-y-8 rounded-surface border border-line bg-card p-4 sm:p-6 md:grid-cols-2">
        {rows.map((row) => (
          <section key={row.label}>
            <h2 className="mb-3 font-bold text-foreground">{row.label}</h2>
            <div className="space-y-2.5">
              {teachers.map((teacher) => (
                <ScoreBar
                  key={teacher.id}
                  value={row.value(teacher)}
                  label={
                    <span className="flex flex-wrap items-center gap-x-2">
                      {teacher.name}
                      {teacher.id === row.best && <Badge tone="ok">Highest</Badge>}
                    </span>
                  }
                />
              ))}
            </div>
          </section>
        ))}
      </div>

      <CompareReviews ids={ids} />
    </PageShell>
  );
}

function CompareReviews({ ids }: { ids: string }) {
  const [teachers, setTeachers] = useState<TeacherDetail[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      setTeachers(await fetchTeachersForCompare(ids.split(',')));
      setError(null);
    } catch (err) {
      setError(messageOf(err));
    }
  }, [ids]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- state is set after the request resolves
    void load();
  }, [load]);

  return (
    <section className="mt-10">
      <h2 className="mb-4 text-xl font-bold text-foreground">What students say</h2>
      {!teachers ? (
        error ? (
          <StateMessage
            icon={CloudOff}
            title="We couldn’t load the reviews"
            subtitle={error}
            onRetry={load}
          />
        ) : (
          <CardSkeletonList count={2} />
        )
      ) : (
        <div className="grid items-start gap-4 md:grid-cols-2">
          {teachers.map((teacher) => {
            const { positive, neutral, negative } = summarizeForCompare(teacher);
            return (
              <div key={teacher.id} className="rounded-surface border border-line bg-card p-4 sm:p-5">
                <h3 className="font-bold text-foreground">{teacher.name}</h3>
                {teacher.reviewCount === 0 ? (
                  <p className="mt-1 text-muted">No reviews yet.</p>
                ) : (
                  <>
                    <p className="mt-1 text-sm text-muted">
                      {positive} positive, {neutral} mixed, {negative} negative
                    </p>
                    <div className="mt-4 space-y-5 divide-y divide-line [&>*+*]:pt-5">
                      {teacher.reviews.slice(0, REVIEWS_SHOWN).map((review) => (
                        <ReviewItem key={review.id} review={review} compact />
                      ))}
                    </div>
                    {teacher.reviews.length > REVIEWS_SHOWN && (
                      <Link
                        href={`/teachers/${teacher.id}`}
                        className="mt-4 inline-flex min-h-9 items-center text-sm font-semibold text-link hover:underline"
                      >
                        Read all {plural(teacher.reviews.length, 'review')}
                      </Link>
                    )}
                  </>
                )}
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
