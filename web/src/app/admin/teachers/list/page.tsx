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
  addTeacher,
  approveTeacherSuggestion,
  assignTeacherCourse,
  deleteTeacher,
  fetchAdminCourses,
  fetchAdminDepartments,
  fetchAdminTeachers,
  fetchPendingTeacherSuggestions,
  rejectTeacherSuggestion,
} from '@/features/admin/api';
import type { AdminCourse, AdminDepartment, AdminTeacher } from '@/features/admin/data';
import {
  AdminHeading,
  AdminLoad,
  LIST_CLASS,
  ROW_CLASS,
  useAdminData,
  useRowAction,
} from '@/features/admin/ui';
import { formatCourse } from '@/features/courses/types';

const load = async (email: string) => {
  const [teachers, departments, courses, suggestions] = await Promise.all([
    fetchAdminTeachers(email),
    fetchAdminDepartments(email),
    fetchAdminCourses(email),
    fetchPendingTeacherSuggestions(email),
  ]);
  return { teachers, departments, courses, suggestions };
};

export default function AdminTeachersListPage() {
  const state = useAdminData(load);
  const { busyId, error, run } = useRowAction(state.reload);
  const [search, setSearch] = useState('');
  const [deleting, setDeleting] = useState<AdminTeacher | null>(null);

  return (
    <AdminLoad state={state} what="the teachers">
      {({ teachers, departments, courses, suggestions }) => {
        const query = search.trim().toLowerCase();
        const results = teachers.filter((t) =>
          `${t.name} ${t.department ?? ''}`.toLowerCase().includes(query),
        );
        return (
          <div className="space-y-10">
            <ErrorNotice message={error} />
            {suggestions.length > 0 && (
              <section>
                <AdminHeading title="Suggested by students" />
                <ul className={LIST_CLASS}>
                  {suggestions.map((suggestion) => (
                    <li key={suggestion.id} className={ROW_CLASS}>
                      <div>
                        <h3 className="font-bold text-foreground">{suggestion.name}</h3>
                        <p className="text-sm text-muted">
                          {suggestion.departmentName ?? 'No department'} · from{' '}
                          {suggestion.suggestedBy}, {suggestion.createdAt}
                        </p>
                      </div>
                      <div className="flex shrink-0 gap-2">
                        <Button
                          label="Approve"
                          ariaLabel={`Approve ${suggestion.name}`}
                          size="sm"
                          loading={busyId === suggestion.id}
                          onPress={() =>
                            run(suggestion.id, () =>
                              approveTeacherSuggestion(state.email, suggestion),
                            )
                          }
                        />
                        <Button
                          label="Reject"
                          ariaLabel={`Reject ${suggestion.name}`}
                          size="sm"
                          variant="danger"
                          disabled={busyId === suggestion.id}
                          onPress={() =>
                            run(suggestion.id, () =>
                              rejectTeacherSuggestion(state.email, suggestion.id),
                            )
                          }
                        />
                      </div>
                    </li>
                  ))}
                </ul>
              </section>
            )}

            <AddTeacher
              email={state.email}
              departments={departments}
              courses={courses}
              onAdded={state.reload}
            />

            <section>
              <AdminHeading title={`Teachers (${teachers.length})`} />
              <div className="mb-4 max-w-md">
                <SearchBar value={search} onChangeText={setSearch} label="Find a teacher" />
              </div>
              {results.length === 0 ? (
                <StateMessage icon={SearchX} title="No teachers" />
              ) : (
                <ul className={LIST_CLASS}>
                  {results.map((teacher) => {
                    const assignable = courses.filter(
                      (c) =>
                        c.departmentId === teacher.departmentId &&
                        !teacher.courses.some((assigned) => assigned.id === c.id),
                    );
                    return (
                      <li key={teacher.id} className={ROW_CLASS}>
                        <div className="min-w-0 flex-1">
                          <h3 className="font-bold text-foreground">{teacher.name}</h3>
                          <p className="text-sm leading-6 text-muted">
                            {teacher.department ?? 'No department'} ·{' '}
                            {teacher.courses.map(formatCourse).join(', ') || 'No courses'}
                          </p>
                          {teacher.departmentId && assignable.length > 0 && (
                            <Combobox
                              label={`Add a course to ${teacher.name}`}
                              value=""
                              onChange={(courseId) =>
                                run(teacher.id, () =>
                                  assignTeacherCourse(state.email, teacher.id, courseId),
                                )
                              }
                              disabled={busyId === teacher.id}
                              placeholder="Add a course…"
                              options={assignable.map((c) => ({
                                value: c.id,
                                label: formatCourse(c),
                              }))}
                              containerClassName="mt-3 max-w-sm"
                            />
                          )}
                        </div>
                        <Button
                          label="Delete"
                          ariaLabel={`Delete ${teacher.name}`}
                          size="sm"
                          variant="danger"
                          onPress={() => setDeleting(teacher)}
                          className="self-start"
                        />
                      </li>
                    );
                  })}
                </ul>
              )}
            </section>

            {deleting && (
              <ConfirmDialog
                title={`Delete ${deleting.name}?`}
                confirmLabel="Delete teacher and reviews"
                onClose={() => setDeleting(null)}
                onConfirm={async () => {
                  await deleteTeacher(state.email, deleting.id);
                  await state.reload();
                }}
              >
                Every student review of this teacher is deleted too. This can’t be undone.
              </ConfirmDialog>
            )}
          </div>
        );
      }}
    </AdminLoad>
  );
}

function AddTeacher({
  email,
  departments,
  courses,
  onAdded,
}: {
  email: string;
  departments: AdminDepartment[];
  courses: AdminCourse[];
  onAdded: () => Promise<void>;
}) {
  const [name, setName] = useState('');
  const [departmentId, setDepartmentId] = useState('');
  const [courseIds, setCourseIds] = useState<string[]>([]);
  const { busyId, error, run } = useRowAction(onAdded);
  const options = courses.filter((c) => c.departmentId === departmentId);
  const ready = Boolean(name.trim() && departmentId);

  const add = (event: React.FormEvent) => {
    event.preventDefault();
    if (!ready) return;
    void run('add', async () => {
      await addTeacher({ adminEmail: email, name: name.trim(), departmentId, courseIds });
      setName('');
      setCourseIds([]);
    });
  };

  return (
    <section>
      <AdminHeading title="Add a teacher" />
      <form onSubmit={add} className="space-y-4 rounded-surface border border-line bg-card p-4 sm:p-5">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Name" required>
            {(props) => (
              <input
                {...props}
                value={name}
                onChange={(e) => setName(e.target.value)}
                className={INPUT_CLASS}
              />
            )}
          </Field>
          <Field label="Department" required>
            {(props) => (
              <Combobox
                {...props}
                value={departmentId}
                onChange={(value) => {
                  setDepartmentId(value);
                  setCourseIds([]);
                }}
                placeholder="Choose a department"
                options={departments.map((d) => ({ value: d.id, label: d.name }))}
              />
            )}
          </Field>
        </div>
        {departmentId && options.length > 0 && (
          <fieldset>
            <legend className="mb-1.5 text-sm font-semibold text-foreground">
              Courses <span className="font-normal text-muted">(optional)</span>
            </legend>
            <div className="grid gap-x-4 sm:grid-cols-2">
              {options.map((course) => (
                <label key={course.id} className="flex min-h-10 items-center gap-2.5 text-foreground">
                  <input
                    type="checkbox"
                    checked={courseIds.includes(course.id)}
                    onChange={() =>
                      setCourseIds((ids) =>
                        ids.includes(course.id)
                          ? ids.filter((id) => id !== course.id)
                          : [...ids, course.id],
                      )
                    }
                    className="h-4 w-4 shrink-0 accent-accent"
                  />
                  {formatCourse(course)}
                </label>
              ))}
            </div>
          </fieldset>
        )}
        <ErrorNotice message={error} />
        <Button type="submit" label="Add teacher" loading={busyId === 'add'} disabled={!ready} />
      </form>
    </section>
  );
}
