'use client';

import { CloudOff, MessageCircle, Plus, SearchX, X } from 'lucide-react';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';

import {
  AnonymousToggle,
  Button,
  CardSkeletonList,
  Combobox,
  Dialog,
  ErrorNotice,
  Field,
  focusFirstError,
  INPUT_CLASS,
  Notice,
  PageHeader,
  PageShell,
  Screen,
  SearchBar,
  StateMessage,
} from '@/components';
import { fetchDepartments } from '@/features/departments/api';
import type { Department } from '@/features/departments/types';
import { fetchQuestions, submitQuestion } from '@/features/questions/api';
import { MIN_QUESTION_LENGTH, type QuestionListItem } from '@/features/questions/data';
import { QuestionList } from '@/features/questions/QuestionList';
import { trackEvent } from '@/lib/analytics';
import { messageOf } from '@/lib/errors';
import { useSearchTracking } from '@/lib/useSearchTracking';
import { useUrlParam } from '@/lib/useUrlParam';
import { useAuthStore } from '@/store/authStore';

export default function QuestionsPage() {
  const userId = useAuthStore((s) => s.user?.id);
  const [search, setSearch] = useUrlParam('q', { text: true });
  useSearchTracking('questions', search);

  // Teacher and paper pages link here with the form open and the subject set.
  const [asking, setAsking] = useUrlParam('openAsk');
  const [teacherId, setTeacherId] = useUrlParam('askTeacherId');
  const [teacherName, setTeacherName] = useUrlParam('askTeacherName');
  const [paperId, setPaperId] = useUrlParam('askPaperId');
  const [paperName, setPaperName] = useUrlParam('askPaperName');
  const about = teacherId ? teacherName || 'this teacher' : paperId ? paperName || 'this paper' : null;

  const [questions, setQuestions] = useState<QuestionListItem[] | null>(null);
  const [departments, setDepartments] = useState<Department[]>([]);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [voteError, setVoteError] = useState<string | null>(null);
  const [posted, setPosted] = useState(false);

  // Kept here, not in the dialog, so closing it doesn't lose the draft.
  const formRef = useRef<HTMLFormElement>(null);
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [departmentId, setDepartmentId] = useState('');
  const [isAnonymous, setIsAnonymous] = useState(true);
  const [titleError, setTitleError] = useState<string | null>(null);
  const [posting, setPosting] = useState(false);
  const [postError, setPostError] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      setQuestions(await fetchQuestions(userId));
      setLoadError(null);
    } catch (err) {
      setLoadError(messageOf(err));
    }
  }, [userId]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- state is set after the request resolves
    void load();
    fetchDepartments()
      .then(setDepartments)
      .catch(() => setDepartments([]));
  }, [load]);

  const results = useMemo(() => {
    const words = search.trim().toLowerCase().split(/\s+/);
    return (questions ?? []).filter((q) => {
      const text = [q.title, q.body, q.department, q.teacherName, q.paperTitle]
        .join(' ')
        .toLowerCase();
      return words.every((word) => text.includes(word));
    });
  }, [questions, search]);

  const clearSubject = () => {
    setTeacherId('');
    setTeacherName('');
    setPaperId('');
    setPaperName('');
  };
  const open = () => {
    setPosted(false);
    setAsking('1');
  };

  const post = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!userId) return;
    if (title.trim().length < MIN_QUESTION_LENGTH) {
      setTitleError(`Write at least ${MIN_QUESTION_LENGTH} characters so others know what you’re asking.`);
      focusFirstError(formRef.current);
      return;
    }
    setPosting(true);
    setPostError(null);
    try {
      await submitQuestion({
        userId,
        title,
        body,
        departmentId: departmentId || null,
        isAnonymous,
        teacherId: teacherId || null,
        paperId: paperId || null,
      });
      trackEvent('question_asked');
      setTitle('');
      setBody('');
      clearSubject();
      setAsking('');
      setPosted(true);
      void load();
    } catch (err) {
      setPostError(messageOf(err));
    } finally {
      setPosting(false);
    }
  };

  return (
    <Screen>
      <PageShell className="max-w-[920px]">
        <PageHeader
          title="Student Q&A"
          description="Ask about courses, registration, exams or campus life. Check whether it’s been answered first."
          actions={<Button label="Ask a question" icon={Plus} onPress={open} />}
        />
        {posted && (
          <Notice tone="ok" className="mb-4">
            Your question is posted. Come back here for answers.
          </Notice>
        )}
        <SearchBar value={search} onChangeText={setSearch} label="Search questions" />
        <ErrorNotice message={voteError} className="mt-4" />

        <div className="mt-6">
          {!questions ? (
            loadError ? (
              <StateMessage
                icon={CloudOff}
                title="We couldn’t load the questions"
                subtitle={loadError}
                onRetry={load}
              />
            ) : (
              <CardSkeletonList />
            )
          ) : results.length === 0 ? (
            search.trim() ? (
              <StateMessage
                icon={SearchX}
                title="No questions match"
                subtitle="Try fewer words, or ask it yourself."
              >
                <Button label="Ask a question" onPress={open} />
              </StateMessage>
            ) : (
              <StateMessage
                icon={MessageCircle}
                title="No questions yet"
                subtitle="Ask the first one."
              />
            )
          ) : (
            <QuestionList
              questions={results}
              onError={setVoteError}
              onUpdate={(next) => {
                setVoteError(null);
                setQuestions((list) => list?.map((q) => (q.id === next.id ? next : q)) ?? null);
              }}
            />
          )}
        </div>
      </PageShell>

      {asking && (
        <Dialog title="Ask a question" onClose={() => setAsking('')} busy={posting}>
          <form ref={formRef} onSubmit={post} noValidate className="space-y-5">
            {about && (
              <div className="flex items-center justify-between gap-3 rounded-control bg-accent-soft px-3.5 py-2">
                <p className="min-w-0 text-sm text-foreground">
                  About <span className="font-semibold">{about}</span>
                </p>
                <button
                  type="button"
                  onClick={clearSubject}
                  aria-label={`Don’t link this question to ${about}`}
                  className="flex h-9 w-9 shrink-0 items-center justify-center rounded-control text-muted hover:text-foreground"
                >
                  <X size={17} aria-hidden />
                </button>
              </div>
            )}
            <Field label="Your question" error={titleError} required>
              {(props) => (
                <input
                  {...props}
                  value={title}
                  onChange={(e) => {
                    setTitle(e.target.value);
                    setTitleError(null);
                  }}
                  placeholder="How do I register for an improvement exam?"
                  className={INPUT_CLASS}
                />
              )}
            </Field>
            <Field label="More detail" optional>
              {(props) => (
                <textarea
                  {...props}
                  value={body}
                  onChange={(e) => setBody(e.target.value)}
                  rows={4}
                  className={INPUT_CLASS}
                />
              )}
            </Field>
            <Field label="Department" optional>
              {(props) => (
                <Combobox
                  {...props}
                  value={departmentId}
                  onChange={setDepartmentId}
                  options={[
                    { value: '', label: 'Not about one department' },
                    ...departments.map((d) => ({ value: d.id, label: d.name })),
                  ]}
                />
              )}
            </Field>
            <AnonymousToggle checked={isAnonymous} onChange={setIsAnonymous} />
            <ErrorNotice message={postError} />
            <div className="flex justify-end gap-2">
              <Button
                label="Cancel"
                variant="ghost"
                onPress={() => setAsking('')}
                disabled={posting}
              />
              <Button type="submit" label="Post question" loading={posting} />
            </div>
          </form>
        </Dialog>
      )}
    </Screen>
  );
}
