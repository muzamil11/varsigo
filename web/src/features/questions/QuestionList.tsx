'use client';

import Link from 'next/link';
import React from 'react';

import { Badge } from '@/components';
import { plural } from '@/lib/format';
import { toggleQuestionVote } from './api';
import type { QuestionListItem } from './data';
import { VoteButton } from './VoteButton';

interface QuestionListProps {
  questions: QuestionListItem[];
  onUpdate: (question: QuestionListItem) => void;
  onError: (message: string) => void;
  /** Off where every question is about the same paper. */
  showSubject?: boolean;
}

export function QuestionList({
  questions,
  onUpdate,
  onError,
  showSubject = true,
}: QuestionListProps) {
  return (
    <ul className="divide-y divide-line rounded-surface border border-line bg-card">
      {questions.map((question) => {
        const about = question.teacherName ?? question.paperTitle;
        return (
          <li key={question.id} className="flex gap-4 p-4 sm:px-5">
            <VoteButton
              count={question.upvoteCount}
              voted={question.votedByMe}
              subject="this question"
              toggle={() => toggleQuestionVote(question.id)}
              onChange={({ voted, count }) =>
                onUpdate({ ...question, votedByMe: voted, upvoteCount: count })
              }
              onError={onError}
            />
            <div className="min-w-0 flex-1">
              <Link
                href={`/questions/${question.id}`}
                className="font-bold leading-6 text-foreground hover:text-link hover:underline [overflow-wrap:anywhere]"
              >
                {question.title}
              </Link>
              {question.body && (
                <p className="mt-1 line-clamp-2 leading-6 text-muted [overflow-wrap:anywhere]">
                  {question.body}
                </p>
              )}
              <p className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-muted">
                <Badge tone={question.answerCount > 0 ? 'ok' : 'neutral'}>
                  {question.answerCount > 0 ? plural(question.answerCount, 'answer') : 'No answers yet'}
                </Badge>
                <span>
                  {[
                    showSubject && about && `About ${about}`,
                    question.department,
                    question.author,
                    question.createdAt,
                  ]
                    .filter(Boolean)
                    .join(' · ')}
                </span>
              </p>
            </div>
          </li>
        );
      })}
    </ul>
  );
}
