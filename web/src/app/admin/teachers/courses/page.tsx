'use client';

import { SearchX } from 'lucide-react';
import React, { useState } from 'react';

import {
  Button,
  Combobox,
  ConfirmDialog,
  ErrorNotice,
  Field,
  INPUT_CLASS,
  SearchBar,
  StateMessage,
} from '@/components';
import {
  addCourse,
  deleteCourse,
  fetchAdminCourses,
  fetchAdminDepartments,
} from '@/features/admin/api';
import type { AdminCourse } from '@/features/admin/data';
import {
  AdminHeading,
  AdminLoad,
  LIST_CLASS,
  useAdminData,
  useRowAction,
} from '@/features/admin/ui';
import { formatCourse } from '@/features/courses/types';

const load = async (email: string) => {
  const [courses, departments] = await Promise.all([
    fetchAdminCourses(email),
    fetchAdminDepartments(email),
  ]);
  return { courses, departments };
};

export default function AdminCoursesPage() {
  const state = useAdminData(load);
  const { busyId, error, run } = useRowAction(state.reload);
  const [name, setName] = useState('');
  const [code, setCode] = useState('');
  const [departmentId, setDepartmentId] = useState('');
  const [search, setSearch] = useState('');
  const [deleting, setDeleting] = useState<AdminCourse | null>(null);
  const ready = Boolean(name.trim() && departmentId);

  const add = (event: React.FormEvent) => {
    event.preventDefault();
    if (!ready) return;
    void run('add', async () => {
      await addCourse({ adminEmail: state.email, name: name.trim(), code: code.trim(), departmentId });
      setName('');
      setCode('');
    });
  };

  return (
    <>
      <AdminHeading title="Courses" />
      <AdminLoad state={state} what="the courses">
        {({ courses, departments }) => {
          const query = search.trim().toLowerCase();
          const results = courses.filter((c) =>
            `${formatCourse(c)} ${c.department ?? ''}`.toLowerCase().includes(query),
          );
          return (
            <>
              <form
                onSubmit={add}
                className="mb-8 space-y-4 rounded-surface border border-line bg-card p-4 sm:p-5"
              >
                <div className="grid gap-4 sm:grid-cols-[minmax(0,2fr)_minmax(0,1fr)_minmax(0,2fr)]">
                  <Field label="Course name" required>
                    {(props) => (
                      <input
                        {...props}
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        className={INPUT_CLASS}
                      />
                    )}
                  </Field>
                  <Field label="Code" optional>
                    {(props) => (
                      <input
                        {...props}
                        value={code}
                        onChange={(e) => setCode(e.target.value)}
                        placeholder="CT-504"
                        className={INPUT_CLASS}
                      />
                    )}
                  </Field>
                  <Field label="Department" required>
                    {(props) => (
                      <Combobox
                        {...props}
                        value={departmentId}
                        onChange={setDepartmentId}
                        placeholder="Choose a department"
                        options={departments.map((d) => ({ value: d.id, label: d.name }))}
                      />
                    )}
                  </Field>
                </div>
                <ErrorNotice message={error} />
                <Button
                  type="submit"
                  label="Add course"
                  loading={busyId === 'add'}
                  disabled={!ready}
                />
              </form>
              <div className="mb-4 max-w-md">
                <SearchBar value={search} onChangeText={setSearch} label="Find a course" />
              </div>
              {results.length === 0 ? (
                <StateMessage icon={SearchX} title="No courses" />
              ) : (
                <ul className={LIST_CLASS}>
                  {results.map((course) => (
                    <li
                      key={course.id}
                      className="flex min-h-14 items-center justify-between gap-4 px-4 py-2 sm:px-5"
                    >
                      <span className="min-w-0">
                        <span className="block font-semibold text-foreground">
                          {formatCourse(course)}
                        </span>
                        <span className="text-sm text-muted">
                          {course.department ?? 'No department'}
                        </span>
                      </span>
                      <Button
                        label="Delete"
                        ariaLabel={`Delete ${formatCourse(course)}`}
                        size="sm"
                        variant="danger"
                        onPress={() => setDeleting(course)}
                      />
                    </li>
                  ))}
                </ul>
              )}
            </>
          );
        }}
      </AdminLoad>
      {deleting && (
        <ConfirmDialog
          title={`Delete ${formatCourse(deleting)}?`}
          confirmLabel="Delete course"
          onClose={() => setDeleting(null)}
          onConfirm={async () => {
            await deleteCourse(state.email, deleting.id);
            await state.reload();
          }}
        >
          It’s removed from every teacher who teaches it. Reviews stay, without the course name.
        </ConfirmDialog>
      )}
    </>
  );
}
