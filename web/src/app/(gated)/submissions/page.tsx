'use client';

import { Inbox } from 'lucide-react';
import Link from 'next/link';
import React, { useState } from 'react';

import { Badge, Button, ConfirmDialog, PageHeader, PageShell, StateMessage } from '@/components';
import { AdminLoad, LIST_CLASS, ROW_CLASS, useAdminData } from '@/features/admin/ui';
import {
  closeLostFoundItem,
  fetchMySubmissions,
  type Submission,
  type SubmissionStatus,
} from '@/features/submissions/api';

const STATUS: Record<SubmissionStatus, { label: string; tone: React.ComponentProps<typeof Badge>['tone'] }> = {
  waiting: { label: 'Waiting for approval', tone: 'warn' },
  live: { label: 'Published', tone: 'ok' },
  closed: { label: 'Closed', tone: 'neutral' },
  declined: { label: 'Not approved', tone: 'danger' },
  hidden: { label: 'Hidden by an admin', tone: 'danger' },
};

const CLOSE_LABEL = { lost: 'I got it back', found: 'Returned to owner' };

export default function MySubmissionsPage() {
  const state = useAdminData(fetchMySubmissions);
  const [closing, setClosing] = useState<Submission | null>(null);

  return (
    <PageShell narrow>
      <PageHeader
        title="My submissions"
        description="Everything you’ve sent, and whether it’s published yet. Papers, reviews and links that weren’t approved are removed from this list."
      />
      <AdminLoad state={state} what="your submissions">
        {(items) =>
          items.length === 0 ? (
            <StateMessage
              icon={Inbox}
              title="Nothing here yet"
              subtitle="Papers, reviews, questions, links and Lost & Found posts you send will show up here."
            >
              <Link href="/papers/upload" className="font-semibold text-link hover:underline">
                Upload a paper
              </Link>
            </StateMessage>
          ) : (
            <ul className={LIST_CLASS}>
              {items.map((item) => (
                <li key={item.id} className={ROW_CLASS}>
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge tone={STATUS[item.status].tone}>{STATUS[item.status].label}</Badge>
                      <span className="text-sm text-muted">
                        {item.kind} · {item.date}
                      </span>
                    </div>
                    <h2 className="mt-1.5 font-bold text-foreground [overflow-wrap:anywhere]">
                      {item.href ? (
                        <Link href={item.href} className="hover:underline">
                          {item.title}
                        </Link>
                      ) : (
                        item.title
                      )}
                    </h2>
                    {item.detail && (
                      <p className="mt-1 line-clamp-2 leading-7 text-muted [overflow-wrap:anywhere]">
                        {item.detail}
                      </p>
                    )}
                  </div>
                  {item.closable && (
                    <Button
                      label={CLOSE_LABEL[item.closable]}
                      variant="ghost"
                      onPress={() => setClosing(item)}
                      className="shrink-0"
                    />
                  )}
                </li>
              ))}
            </ul>
          )
        }
      </AdminLoad>
      {closing?.closable && (
        <ConfirmDialog
          title="Close this post?"
          confirmLabel={CLOSE_LABEL[closing.closable]}
          danger={false}
          onClose={() => setClosing(null)}
          onConfirm={async () => {
            await closeLostFoundItem(closing.id);
            await state.reload();
          }}
        >
          “{closing.title}” and your contact details will no longer show in Lost & Found. You can’t
          reopen it.
        </ConfirmDialog>
      )}
    </PageShell>
  );
}
