import React from 'react';

import { Screen } from '@/components';
import { fetchDepartments } from '@/features/departments/api';
import { fetchTeachers } from '@/features/teachers/api';
import { TeacherBrowser, type TeachersData } from '@/features/teachers/TeacherBrowser';
import { isBuildTime } from '@/lib/build';
import { pageMetadata } from '@/lib/metadata';

export const revalidate = 60;

export const metadata = pageMetadata({
  title: 'Teachers',
  description: 'Find NED University teachers by name, course or department, with ratings from students.',
  path: '/teachers',
});

export default async function TeachersPage() {
  let initial: TeachersData | null = null;
  try {
    const [teachers, departments] = await Promise.all([fetchTeachers(), fetchDepartments()]);
    initial = { teachers, departments };
  } catch (error) {
    if (!isBuildTime()) throw error;
  }

  return (
    <Screen>
      <TeacherBrowser initial={initial} />
    </Screen>
  );
}
