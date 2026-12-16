'use client';

import { CheckCircle2, Star } from 'lucide-react';
import { useParams } from 'next/navigation';
import React, { useEffect, useId, useRef, useState } from 'react';

import {
  AnonymousToggle,
  BackLink,
  Button,
  ButtonLink,
  Combobox,
  ErrorNotice,
  Field,
  focusFirstError,
  INPUT_CLASS,
  PageHeader,
  PageShell,
  Screen,
  StateMessage,
} from '@/components';
import { formatCourse } from '@/features/courses/types';
import { fetchTeacherPublicById, submitReview } from '@/features/teachers/api';
import { METRIC_LABELS, type TeacherDetail, type TeacherQualityKey } from '@/features/teachers/data';
import { trackEvent } from '@/lib/analytics';
import { messageOf } from '@/lib/errors';
import { useAuthStore } from '@/store/authStore';

const MIN_COMMENT_LENGTH = 10;

const SCALES: { key: TeacherQualityKey; low: string; high: string }[] = [
  { key: 'teaching', low: 'Poor', high: 'Excellent' },
  { key: 'grading', low: 'Unfair', high: 'Very fair' },
  { key: 'attendance', low: 'Very strict', high: 'Very lenient' },
  { key: 'helpfulness', low: 'Hard to approach', high: 'Easy to approach' },
];

export default function AddReviewPage() {
  const { id: teacherId } = useParams<{ id: string }>();
  const userId = useAuthStore((s) => s.user?.id);
  const formRef = useRef<HTMLFormElement>(null);

  const [teacher, setTeacher] = useState<Pick<TeacherDetail, 'name' | 'courses'> | null | undefined>(
    undefined,
  );
  const [scores, setScores] = useState<Partial<Record<TeacherQualityKey, number>>>({});
  const [courseId, setCourseId] = useState('');
  const [comment, setComment] = useState('');
  const [isAnonymous, setIsAnonymous] = useState(false);
  const [checked, setChecked] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // The form works without the teacher's name and courses, so a failed lookup
  // doesn't stop someone from writing a review.
  useEffect(() => {
    fetchTeacherPublicById(teacherId)
      .then(setTeacher)
      .catch(() => setTeacher(undefined));
  }, [teacherId]);

  const commentError =
    checked && comment.trim().length < MIN_COMMENT_LENGTH
      ? `Write at least ${MIN_COMMENT_LENGTH} characters.`
      : null;

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setChecked(true);
    const { teaching, grading, attendance, helpfulness } = scores;
    if (
      !userId ||
      !teaching ||
      !grading ||
      !attendance ||
      !helpfulness ||
      comment.trim().length < MIN_COMMENT_LENGTH
    ) {
      focusFirstError(formRef.current);
      return;
    }
    setSubmitting(true);
    setError(null);
    try {
      await submitReview({
        teacherId,
        courseId: courseId || null,
        userId,
        teachingScore: teaching,
        gradingScore: grading,
        attendanceScore: attendance,
        helpfulnessScore: helpfulness,
        comment: comment.trim(),
        isAnonymous,
      });
      trackEvent('review_submitted');
      setSubmitted(true);
      window.scrollTo(0, 0);
    } catch (err) {
      setError(messageOf(err));
      setSubmitting(false);
    }
  };

  if (teacher === null) {
    return (
      <Screen>
        <StateMessage
          icon={Star}
          as="h1"
          title="This teacher isn’t listed"
          subtitle="They may have been removed."
        >
          <ButtonLink href="/teachers" label="See all teachers" />
        </StateMessage>
      </Screen>
    );
  }

  if (submitted) {
    return (
      <Screen>
        <StateMessage
          icon={CheckCircle2}
          as="h1"
          title="Thanks, your review is in"
          subtitle="New reviews are normally checked by an admin first. Until it’s approved, you’ll see yours on the teacher’s page marked as visible only to you."
        >
          <ButtonLink href={`/teachers/${teacherId}`} label="Back to teacher" />
        </StateMessage>
      </Screen>
    );
  }

  return (
    <Screen>
      <PageShell narrow>
        <BackLink href={`/teachers/${teacherId}`} label={teacher?.name ?? 'Back to teacher'} />
        <PageHeader
          title={teacher ? `Review ${teacher.name}` : 'Write a review'}
          description="Describe the teaching, not the person. Reviews are checked before other students see them."
        />
        <form ref={formRef} onSubmit={submit} noValidate className="space-y-8">
          <div className="space-y-7">
            {SCALES.map((scale) => (
              <ScoreField
                key={scale.key}
                label={METRIC_LABELS[scale.key]}
                low={scale.low}
                high={scale.high}
                value={scores[scale.key] ?? 0}
                onChange={(value) => setScores((current) => ({ ...current, [scale.key]: value }))}
                error={checked && !scores[scale.key]}
              />
            ))}
          </div>
          {teacher && teacher.courses.length > 0 && (
            <Field label="Course you took" optional>
              {(props) => (
                <Combobox
                  {...props}
                  value={courseId}
                  onChange={setCourseId}
                  options={[
                    { value: '', label: 'Not about one course' },
                    ...teacher.courses.map((c) => ({ value: c.id, label: formatCourse(c) })),
                  ]}
                />
              )}
            </Field>
          )}
          <Field
            label="Your review"
            hint="What helped, what didn’t, and what you wish you’d known before registering."
            error={commentError}
            required
          >
            {(props) => (
              <textarea
                {...props}
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                rows={6}
                className={INPUT_CLASS}
              />
            )}
          </Field>
          <AnonymousToggle checked={isAnonymous} onChange={setIsAnonymous} />
          <ErrorNotice message={error} />
          <Button type="submit" label="Submit review" loading={submitting} />
        </form>
      </PageShell>
    </Screen>
  );
}

/** Five radio buttons drawn as stars, so arrow keys work. */
function ScoreField({
  label,
  low,
  high,
  value,
  onChange,
  error,
}: {
  label: string;
  low: string;
  high: string;
  value: number;
  onChange: (value: number) => void;
  error: boolean;
}) {
  const id = useId();
  return (
    <fieldset aria-describedby={error ? `${id}-error` : undefined}>
      <legend className="text-sm font-semibold text-foreground">{label}</legend>
      <div className="mt-1 flex flex-wrap items-center gap-x-4 gap-y-1">
        <div className="-ml-2 flex">
          {[1, 2, 3, 4, 5].map((score) => (
            <label
              key={score}
              className="flex h-11 w-11 cursor-pointer items-center justify-center rounded-control hover:bg-inset has-focus-visible:outline-2 has-focus-visible:outline-link"
            >
              <input
                type="radio"
                name={id}
                value={score}
                checked={score === value}
                onChange={() => onChange(score)}
                data-invalid={error || undefined}
                aria-label={`${score} out of 5${score === 1 ? `, ${low}` : score === 5 ? `, ${high}` : ''}`}
                className="sr-only"
              />
              <Star
                size={26}
                className={score <= value ? 'fill-star text-star' : 'text-control'}
                aria-hidden
              />
            </label>
          ))}
        </div>
        <span className="text-sm text-muted">
          {value ? `${value} of 5` : `1 is ${low.toLowerCase()}, 5 is ${high.toLowerCase()}`}
        </span>
      </div>
      {error && (
        <p id={`${id}-error`} className="mt-1 text-sm text-danger">
          Choose a score.
        </p>
      )}
    </fieldset>
  );
}
