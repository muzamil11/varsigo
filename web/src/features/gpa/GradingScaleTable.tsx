import { ChevronDown } from 'lucide-react';
import React from 'react';

import { GRADE_OPTIONS, GRADING_SOURCE } from './data';

/** Built from the same list the calculator uses. */
export function GradingScaleTable() {
  return (
    <details className="group rounded-surface border border-line bg-card">
      <summary className="flex min-h-14 items-center justify-between gap-3 px-4 font-semibold text-foreground -outline-offset-2 hover:bg-inset sm:px-5">
        Grades, points and marks
        <ChevronDown
          size={18}
          className="shrink-0 text-muted transition-transform group-open:rotate-180"
          aria-hidden
        />
      </summary>
      <div className="px-4 pb-5 sm:px-5">
        <table className="w-full text-left text-[0.9375rem]">
          <thead className="border-b border-line text-sm text-muted">
            <tr>
              <th scope="col" className="py-2 pr-4 font-semibold">Grade</th>
              <th scope="col" className="py-2 pr-4 font-semibold">Points</th>
              <th scope="col" className="py-2 font-semibold">Marks (undergraduate) or meaning</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {GRADE_OPTIONS.map((grade) => (
              <tr key={grade.code}>
                <th scope="row" className="py-2 pr-4 font-semibold text-foreground">{grade.code}</th>
                <td className="py-2 pr-4 text-foreground">
                  {grade.gradePoint === null ? 'Not counted' : grade.gradePoint.toFixed(1)}
                </td>
                <td className="py-2 text-muted">{grade.detail}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <p className="mt-4 text-sm leading-6 text-muted">
          Marks are from NED’s{' '}
          <a
            href={GRADING_SOURCE.url}
            target="_blank"
            rel="noopener noreferrer"
            className="text-link underline"
          >
            {GRADING_SOURCE.title}
          </a>
          , for undergraduates. Postgraduate marks may be divided differently, so use the letter
          grade you were given.
        </p>
      </div>
    </details>
  );
}
