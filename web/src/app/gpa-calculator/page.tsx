import React from 'react';

import { Screen } from '@/components';
import { GpaCalculator } from '@/features/gpa/GpaCalculator';
import { pageMetadata } from '@/lib/metadata';

export const metadata = pageMetadata({
  title: 'GPA calculator',
  description: 'Work out your semester GPA and new CGPA with NED University grade points.',
  path: '/gpa-calculator',
});

export default function GpaCalculatorPage() {
  return (
    <Screen>
      <GpaCalculator />
    </Screen>
  );
}
