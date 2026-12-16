'use client';

import { CheckCircle2, CloudOff, Flag, MessageCircleOff } from 'lucide-react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import React, { useCallback, useEffect, useRef, useState } from 'react';

import {
  AnonymousToggle,
  BackLink,
  Badge,
  Button,
  ButtonLink,
  CardSkeletonList,
  ConfirmDialog,
  ErrorNotice,
  Field,
  focusFirstError,
  INPUT_CLASS,
  PageShell,
  Screen,
  StateMessage,
} from '@/components';
import {
  fetchQuestionById,
  reportAnswer,
  reportQuestion,
  submitAnswer,
  toggleAnswerVote,
  toggleQuestionVote,
} from '@/features/questions/api';
import { MIN_ANSWER_LENGTH, type QuestionDetail } from '@/features/questions/data';
import { VoteButton } from '@/features/questions/VoteButton';
import { trackEvent } from '@/lib/analytics';
import { messageOf } from '@/lib/errors';
import { plural } from '@/lib/format';
import { useAuthStore } from '@/store/authStore';

type Target = { kind: 'question' } | { kind: 'answer'; id: string };

export default function QuestionDetailPage() {
  const { id } = useParams<{ id: string }>();
  const userId = useAuthStore((s) => s.user?.id);

  const [question, setQuestion] = useState<QuestionDetail | null | undefined>(undefined);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [voteError, setVoteError] = useState<string | null>(null);
  const [reporting, setReporting] = useState<Target | null>(null);

  const load = useCallback(async () => {
    try {
      setQuestion(await fetchQuestionById(id, userId));
      setLoadError(null);
    } catch (err) {
      setLoadError(messageOf(err));
    }
  }, [id, userId]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- state is set after the request resolves
    void load();
  }, [load]);

  const patch = (changes: Partial<QuestionDetail>) =>
    setQuestion((current) => (current ? { ...current, ...changes } : current));
  const patchAnswer = (answerId: string, changes: Partial<QuestionDetail['answers'][number]>) =>
    setQuestion((current) =>
      current
        ? {
            ...current,
            answers: current.answers.map((a) => (a.id === answerId ? { ...a, ...changes } : a)),
          }
        : current,
    );

  const report = async () => {
    if (reporting?.kind === 'question') {
      await reportQuestion(id);
      patch({ reportedByMe: true });
    } else if (reporting) {
      await reportAnswer(reporting.id);
      patchAnswer(reporting.id, { reportedByMe: true });
    }
  };

  if (question === null) {
    return (
      <Screen>
        <StateMessage
          icon={MessageCircleOff}
          as="h1"
          title="This question isn’t available"
          subtitle="It may have been removed."
        >
          <ButtonLink href="/questions" label="See all questions" />
        </StateMessage>
      </Screen>
    );
  }

  return (
    <Screen>
      <PageShell narrow>
        <BackLink href="/questions" label="All questions" />
        {!question ? (
          loadError ? (
            <StateMessage
              icon={CloudOff}
              title="We couldn’t load this question"
              subtitle={loadError}
              onRetry={load}
            />
          ) : (
            <CardSkeletonList count={2} />
          )
        ) : (
          <>
            <article className="flex gap-4">
              <VoteButton
                count={question.upvoteCount}
                voted={question.votedByMe}
                subject="this question"
                toggle={() => toggleQuestionVote(id)}
                onChange={({ voted, count }) => {
                  setVoteError(null);
                  patch({ votedByMe: voted, upvoteCount: count });
                }}
                onError={setVoteError}
              />
              <div className="min-w-0 flex-1">
                <h1 className="text-2xl font-bold leading-tight text-foreground [overflow-wrap:anywhere] sm:text-3xl">
                  {question.title}
                </h1>
                {question.body && (
                  <p className="mt-3 whitespace-pre-line leading-7 text-foreground [overflow-wrap:anywhere]">
                    {question.body}
                  </p>
                )}
                {question.teacherId && question.teacherName && (
                  <p className="mt-3 text-sm text-muted">
                    About{' '}
                    <Link
                      href={`/teachers/${question.teacherId}`}
                      className="font-semibold text-link hover:underline"
                    >
                      {question.teacherName}
                    </Link>
                  </p>
                )}
                {question.paperTitle && (
                  <p className="mt-3 text-sm text-muted">
                    About{' '}
                    <Link
                      href={`/papers?q=${encodeURIComponent(question.paperTitle)}`}
                      className="font-semibold text-link hover:underline"
                    >
                      {question.paperTitle}
                    </Link>
                  </p>
                )}
                <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-sm text-muted">
                  <span>
                    {[question.author, question.department, question.createdAt]
                      .filter(Boolean)
                      .join(' · ')}
                  </span>
                  <ReportButton
                    what="this question"
                    reported={question.reportedByMe}
                    onPress={() => setReporting({ kind: 'question' })}
                  />
                </div>
              </div>
            </article>
            <ErrorNotice message={voteError} className="mt-4" />

            <section className="mt-8">
              <h2 className="mb-3 text-xl font-bold text-foreground">
                {question.answers.length === 0
                  ? 'No answers yet'
                  : plural(question.answers.length, 'answer')}
              </h2>
              {question.answers.length > 0 && (
                <ul className="divide-y divide-line rounded-surface border border-line bg-card">
                  {question.answers.map((answer) => (
                    <li key={answer.id} className="flex gap-4 p-4 sm:px-5">
                      <VoteButton
                        count={answer.upvoteCount}
                        voted={answer.votedByMe}
                        subject={`the answer by ${answer.author}`}
                        toggle={() => toggleAnswerVote(answer.id)}
                        onChange={({ voted, count }) => {
                          setVoteError(null);
                          patchAnswer(answer.id, { votedByMe: voted, upvoteCount: count });
                        }}
                        onError={setVoteError}
                      />
                      <div className="min-w-0 flex-1">
                        {answer.accepted && (
                          <Badge tone="ok">
                            <CheckCircle2 size={13} aria-hidden />
                            Accepted answer
                          </Badge>
                        )}
                        <p className="whitespace-pre-line leading-7 text-foreground [overflow-wrap:anywhere]">
                          {answer.body}
                        </p>
                        <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-sm text-muted">
                          <span>
                            {answer.author} · {answer.createdAt}
                          </span>
                          <ReportButton
                            what={`the answer by ${answer.author}`}
                            reported={answer.reportedByMe}
                            onPress={() => setReporting({ kind: 'answer', id: answer.id })}
                          />
                        </div>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </section>

            <AnswerForm questionId={id} onPosted={load} />
          </>
        )}
      </PageShell>

      {reporting && (
        <ConfirmDialog
          title={reporting.kind === 'question' ? 'Report this question?' : 'Report this answer?'}
          confirmLabel="Report"
          onConfirm={report}
          onClose={() => setReporting(null)}
        >
          Report abuse, personal details or spam. An admin will check it.
        </ConfirmDialog>
      )}
    </Screen>
  );
}

function ReportButton({
  what,
  reported,
  onPress,
}: {
  what: string;
  reported: boolean;
  onPress: () => void;
}) {
  if (reported) return <span role="status">Reported</span>;
  return (
    <button
      type="button"
      onClick={onPress}
      aria-label={`Report ${what}`}
      className="inline-flex min-h-8 items-center gap-1.5 hover:text-foreground hover:underline"
    >
      <Flag size={14} aria-hidden />
      Report
    </button>
  );
}

function AnswerForm({ questionId, onPosted }: { questionId: string; onPosted: () => Promise<void> }) {
  const userId = useAuthStore((s) => s.user?.id);
  const formRef = useRef<HTMLFormElement>(null);
  const [body, setBody] = useState('');
  const [isAnonymous, setIsAnonymous] = useState(true);
  const [fieldError, setFieldError] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [posting, setPosting] = useState(false);

  const post = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!userId) return;
    if (body.trim().length < MIN_ANSWER_LENGTH) {
      setFieldError(`Write at least ${MIN_ANSWER_LENGTH} characters.`);
      focusFirstError(formRef.current);
      return;
    }
    setPosting(true);
    setError(null);
    try {
      await submitAnswer({ questionId, userId, body, isAnonymous });
      trackEvent('answer_submitted');
      setBody('');
      await onPosted();
    } catch (err) {
      setError(messageOf(err));
    } finally {
      setPosting(false);
    }
  };

  return (
    <form
      ref={formRef}
      onSubmit={post}
      noValidate
      className="mt-8 space-y-4 rounded-surface border border-line bg-card p-4 sm:p-5"
    >
      <Field label="Your answer" error={fieldError} required>
        {(props) => (
          <textarea
            {...props}
            value={body}
            onChange={(e) => {
              setBody(e.target.value);
              setFieldError(null);
            }}
            rows={4}
            className={INPUT_CLASS}
          />
        )}
      </Field>
      <AnonymousToggle checked={isAnonymous} onChange={setIsAnonymous} />
      <ErrorNotice message={error} />
      <Button type="submit" label="Post answer" loading={posting} />
    </form>
  );
}
