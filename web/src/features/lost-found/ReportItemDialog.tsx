'use client';

import React, { useRef, useState } from 'react';

import {
  Button,
  ChoiceGroup,
  Dialog,
  ErrorNotice,
  Field,
  focusFirstError,
  INPUT_CLASS,
} from '@/components';
import { trackEvent } from '@/lib/analytics';
import { messageOf } from '@/lib/errors';
import { normalizeUrl } from '@/lib/url';
import { submitLostFoundItem } from './api';
import { whatsappUrl, type LostFoundInput } from './data';

export function emptyReport(
  user: { name: string | null; email: string | null } | null,
): LostFoundInput {
  return {
    kind: 'lost',
    itemName: '',
    description: '',
    university: 'NED University',
    campus: '',
    location: '',
    contactName: user?.name ?? '',
    whatsapp: '',
    email: user?.email ?? '',
    photoUrl: '',
  };
}

function problemsIn(input: LostFoundInput): Partial<Record<keyof LostFoundInput, string>> {
  const problems: Partial<Record<keyof LostFoundInput, string>> = {};
  if (input.itemName.trim().length < 2) problems.itemName = 'Say what the item is.';
  if (input.description.trim().length < 10) {
    problems.description = 'Describe it in at least 10 characters.';
  }
  if (input.location.trim().length < 3) problems.location = 'Say where it was lost or found.';
  if (input.photoUrl.trim() && !normalizeUrl(input.photoUrl)) {
    problems.photoUrl = 'Enter a full web address, or leave this empty.';
  }
  if (input.contactName.trim().length < 2) problems.contactName = 'Enter a name.';
  if (!/^\S+@\S+\.\S+$/.test(input.email.trim())) problems.email = 'Enter a valid email address.';
  if (input.whatsapp.trim() && !whatsappUrl(input.whatsapp)) {
    problems.whatsapp = 'Enter a full number, such as 0300 1234567, or leave this empty.';
  }
  return problems;
}

interface ReportItemDialogProps {
  value: LostFoundInput;
  onChange: (value: LostFoundInput) => void;
  onClose: () => void;
  onSent: () => void;
}

export function ReportItemDialog({ value, onChange, onClose, onSent }: ReportItemDialogProps) {
  const formRef = useRef<HTMLFormElement>(null);
  const [checked, setChecked] = useState(false);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const problems = checked ? problemsIn(value) : {};

  const bind = (key: keyof LostFoundInput) => ({
    value: value[key],
    onChange: (event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
      onChange({ ...value, [key]: event.target.value }),
    className: INPUT_CLASS,
  });

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setChecked(true);
    if (Object.keys(problemsIn(value)).length > 0) {
      focusFirstError(formRef.current);
      return;
    }
    setSending(true);
    setError(null);
    try {
      await submitLostFoundItem({ ...value, photoUrl: normalizeUrl(value.photoUrl) ?? '' });
      trackEvent('lost_found_reported', { kind: value.kind });
      onSent();
    } catch (err) {
      setError(messageOf(err));
      setSending(false);
    }
  };

  return (
    <Dialog title="Report an item" onClose={onClose} busy={sending}>
      <form ref={formRef} onSubmit={submit} noValidate className="space-y-5">
        <ChoiceGroup
          label="What happened?"
          value={value.kind}
          onChange={(kind) => onChange({ ...value, kind })}
          options={[
            { value: 'lost', label: 'I lost something' },
            { value: 'found', label: 'I found something' },
          ]}
        />
        <Field label="Item" error={problems.itemName} required>
          {(props) => <input {...props} {...bind('itemName')} placeholder="Black calculator" />}
        </Field>
        <Field
          label="Description"
          hint={
            value.kind === 'found'
              ? 'Leave out one detail, so you can ask the owner for it.'
              : 'Colour, brand and anything that sets it apart.'
          }
          error={problems.description}
          required
        >
          {(props) => <textarea {...props} {...bind('description')} rows={3} />}
        </Field>
        <div className="grid gap-5 sm:grid-cols-2">
          <Field label="Where" error={problems.location} required>
            {(props) => <input {...props} {...bind('location')} placeholder="Main library" />}
          </Field>
          <Field label="Campus" optional>
            {(props) => <input {...props} {...bind('campus')} placeholder="Main campus" />}
          </Field>
        </div>
        <Field label="Link to a photo" error={problems.photoUrl} optional>
          {(props) => <input {...props} {...bind('photoUrl')} type="url" placeholder="https://" />}
        </Field>
        <div className="space-y-5 border-t border-line pt-5">
          <p className="text-sm leading-6 text-muted">
            These contact details are shown to every signed-in student.
          </p>
          <Field label="Your name" error={problems.contactName} required>
            {(props) => <input {...props} {...bind('contactName')} autoComplete="name" />}
          </Field>
          <div className="grid gap-5 sm:grid-cols-2">
            <Field label="Email" error={problems.email} required>
              {(props) => <input {...props} {...bind('email')} type="email" autoComplete="email" />}
            </Field>
            <Field label="WhatsApp" error={problems.whatsapp} optional>
              {(props) => <input {...props} {...bind('whatsapp')} type="tel" autoComplete="tel" />}
            </Field>
          </div>
        </div>
        <ErrorNotice message={error} />
        <div className="flex justify-end gap-2">
          <Button label="Cancel" variant="ghost" onPress={onClose} disabled={sending} />
          <Button type="submit" label="Send report" loading={sending} />
        </div>
      </form>
    </Dialog>
  );
}
