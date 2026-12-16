'use client';

import React, { useState } from 'react';

import { ErrorNotice, Switch } from '@/components';
import { AdminHeading, AdminLoad, LIST_CLASS, useAdminData } from '@/features/admin/ui';
import { fetchStoredModerationSettings, updateModerationSettings } from '@/features/settings/api';
import type { ModerationSettings } from '@/features/settings/data';
import { messageOf } from '@/lib/errors';

const TOGGLES: { key: keyof ModerationSettings; label: string }[] = [
  { key: 'reviewsRequireApproval', label: 'Teacher reviews' },
  { key: 'uploadsRequireApproval', label: 'Papers and notes' },
  { key: 'importantLinksRequireApproval', label: 'Links' },
  { key: 'teacherSuggestionsRequireApproval', label: 'Teacher suggestions from the mobile app' },
];

export default function AdminSettingsPage() {
  const state = useAdminData<ModerationSettings>(fetchStoredModerationSettings);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const toggle = async (key: keyof ModerationSettings, value: boolean) => {
    setSaving(true);
    setError(null);
    try {
      await updateModerationSettings(state.email, { [key]: value });
      await state.reload();
    } catch (err) {
      setError(messageOf(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      <AdminHeading title="Check before publishing">
        When a switch is off, new submissions of that kind go live without you seeing them.
      </AdminHeading>
      <ErrorNotice message={error} className="mb-4" />
      <AdminLoad state={state} what="the settings">
        {(settings) => (
          <ul className={LIST_CLASS}>
            {TOGGLES.map(({ key, label }) => (
              <li key={key} className="flex min-h-16 items-center justify-between gap-4 px-4 sm:px-5">
                <div>
                  <p className="font-semibold text-foreground">{label}</p>
                  <p className="text-sm text-muted">
                    {settings[key] ? 'Wait for approval' : 'Published straight away'}
                  </p>
                </div>
                <Switch
                  checked={settings[key]}
                  onChange={(value) => toggle(key, value)}
                  disabled={saving}
                  label={`Check ${label} before publishing`}
                />
              </li>
            ))}
            <li className="px-4 py-4 sm:px-5">
              <p className="font-semibold text-foreground">Lost &amp; Found</p>
              <p className="text-sm text-muted">Always waits for approval</p>
            </li>
          </ul>
        )}
      </AdminLoad>
    </>
  );
}
