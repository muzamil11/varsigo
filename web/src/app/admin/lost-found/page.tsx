'use client';

import { Check } from 'lucide-react';
import React from 'react';

import { Badge, Button, ErrorNotice, StateMessage } from '@/components';
import {
  AdminHeading,
  AdminLoad,
  LIST_CLASS,
  ROW_CLASS,
  useAdminData,
  useRowAction,
} from '@/features/admin/ui';
import {
  approveLostFoundItem,
  fetchPendingLostFoundItems,
  rejectLostFoundItem,
} from '@/features/lost-found/api';
import { LOST_FOUND_KIND_LABELS } from '@/features/lost-found/data';

export default function AdminLostFoundPage() {
  const state = useAdminData(fetchPendingLostFoundItems);
  const { busyId, error, run } = useRowAction(state.reload);

  return (
    <>
      <AdminHeading title="Lost & Found">
        Approving a post shows its contact details to every signed-in student.
      </AdminHeading>
      <ErrorNotice message={error} className="mb-4" />
      <AdminLoad state={state} what="the posts">
        {(items) =>
          items.length === 0 ? (
            <StateMessage icon={Check} title="Nothing waiting" />
          ) : (
            <ul className={LIST_CLASS}>
              {items.map((item) => (
                <li key={item.id} className={ROW_CLASS}>
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge tone={item.kind === 'lost' ? 'warn' : 'ok'}>
                        {LOST_FOUND_KIND_LABELS[item.kind]}
                      </Badge>
                      <h3 className="font-bold text-foreground">{item.itemName}</h3>
                    </div>
                    <p className="mt-2 whitespace-pre-line leading-7 text-foreground [overflow-wrap:anywhere]">
                      {item.description}
                    </p>
                    <p className="mt-1 text-sm text-muted [overflow-wrap:anywhere]">
                      {[
                        item.location,
                        item.campus,
                        item.contactName,
                        item.email,
                        item.whatsapp,
                        item.createdAt,
                      ]
                        .filter(Boolean)
                        .join(' · ')}
                    </p>
                    {item.photoUrl && (
                      <a
                        href={item.photoUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="mt-1 inline-flex min-h-9 items-center text-sm text-link underline [overflow-wrap:anywhere]"
                      >
                        Photo: {item.photoUrl}
                      </a>
                    )}
                  </div>
                  <div className="flex shrink-0 gap-2">
                    <Button
                      label="Approve"
                      ariaLabel={`Approve ${item.itemName}`}
                      size="sm"
                      loading={busyId === item.id}
                      onPress={() => run(item.id, () => approveLostFoundItem(item.id))}
                    />
                    <Button
                      label="Reject"
                      ariaLabel={`Reject ${item.itemName}`}
                      size="sm"
                      variant="danger"
                      disabled={busyId === item.id}
                      onPress={() => run(item.id, () => rejectLostFoundItem(item.id))}
                    />
                  </div>
                </li>
              ))}
            </ul>
          )
        }
      </AdminLoad>
    </>
  );
}
