import React from 'react';

import { Screen } from '@/components';
import { FaqAccordion } from '@/features/faq/FaqAccordion';
import { pageMetadata } from '@/lib/metadata';

export const metadata = pageMetadata({
  title: 'FAQ',
  description:
    'Answers about NED University admissions, entry tests, results, transcripts and academic documents.',
  path: '/faq',
});

export default function FaqPage() {
  return (
    <Screen>
      <FaqAccordion />
    </Screen>
  );
}
