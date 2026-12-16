'use client';

import { BadgeCheck, CloudOff, GitCompare, SearchX, X } from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import React, { useCallback, useEffect, useMemo, useState } from 'react';

import {
  APP_CONTAINER_CLASS,
  Badge,
  Button,
  CardSkeletonList,
  Chip,
  ChipGroup,
  Combobox,
  PageHeader,
  PageShell,
  Rating,
  SearchBar,
  StateMessage,
} from '@/components';
import { formatCourse } from '@/features/courses/types';
import { fetchDepartments } from '@/features/departments/api';
import type { Department } from '@/features/departments/types';
import { messageOf } from '@/lib/errors';
import { plural } from '@/lib/format';
import { useSearchTracking } from '@/lib/useSearchTracking';
import { useUrlParam } from '@/lib/useUrlParam';
import { fetchTeachers } from './api';
import { parseCompareIds } from './compare';
import {
  MAX_COMPARE_TEACHERS,
  MIN_COMPARE_TEACHERS,
  MIN_REVIEWS_FOR_QUALITY_TAG,
  TEACHER_QUALITY_TAGS,
  TEACHER_QUALITY_THRESHOLD,
  type TeacherListItem,
} from './data';

const COMPARE_ON = 'on';

export interface TeachersData {
  teachers: TeacherListItem[];
  departments: Department[];
}

function normalize(value: string): string {
  return value
    .toLowerCase()
    .replace(/\b(dr|mr|ms|mrs|prof|engr)\.?\b/g, ' ')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

function matchesTeacher(teacher: TeacherListItem, query: string): boolean {
  const text = normalize(
    [teacher.name, teacher.department, ...teacher.courses.map(formatCourse)].join(' '),
  );
  return query.split(' ').every((word) => text.includes(word));
}

/** What enough students agree this teacher is good at. */
function strengthsOf({ breakdown, reviewCount }: TeacherListItem) {
  if (!breakdown || reviewCount < MIN_REVIEWS_FOR_QUALITY_TAG) return [];
  return TEACHER_QUALITY_TAGS.filter((tag) => breakdown[tag.key] >= TEACHER_QUALITY_THRESHOLD);
}

/** `initial` is null when the server had no data to render with. */
export function TeacherBrowser({ initial }: { initial: TeachersData | null }) {
  const router = useRouter();
  const [data, setData] = useState(initial);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useUrlParam('q', { text: true });
  const [departmentId, setDepartmentId] = useUrlParam('department');
  const [strengths, setStrengths] = useUrlParam('strengths');
  const [compare, setCompare] = useUrlParam('compare');
  useSearchTracking('teachers', search);

  const load = useCallback(async () => {
    setError(null);
    try {
      const [teachers, departments] = await Promise.all([fetchTeachers(), fetchDepartments()]);
      setData({ teachers, departments });
    } catch (err) {
      setError(messageOf(err));
    }
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- only when the server had no data
    if (!initial) void load();
  }, [initial, load]);

  const comparing = Boolean(compare);
  const selected = parseCompareIds(compare);
  const wanted = useMemo(() => strengths.split(',').filter(Boolean), [strengths]);
  const query = normalize(search);
  const filtered = Boolean(query || departmentId || wanted.length);
  const departmentName = data?.departments.find((d) => d.id === departmentId)?.name;

  const results = useMemo(
    () =>
      (data?.teachers ?? []).filter((teacher) => {
        if (departmentName && teacher.department !== departmentName) return false;
        if (query && !matchesTeacher(teacher, query)) return false;
        const has = strengthsOf(teacher).map((tag) => tag.key as string);
        return wanted.every((key) => has.includes(key));
      }),
    [data, departmentName, query, wanted],
  );

  const toggleStrength = (key: string) =>
    setStrengths(
      (wanted.includes(key) ? wanted.filter((k) => k !== key) : [...wanted, key]).join(','),
    );
  const toggleSelected = (id: string) =>
    setCompare(
      (selected.includes(id) ? selected.filter((s) => s !== id) : [...selected, id]).join(',') ||
        COMPARE_ON,
    );
  const clear = () => {
    setSearch('');
    setDepartmentId('');
    setStrengths('');
  };

  return (
    <PageShell className={comparing ? 'pb-28' : ''}>
      <PageHeader
        title="Teachers"
        description={
          comparing
            ? `Choose ${MIN_COMPARE_TEACHERS} to ${MAX_COMPARE_TEACHERS} teachers to see side by side.`
            : 'Ratings and reviews from students who took their courses.'
        }
        actions={
          <Button
            label={comparing ? 'Stop comparing' : 'Compare teachers'}
            icon={comparing ? X : GitCompare}
            variant="ghost"
            onPress={() => setCompare(comparing ? '' : COMPARE_ON)}
          />
        }
      />

      {!data ? (
        error ? (
          <StateMessage
            icon={CloudOff}
            title="We couldn’t load the teachers"
            subtitle={error}
            onRetry={load}
          />
        ) : (
          <CardSkeletonList count={6} />
        )
      ) : (
        <>
          <div className="grid gap-3 lg:grid-cols-[minmax(0,1fr)_18rem]">
            <SearchBar
              value={search}
              onChangeText={setSearch}
              label="Search by teacher, course or code"
            />
            <Combobox
              label="Department"
              value={departmentId}
              onChange={setDepartmentId}
              options={[
                { value: '', label: 'All departments' },
                ...data.departments.map((d) => ({ value: d.id, label: d.name })),
              ]}
            />
          </div>
          <div className="mt-3 flex flex-wrap items-center gap-2">
            <ChipGroup label={`Rated ${TEACHER_QUALITY_THRESHOLD} or higher for`}>
              {TEACHER_QUALITY_TAGS.map((tag) => (
                <Chip
                  key={tag.key}
                  label={tag.label}
                  selected={wanted.includes(tag.key)}
                  onPress={() => toggleStrength(tag.key)}
                />
              ))}
            </ChipGroup>
            {filtered && <Button label="Clear filters" variant="ghost" size="sm" onPress={clear} />}
          </div>
          {wanted.length > 0 && (
            <p className="mt-2 text-sm text-muted">
              Showing teachers rated {TEACHER_QUALITY_THRESHOLD}.0 or higher on this, from at least{' '}
              {MIN_REVIEWS_FOR_QUALITY_TAG} reviews.
            </p>
          )}

          <p role="status" className="mb-3 mt-6 text-sm text-muted">
            {plural(results.length, 'teacher')}
          </p>
          {results.length === 0 ? (
            <div className="rounded-surface border border-line bg-card">
              <StateMessage
                icon={SearchX}
                title={data.teachers.length === 0 ? 'No teachers listed yet' : 'No teachers match'}
                subtitle={
                  data.teachers.length === 0 ? undefined : 'Try part of a name or a course code.'
                }
                retryLabel="Clear filters"
                onRetry={filtered ? clear : undefined}
              />
            </div>
          ) : (
            <ul className="grid gap-3 md:grid-cols-2">
              {results.map((teacher) => (
                <li key={teacher.id}>
                  {comparing ? (
                    <label
                      className={`flex h-full items-start gap-3 rounded-surface border bg-card p-4 sm:px-5 ${
                        selected.includes(teacher.id) ? 'border-accent' : 'border-line'
                      } ${
                        !selected.includes(teacher.id) && selected.length >= MAX_COMPARE_TEACHERS
                          ? 'cursor-not-allowed opacity-60'
                          : 'cursor-pointer hover:bg-inset'
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={selected.includes(teacher.id)}
                        disabled={
                          !selected.includes(teacher.id) && selected.length >= MAX_COMPARE_TEACHERS
                        }
                        onChange={() => toggleSelected(teacher.id)}
                        className="mt-1 h-5 w-5 shrink-0 accent-accent"
                      />
                      <TeacherSummary teacher={teacher} />
                    </label>
                  ) : (
                    <Link
                      href={`/teachers/${teacher.id}`}
                      className="flex h-full rounded-surface border border-line bg-card p-4 hover:bg-inset sm:px-5"
                    >
                      <TeacherSummary teacher={teacher} />
                    </Link>
                  )}
                </li>
              ))}
            </ul>
          )}
        </>
      )}

      {comparing && (
        <div className="fixed inset-x-0 bottom-0 z-30 border-t border-line bg-card">
          <div className={`${APP_CONTAINER_CLASS} flex items-center justify-between gap-4 py-3`}>
            <p role="status" className="text-sm font-semibold text-foreground">
              {selected.length} of {MAX_COMPARE_TEACHERS} chosen
            </p>
            <Button
              label="Compare"
              disabled={selected.length < MIN_COMPARE_TEACHERS}
              onPress={() => router.push(`/teachers/compare?ids=${selected.join(',')}`)}
            />
          </div>
        </div>
      )}
    </PageShell>
  );
}

function TeacherSummary({ teacher }: { teacher: TeacherListItem }) {
  const strengths = strengthsOf(teacher);
  return (
    <span className="min-w-0 flex-1">
      <span className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
        <span className="flex min-w-0 items-center gap-1.5 font-bold text-foreground">
          {teacher.name}
          {teacher.verificationStatus === 'admin_verified' && (
            <BadgeCheck size={16} className="shrink-0 text-link" aria-label="Details checked by an admin" />
          )}
        </span>
        <Rating value={teacher.rating} count={teacher.reviewCount} />
      </span>
      <span className="mt-0.5 block text-sm text-muted">
        {teacher.department ?? 'Department not listed'}
      </span>
      {teacher.courses.length > 0 && (
        <span className="mt-2 line-clamp-2 text-sm leading-6 text-muted">
          {teacher.courses.map(formatCourse).join(', ')}
        </span>
      )}
      {strengths.length > 0 && (
        <span className="mt-2.5 flex flex-wrap gap-1.5">
          {strengths.map((tag) => (
            <Badge key={tag.key} tone="accent">
              {tag.label}
            </Badge>
          ))}
        </span>
      )}
    </span>
  );
}
