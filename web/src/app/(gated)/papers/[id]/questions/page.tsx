'use client';

import { CloudOff, MessageCircle } from 'lucide-react';
import { useParams } from 'next/navigation';
import React, { useCallback, useEffect, useState } from 'react';

import {
  BackLink,
  ButtonLink,
  CardSkeletonList,
  ErrorNotice,
  PageHeader,
  PageShell,
  Screen,
  StateMessage,
} from '@/components';
import { fetchQuestions } from '@/features/questions/api';
import type { QuestionListItem } from '@/features/questions/data';
import { QuestionList } from '@/features/questions/QuestionList';
import { messageOf } from '@/lib/errors';
import { useUrlParam } from '@/lib/useUrlParam';
import { useAuthStore } from '@/store/authStore';

/** Questions linked to one paper. */
export default function PaperQuestionsPage() {
  const { id: paperId } = useParams<{ id: string }>();
  const [title] = useUrlParam('title');
  const userId = useAuthStore((s) => s.user?.id);
  const [questions, setQuestions] = useState<QuestionListItem[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [voteError, setVoteError] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      setQuestions(await fetchQuestions(userId, { paperId }));
      setError(null);
    } catch (err) {
      setError(messageOf(err));
    }
  }, [userId, paperId]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- state is set after the request resolves
    void load();
  }, [load]);

  return (
    <Screen>
      <PageShell className="max-w-[920px]">
        <BackLink
          href={title ? `/papers?q=${encodeURIComponent(title)}` : '/papers'}
          label="Back to papers"
        />
        <PageHeader
          title="Questions about this paper"
          description={title || undefined}
          actions={
            <ButtonLink
              href={`/questions?askPaperId=${paperId}&askPaperName=${encodeURIComponent(title || 'this paper')}&openAsk=1`}
              icon={MessageCircle}
              label="Ask a question"
            />
          }
        />
        <ErrorNotice message={voteError} className="mb-4" />
        {!questions ? (
          error ? (
            <StateMessage
              icon={CloudOff}
              title="We couldn’t load the questions"
              subtitle={error}
              onRetry={load}
            />
          ) : (
            <CardSkeletonList count={3} />
          )
        ) : questions.length === 0 ? (
          <StateMessage
            icon={MessageCircle}
            title="No questions about this paper yet"
            subtitle="Stuck on one of its problems? Ask."
          />
        ) : (
          <QuestionList
            questions={questions}
            showSubject={false}
            onError={setVoteError}
            onUpdate={(next) => {
              setVoteError(null);
              setQuestions((list) => list?.map((q) => (q.id === next.id ? next : q)) ?? null);
            }}
          />
        )}
      </PageShell>
    </Screen>
  );
}
