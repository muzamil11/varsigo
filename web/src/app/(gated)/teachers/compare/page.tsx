import { redirect } from 'next/navigation';
import React from 'react';

import { Screen } from '@/components';
import { fetchTeachersByIds } from '@/features/teachers/api';
import { parseCompareIds } from '@/features/teachers/compare';
import { CompareTeachers } from '@/features/teachers/CompareTeachers';
import { MIN_COMPARE_TEACHERS } from '@/features/teachers/data';
import { pageMetadata } from '@/lib/metadata';

export const metadata = pageMetadata({
  title: 'Compare teachers',
  description: 'See NED University teachers side by side on teaching, grading, attendance and approachability.',
  path: '/teachers/compare',
});

interface Props {
  searchParams: Promise<{ ids?: string | string[] }>;
}

export default async function CompareTeachersPage({ searchParams }: Props) {
  const { ids } = await searchParams;
  const teachers = await fetchTeachersByIds(parseCompareIds([ids].flat().join(',')));

  // An old link, or one with a teacher since removed: let them choose again.
  if (teachers.length < MIN_COMPARE_TEACHERS) {
    redirect(`/teachers?compare=${teachers.map((t) => t.id).join(',') || 'on'}`);
  }

  return (
    <Screen>
      <CompareTeachers teachers={teachers} />
    </Screen>
  );
}
