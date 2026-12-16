import React from 'react';

import { Switch } from './Switch';

export function AnonymousToggle({
  checked,
  onChange,
}: {
  checked: boolean;
  onChange: (checked: boolean) => void;
}) {
  return (
    <div className="flex items-center justify-between gap-4 rounded-control border border-line px-4 py-3">
      <div>
        <p className="font-semibold text-foreground">Post anonymously</p>
        <p className="mt-0.5 text-sm leading-6 text-muted">
          {checked
            ? 'Other students won’t see your name. It stays linked to your account to prevent abuse.'
            : 'Your display name will be shown.'}
        </p>
      </div>
      <Switch checked={checked} onChange={onChange} label="Post anonymously" />
    </div>
  );
}
