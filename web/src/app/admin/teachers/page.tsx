'use client';

import React, { useState } from 'react';

import { Button, ConfirmDialog } from '@/components';
import { AddNameForm } from '@/features/admin/AddNameForm';
import { addDepartment, deleteDepartment, fetchAdminDepartments } from '@/features/admin/api';
import type { AdminDepartment } from '@/features/admin/data';
import { AdminHeading, AdminLoad, LIST_CLASS, useAdminData } from '@/features/admin/ui';

export default function AdminDepartmentsPage() {
  const state = useAdminData(fetchAdminDepartments);
  const [deleting, setDeleting] = useState<AdminDepartment | null>(null);

  return (
    <>
      <AdminHeading title="Departments" />
      <AddNameForm
        label="New department"
        onAdd={(name) => addDepartment(state.email, name)}
        onAdded={state.reload}
      />
      <AdminLoad state={state} what="the departments">
        {(departments) => (
          <ul className={LIST_CLASS}>
            {departments.map((department) => (
              <li
                key={department.id}
                className="flex min-h-14 items-center justify-between gap-4 px-4 py-2 sm:px-5"
              >
                <span className="font-semibold text-foreground">{department.name}</span>
                <Button
                  label="Delete"
                  ariaLabel={`Delete ${department.name}`}
                  size="sm"
                  variant="danger"
                  onPress={() => setDeleting(department)}
                />
              </li>
            ))}
          </ul>
        )}
      </AdminLoad>
      {deleting && (
        <ConfirmDialog
          title={`Delete ${deleting.name}?`}
          confirmLabel="Delete department"
          onClose={() => setDeleting(null)}
          onConfirm={async () => {
            await deleteDepartment(state.email, deleting.id);
            await state.reload();
          }}
        >
          Its teachers, courses, papers and questions stay, but will no longer belong to a
          department.
        </ConfirmDialog>
      )}
    </>
  );
}
