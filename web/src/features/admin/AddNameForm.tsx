'use client';

import React, { useState } from 'react';

import { Button, ErrorNotice, Field, INPUT_CLASS } from '@/components';
import { useRowAction } from './ui';

/** One text box and an Add button: departments and subjects. */
export function AddNameForm({
  label,
  placeholder,
  onAdd,
  onAdded,
}: {
  label: string;
  placeholder?: string;
  onAdd: (name: string) => Promise<void>;
  onAdded: () => Promise<void>;
}) {
  const [name, setName] = useState('');
  const { busyId, error, run } = useRowAction(onAdded);

  return (
    <form
      className="mb-4"
      onSubmit={(event) => {
        event.preventDefault();
        if (!name.trim()) return;
        void run('add', async () => {
          await onAdd(name.trim());
          setName('');
        });
      }}
    >
      <div className="flex items-end gap-2">
        <Field label={label} className="min-w-0 max-w-md flex-1">
          {(props) => (
            <input
              {...props}
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder={placeholder}
              className={INPUT_CLASS}
            />
          )}
        </Field>
        <Button type="submit" label="Add" loading={busyId === 'add'} disabled={!name.trim()} />
      </div>
      <ErrorNotice message={error} className="mt-3" />
    </form>
  );
}
