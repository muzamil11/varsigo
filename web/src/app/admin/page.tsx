'use client';

import Link from 'next/link';
import React from 'react';

import { fetchAdminStats } from '@/features/admin/api';
import type { AdminStats } from '@/features/admin/data';
import { AdminHeading, AdminLoad, useAdminData } from '@/features/admin/ui';

type Stat = { key: keyof AdminStats; label: string; href: string };

const WAITING: Stat[] = [
  { key: 'pendingReviews', label: 'Reviews', href: '/admin/reviews' },
  { key: 'pendingUploads', label: 'Papers', href: '/admin/uploads' },
  { key: 'pendingLostFound', label: 'Lost & Found posts', href: '/admin/lost-found' },
  { key: 'pendingCommunityReports', label: 'Reported Q&A', href: '/admin/community' },
  { key: 'pendingLinks', label: 'Links', href: '/admin/links' },
  { key: 'pendingTeacherSuggestions', label: 'Teacher suggestions', href: '/admin/teachers/list' },
];

const LIVE: Stat[] = [
  { key: 'approvedReviews', label: 'Reviews', href: '/admin/reviews' },
  { key: 'approvedUploads', label: 'Papers', href: '/admin/uploads' },
  { key: 'totalTeachers', label: 'Teachers', href: '/admin/teachers/list' },
  { key: 'totalCourses', label: 'Courses', href: '/admin/teachers/courses' },
  { key: 'totalDepartments', label: 'Departments', href: '/admin/teachers' },
];

export default function AdminOverviewPage() {
  const state = useAdminData(fetchAdminStats);
  return (
    <AdminLoad state={state} what="the overview">
      {(stats) => (
        <div className="space-y-10">
          <section>
            <AdminHeading title="Waiting for you" />
            <StatGrid stats={stats} items={WAITING} highlight />
          </section>
          <section>
            <AdminHeading title="On the site" />
            <StatGrid stats={stats} items={LIVE} />
          </section>
        </div>
      )}
    </AdminLoad>
  );
}

function StatGrid({
  stats,
  items,
  highlight = false,
}: {
  stats: AdminStats;
  items: Stat[];
  highlight?: boolean;
}) {
  return (
    <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3">
      {items.map(({ key, label, href }) => {
        const value = stats[key];
        return (
          <li key={key}>
            <Link
              href={href}
              className={`block h-full rounded-surface border bg-card p-4 hover:bg-inset ${
                highlight && value ? 'border-link' : 'border-line'
              }`}
            >
              <span className="block text-2xl font-bold tabular-nums text-foreground">
                {value ?? <span className="text-base font-semibold">Couldn’t check</span>}
              </span>
              <span className="text-sm text-muted">{label}</span>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
