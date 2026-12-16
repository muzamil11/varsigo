'use client';

import { Check } from 'lucide-react';
import React from 'react';

import { Badge, Button, ErrorNotice, StateMessage } from '@/components';
import {
  dismissCommunityReport,
  fetchReportedCommunity,
  hideCommunityItem,
} from '@/features/admin/api';
import {
  AdminHeading,
  AdminLoad,
  LIST_CLASS,
  ROW_CLASS,
  useAdminData,
  useRowAction,
} from '@/features/admin/ui';
import { plural } from '@/lib/format';

export default function AdminCommunityPage() {
  const state = useAdminData(fetchReportedCommunity);
  const { busyId, error, run } = useRowAction(state.reload);

  return (
    <>
      <AdminHeading title="Reported Q&A">
        Keep clears the reports. Hide takes it off the site.
      </AdminHeading>
      <ErrorNotice message={error} className="mb-4" />
      <AdminLoad state={state} what="the reports">
        {(reports) =>
          reports.length === 0 ? (
            <StateMessage icon={Check} title="Nothing waiting" />
          ) : (
            <ul className={LIST_CLASS}>
              {reports.map((report) => (
                <li key={report.id} className={ROW_CLASS}>
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge>{report.kind === 'question' ? 'Question' : 'Answer to'}</Badge>
                      <h3 className="font-bold text-foreground">{report.title}</h3>
                    </div>
                    {report.body && (
                      <p className="mt-2 whitespace-pre-line leading-7 text-foreground [overflow-wrap:anywhere]">
                        {report.body}
                      </p>
                    )}
                    <p className="mt-1 text-sm text-muted">
                      {plural(report.reportedCount, 'report')} · posted {report.createdAt}
                    </p>
                  </div>
                  <div className="flex shrink-0 gap-2">
                    <Button
                      label="Keep"
                      ariaLabel={`Keep ${report.kind}: ${report.title}`}
                      size="sm"
                      variant="ghost"
                      disabled={busyId === report.id}
                      onPress={() =>
                        run(report.id, () => dismissCommunityReport(state.email, report))
                      }
                    />
                    <Button
                      label="Hide"
                      ariaLabel={`Hide ${report.kind}: ${report.title}`}
                      size="sm"
                      variant="danger"
                      disabled={busyId === report.id}
                      onPress={() => run(report.id, () => hideCommunityItem(state.email, report))}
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
