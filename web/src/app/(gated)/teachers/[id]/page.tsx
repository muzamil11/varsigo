import { BadgeCheck } from 'lucide-react';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import React, { cache } from 'react';

import { BackLink, PageShell, Screen } from '@/components';
import { formatCourse } from '@/features/courses/types';
import { fetchTeacherPublicById } from '@/features/teachers/api';
import { ReviewsSection } from '@/features/teachers/ReviewsSection';
import { pageMetadata } from '@/lib/metadata';

export const revalidate = 300;

interface Props {
  params: Promise<{ id: string }>;
}

const getTeacher = cache(fetchTeacherPublicById);

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  const teacher = await getTeacher(id);
  if (!teacher) return { title: 'Teacher not found' };
  return pageMetadata({
    title: teacher.name,
    description: `${teacher.name}${teacher.department ? `, ${teacher.department}` : ''}, NED University. Sign in to read student reviews.`,
    path: `/teachers/${id}`,
  });
}

export default async function TeacherDetailPage({ params }: Props) {
  const { id } = await params;
  const teacher = await getTeacher(id);
  if (!teacher) notFound();

  return (
    <Screen>
      <PageShell className="max-w-[920px]">
        <BackLink href="/teachers" label="All teachers" />
        <h1 className="text-[1.75rem] font-bold leading-tight tracking-tight text-foreground sm:text-4xl">
          {teacher.name}
        </h1>
        <p className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-muted">
          {teacher.department ?? 'Department not listed'}
          {teacher.verificationStatus === 'admin_verified' && (
            <span className="inline-flex items-center gap-1.5 text-sm">
              <BadgeCheck size={16} className="text-link" aria-hidden />
              Details checked by an admin
            </span>
          )}
        </p>
        {teacher.courses.length > 0 && (
          <p className="mt-3 leading-7 text-foreground">
            <span className="font-semibold">Teaches:</span>{' '}
            {teacher.courses.map(formatCourse).join(', ')}
          </p>
        )}
        <div className="mt-6">
          <ReviewsSection teacherId={id} />
        </div>
      </PageShell>
    </Screen>
  );
}
