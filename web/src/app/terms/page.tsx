import Link from 'next/link';
import React from 'react';

import { ContactEmail, InfoPage, InfoSection } from '@/components';
import { pageMetadata } from '@/lib/metadata';

export const metadata = pageMetadata({
  title: 'Terms of Use',
  description: 'The terms that apply to using NEDHub.',
  path: '/terms',
});

export default function TermsPage() {
  return (
    <InfoPage title="Terms of Use" description="Last updated December 2026">
      <InfoSection title="1. What NEDHub is">
        <p>
          NEDHub is an independent, student-run site. It isn’t affiliated with, endorsed by, or
          operated by NED University. Reviews, ratings, papers, notes, questions and answers come
          from students and reflect their own views, not the university’s or NEDHub’s.
        </p>
      </InfoSection>
      <InfoSection title="2. Accounts">
        <p>
          You sign in with Google. By signing in, you agree to these terms. You’re responsible for
          anything posted from your account.
        </p>
      </InfoSection>
      <InfoSection title="3. Content you submit">
        <p>
          What you post stays yours, but by posting it you let NEDHub store it, display it and share
          it through the site and app. Published papers, notes and links can be opened by anyone,
          without signing in.
        </p>
        <p>You’re responsible for what you submit. Don’t post:</p>
        <ul>
          <li>Harassing, defamatory or deliberately false content about any person</li>
          <li>Copyrighted material you don’t have the right to share</li>
          <li>Anyone else’s personal or private information</li>
          <li>Spam, malware or anything illegal</li>
        </ul>
      </InfoSection>
      <InfoSection title="4. Moderation">
        <p>
          Teacher reviews, papers and links are normally checked by an admin before they appear, and
          Lost &amp; Found posts always are. Questions and answers appear straight away. Students
          can report reviews, questions and answers. Reported or rule-breaking content may be
          removed without notice. If something about you needs to come down,{' '}
          <Link href="/contact">get in touch</Link>.
        </p>
      </InfoSection>
      <InfoSection title="5. No warranty">
        <p>
          NEDHub is provided “as is”, with no guarantee of uptime, accuracy or availability. Teacher
          reviews are student opinions, not verified facts. Papers and notes may contain mistakes or
          be out of date. The GPA calculator gives an estimate, not an official result.
        </p>
      </InfoSection>
      <InfoSection title="6. Limitation of liability">
        <p>
          To the fullest extent permitted by law, NEDHub and its maintainer aren’t liable for any
          damages arising from your use of the site or reliance on content posted on it.
        </p>
      </InfoSection>
      <InfoSection title="7. Changes">
        <p>
          These terms may change. Continued use after a change means you accept the updated terms.
        </p>
      </InfoSection>
      <InfoSection title="8. Contact">
        <p>
          Questions about these terms: <ContactEmail />.
        </p>
      </InfoSection>
    </InfoPage>
  );
}
