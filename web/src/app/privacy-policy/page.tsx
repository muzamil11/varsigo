import Link from 'next/link';
import React from 'react';

import { ContactEmail, InfoPage, InfoSection } from '@/components';
import { pageMetadata } from '@/lib/metadata';

export const metadata = pageMetadata({
  title: 'Privacy Policy',
  description: 'What NEDHub stores about you, who can see it, and how to have it deleted.',
  path: '/privacy-policy',
});

export default function PrivacyPolicyPage() {
  return (
    <InfoPage title="Privacy Policy" description="Last updated December 2026">
      <InfoSection title="1. What we store">
        <ul>
          <li>
            <strong>Your account</strong>: the email address and account ID from your Google
            sign-in, and the display name you type in.
          </li>
          <li>
            <strong>What you post</strong>: reviews, papers, links, questions, answers, votes and
            reports.
          </li>
          <li>
            <strong>Lost &amp; Found posts</strong>: the name, email and WhatsApp number you enter,
            along with the item details.
          </li>
        </ul>
        <p>
          Browsing papers, links, common questions and the GPA calculator doesn’t need an account.
          Grades you enter in the calculator stay in your browser and aren’t sent to us. Your theme
          and privacy choices are kept in your browser too.
        </p>
      </InfoSection>
      <InfoSection title="2. Who can see it">
        <ul>
          <li>
            <strong>Papers and notes</strong> can be opened by anyone once published, with your
            display name.
          </li>
          <li>
            <strong>Reviews, questions and answers</strong> are for signed-in students. They show
            your display name unless you post anonymously. An anonymous post still has your account
            recorded against it, so abuse can be dealt with.
          </li>
          <li>
            <strong>Lost &amp; Found contact details</strong> are shown to every signed-in student
            once the post is approved.
          </li>
          <li>
            <strong>Your email address</strong> isn’t shown on your posts. An admin can see it next
            to links and teachers you suggest.
          </li>
        </ul>
        <p>We don’t sell your data or use it for advertising.</p>
      </InfoSection>
      <InfoSection title="3. Analytics">
        <p>
          We use PostHog to see which pages are used, and actions such as a paper being opened. We
          don’t send it your name, email or account, or what you search for, and session recording
          is off.
        </p>
      </InfoSection>
      <InfoSection title="4. Services we rely on">
        <ul>
          <li>
            <strong>Google and Firebase</strong> handle signing in.
          </li>
          <li>
            <strong>Supabase</strong> stores accounts, posts and uploaded files.
          </li>
          <li>
            <strong>PostHog</strong> provides the analytics described above.
          </li>
        </ul>
        <p>Each has its own privacy policy for the data it handles.</p>
      </InfoSection>
      <InfoSection title="5. Changing or deleting your data">
        <p>
          You can change your display name from the account menu. To have a post or your whole
          account deleted, email <ContactEmail /> from the address you sign in with. See{' '}
          <Link href="/contact">Contact</Link> for what to include.
        </p>
      </InfoSection>
      <InfoSection title="6. Children">
        <p>
          NEDHub is built for university students and isn’t directed at children under 13.
        </p>
      </InfoSection>
      <InfoSection title="7. Changes to this policy">
        <p>If this policy changes, we’ll update this page and the date at the top.</p>
      </InfoSection>
      <InfoSection title="8. Contact">
        <p>
          Questions about this policy: <ContactEmail />.
        </p>
      </InfoSection>
    </InfoPage>
  );
}
