import Link from 'next/link';
import React from 'react';

import { InfoPage, InfoSection } from '@/components';
import { pageMetadata } from '@/lib/metadata';

export const metadata = pageMetadata({
  title: 'About',
  description:
    'NEDHub is an independent site for NED University students, built by a student: teacher reviews, past papers, Q&A and more.',
  path: '/about',
});

export default function AboutPage() {
  return (
    <InfoPage
      title="About NEDHub"
      description="A free site for NED University students, built and looked after by a CS&IT student."
    >
      <InfoSection title="What you can do here">
        <ul>
          <li>
            <Link href="/papers">Find past papers and notes</Link> that other students have shared.
          </li>
          <li>
            <Link href="/teachers">Read teacher reviews</Link> before you choose a course.
          </li>
          <li>
            <Link href="/gpa-calculator">Work out your GPA</Link> with NED’s grade points.
          </li>
          <li>
            <Link href="/questions">Ask other students</Link>, or check the{' '}
            <Link href="/faq">common questions</Link> first.
          </li>
          <li>
            <Link href="/lost-found">Report something lost or found</Link> on campus.
          </li>
        </ul>
        <p>
          Papers, the calculator and the common questions are open to everyone. The rest needs a
          Google sign-in.
        </p>
      </InfoSection>
      <InfoSection title="Not an official NED site">
        <p>
          NEDHub isn’t run or endorsed by NED University. Reviews and answers are students’ own
          opinions. For anything that affects your degree, such as deadlines, fees or results, check
          with the university.
        </p>
      </InfoSection>
      <InfoSection title="Found a problem?">
        <p>
          <Link href="/contact">Get in touch</Link> about bugs, ideas, or something that should be
          taken down.
        </p>
      </InfoSection>
    </InfoPage>
  );
}
