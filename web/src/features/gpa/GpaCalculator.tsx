'use client';

import { Plus, Trash2 } from 'lucide-react';
import React, { useEffect, useRef, useState } from 'react';

import { Button, ConfirmDialog, Field, INPUT_CLASS, PageHeader, PageShell } from '@/components';
import { trackEvent } from '@/lib/analytics';
import { plural } from '@/lib/format';
import {
  calculateCumulativeGpa,
  calculateSemester,
  cgpaError,
  creditHoursError,
  emptyCourseRow,
  GRADE_OPTIONS,
  parseSavedGpa,
  type CourseRow,
} from './data';
import { GradingScaleTable } from './GradingScaleTable';

const STORAGE_KEY = 'nedhub-gpa-calculator-v1';
const SAVE_DELAY_MS = 400;
const START_ROWS = 4;

const startingRows = () =>
  Array.from({ length: START_ROWS }, (_, index) => emptyCourseRow(`row-${index}`));

export function GpaCalculator() {
  const [courses, setCourses] = useState<CourseRow[]>(startingRows);
  const [previousCgpa, setPreviousCgpa] = useState('');
  const [previousHours, setPreviousHours] = useState('');
  const [restored, setRestored] = useState(false);
  const [confirmClear, setConfirmClear] = useState(false);
  const ready = useRef(false);
  const tracked = useRef(false);
  const nextId = useRef(0);

  const semester = calculateSemester(courses);
  const cumulative = calculateCumulativeGpa(semester, previousCgpa, previousHours);
  const ungraded = courses.filter((c) => c.name.trim() && !c.grade).length;

  useEffect(() => {
    let saved = null;
    try {
      saved = parseSavedGpa(localStorage.getItem(STORAGE_KEY));
    } catch {
      // Storage is blocked; the calculator still works, it just won't remember.
    }
    if (saved) {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- one-time restore after hydration
      setCourses(saved.courses);
      setPreviousCgpa(saved.previousCgpa);
      setPreviousHours(saved.previousCreditHours);
      setRestored(true);
    }
  }, []);

  useEffect(() => {
    // Skip the first run, which would save the blank form over a saved one.
    if (!ready.current) {
      ready.current = true;
      return undefined;
    }
    const timer = setTimeout(() => {
      try {
        localStorage.setItem(
          STORAGE_KEY,
          JSON.stringify({ courses, previousCgpa, previousCreditHours: previousHours }),
        );
      } catch {
        // As above.
      }
    }, SAVE_DELAY_MS);
    return () => clearTimeout(timer);
  }, [courses, previousCgpa, previousHours]);

  const hasGpa = semester.gpa !== null;
  useEffect(() => {
    if (!hasGpa || tracked.current) return;
    tracked.current = true;
    trackEvent('gpa_calculated', { course_count: courses.length });
  }, [hasGpa, courses.length]);

  const update = (id: string, patch: Partial<CourseRow>) =>
    setCourses((rows) => rows.map((row) => (row.id === id ? { ...row, ...patch } : row)));

  const clear = async () => {
    setCourses(startingRows());
    setPreviousCgpa('');
    setPreviousHours('');
    setRestored(false);
  };

  return (
    <PageShell>
      <PageHeader
        title="GPA calculator"
        description="Choose your grades to see this semester’s GPA. Add your current CGPA to see what it becomes."
      />
      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_20rem]">
        <section className="rounded-surface border border-line bg-card">
          <h2 className="border-b border-line px-4 py-3.5 font-bold text-foreground sm:px-5">
            This semester’s courses
          </h2>
          <ul className="divide-y divide-line">
            {courses.map((course, index) => {
              const hoursError = creditHoursError(course.creditHours);
              const name = course.name.trim() || `course ${index + 1}`;
              return (
                <li
                  key={course.id}
                  className="grid grid-cols-[minmax(0,1fr)_minmax(0,1fr)_2.75rem] items-end gap-3 p-4 sm:grid-cols-[minmax(0,1fr)_7rem_11rem_2.75rem] sm:px-5"
                >
                  <div className="col-span-3 sm:col-span-1">
                    <Field label={`Course ${index + 1}`} optional>
                      {(props) => (
                        <input
                          {...props}
                          value={course.name}
                          onChange={(e) => update(course.id, { name: e.target.value })}
                          className={INPUT_CLASS}
                        />
                      )}
                    </Field>
                  </div>
                  <Field label="Credit hours" error={hoursError}>
                    {(props) => (
                      <input
                        {...props}
                        value={course.creditHours}
                        onChange={(e) => update(course.id, { creditHours: e.target.value })}
                        inputMode="decimal"
                        className={INPUT_CLASS}
                      />
                    )}
                  </Field>
                  <Field label="Grade">
                    {(props) => (
                      <select
                        {...props}
                        value={course.grade}
                        onChange={(e) => update(course.id, { grade: e.target.value })}
                        className={INPUT_CLASS}
                      >
                        <option value="">Choose</option>
                        <optgroup label="Counted">
                          {GRADE_OPTIONS.filter((g) => g.gradePoint !== null).map((g) => (
                            <option key={g.code} value={g.code}>
                              {g.code} ({g.gradePoint!.toFixed(1)})
                            </option>
                          ))}
                        </optgroup>
                        <optgroup label="Not counted in GPA">
                          {GRADE_OPTIONS.filter((g) => g.gradePoint === null).map((g) => (
                            <option key={g.code} value={g.code}>
                              {g.code}: {g.detail}
                            </option>
                          ))}
                        </optgroup>
                      </select>
                    )}
                  </Field>
                  <button
                    type="button"
                    onClick={() => setCourses((rows) => rows.filter((r) => r.id !== course.id))}
                    disabled={courses.length === 1}
                    aria-label={`Remove ${name}`}
                    className="flex h-11 w-11 items-center justify-center rounded-control text-muted hover:bg-inset hover:text-danger disabled:opacity-30"
                  >
                    <Trash2 size={17} aria-hidden />
                  </button>
                </li>
              );
            })}
          </ul>
          <div className="flex flex-wrap justify-between gap-2 border-t border-line p-4 sm:px-5">
            <Button
              label="Add course"
              icon={Plus}
              variant="ghost"
              onPress={() =>
                setCourses((rows) => [...rows, emptyCourseRow(`added-${nextId.current++}`)])
              }
            />
            <Button label="Clear all" variant="ghost" onPress={() => setConfirmClear(true)} />
          </div>
        </section>

        <aside className="space-y-4 lg:sticky lg:top-24">
          <div className="rounded-surface bg-navy p-5 text-white">
            <div aria-live="polite">
              <p className="text-sm font-semibold text-white/80">Semester GPA</p>
              <p className="mt-1 text-4xl font-bold tabular-nums">{semester.gpa?.toFixed(2) ?? '–'}</p>
              <p className="mt-1 text-sm leading-6 text-white/80">
                {hasGpa
                  ? `From ${plural(semester.countedCreditHours, 'credit hour')}`
                  : 'Choose a grade to begin'}
                {ungraded > 0 && `. ${plural(ungraded, 'course')} still without a grade`}
              </p>
              {cumulative !== null && (
                <>
                  <p className="mt-5 border-t border-white/20 pt-4 text-sm font-semibold text-white/80">
                    New CGPA
                  </p>
                  <p className="mt-1 text-4xl font-bold tabular-nums">{cumulative.toFixed(2)}</p>
                </>
              )}
            </div>
          </div>
          <div className="rounded-surface border border-line bg-card p-5">
            <h2 className="font-bold text-foreground">Work out your new CGPA</h2>
            <p className="mb-4 mt-1 text-sm leading-6 text-muted">
              Use your CGPA and credit hours from before this semester.
            </p>
            <div className="space-y-4">
              <Field label="Current CGPA" error={cgpaError(previousCgpa)}>
                {(props) => (
                  <input
                    {...props}
                    value={previousCgpa}
                    onChange={(e) => setPreviousCgpa(e.target.value)}
                    inputMode="decimal"
                    className={INPUT_CLASS}
                  />
                )}
              </Field>
              <Field label="Credit hours so far" error={creditHoursError(previousHours)}>
                {(props) => (
                  <input
                    {...props}
                    value={previousHours}
                    onChange={(e) => setPreviousHours(e.target.value)}
                    inputMode="decimal"
                    className={INPUT_CLASS}
                  />
                )}
              </Field>
            </div>
          </div>
        </aside>
      </div>

      {/* On a phone the results sit below a long list, so they also follow along. */}
      {hasGpa && (
        <p
          aria-hidden
          className="sticky bottom-3 z-10 mt-4 flex justify-between gap-4 rounded-surface bg-navy px-4 py-3 text-white shadow-lg lg:hidden"
        >
          <span>
            Semester GPA <strong className="tabular-nums">{semester.gpa?.toFixed(2)}</strong>
          </span>
          {cumulative !== null && (
            <span>
              New CGPA <strong className="tabular-nums">{cumulative.toFixed(2)}</strong>
            </span>
          )}
        </p>
      )}

      <div className="mt-6 space-y-4">
        <p className="text-sm leading-6 text-muted">
          {restored
            ? 'We brought back what you entered last time. It’s saved only in this browser.'
            : 'What you enter is saved only in this browser.'}{' '}
          This is an estimate; your transcript is the official record. If you repeated a course to
          improve its grade, the new CGPA here won’t account for the old grade being replaced.
        </p>
        <GradingScaleTable />
      </div>

      {confirmClear && (
        <ConfirmDialog
          title="Clear everything?"
          confirmLabel="Clear all"
          onConfirm={clear}
          onClose={() => setConfirmClear(false)}
        >
          This removes your courses and grades from this browser.
        </ConfirmDialog>
      )}
    </PageShell>
  );
}
