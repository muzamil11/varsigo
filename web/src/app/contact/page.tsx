import { Mail } from 'lucide-react';
import React from 'react';

import { ButtonLink, InfoPage, InfoSection, Notice } from '@/components';
import { CONTACT_EMAIL } from '@/lib/contact';
import { pageMetadata } from '@/lib/metadata';

export const metadata = pageMetadata({
  title: 'Contact',
  description: 'Report a problem with NEDHub, ask for something to be removed, or send feedback.',
  path: '/contact',
});

export default function ContactPage() {
  return (
    <InfoPage
      title="Contact"
      description="One student runs NEDHub, so a reply can take a few days."
    >
      {CONTACT_EMAIL ? (
        <div>
          <ButtonLink
            href={`mailto:${CONTACT_EMAIL}`}
            external
            icon={Mail}
            label="Send an email"
          />
          <p className="mt-3 text-muted">
            Or write to{' '}
            <span className="font-semibold text-foreground [overflow-wrap:anywhere]">
              {CONTACT_EMAIL}
            </span>
          </p>
        </div>
      ) : (
        <Notice tone="warn">There’s no contact address set up right now.</Notice>
      )}
      <InfoSection title="Help us sort it out quickly">
        <ul>
          <li>
            <strong>Something to remove</strong>, such as a review about you or a paper you own:
            send the page’s link and say what’s wrong with it.
          </li>
          <li>
            <strong>Delete your account</strong>: write from the Google address you sign in with.
          </li>
          <li>
            <strong>Something broken</strong>: say which page, what you tapped, and what happened.
          </li>
        </ul>
      </InfoSection>
      <InfoSection title="Reporting a post">
        <p>
          You can report a review, question or answer with the Report button beside it. That’s
          usually faster than email.
        </p>
      </InfoSection>
    </InfoPage>
  );
}
