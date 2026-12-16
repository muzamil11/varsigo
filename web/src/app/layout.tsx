import type { Metadata } from 'next';
import React, { Suspense } from 'react';

import { AnalyticsPageviewTracker, ErrorBoundary } from '@/components';
import { Footer } from '@/components/Footer';
import { Header } from '@/components/Header';
import { SITE_URL } from '@/lib/site';
import { UrlParamSync } from '@/lib/useUrlParam';
import './globals.css';

const SITE_TITLE = 'NEDHub: NED past papers, teacher reviews and student Q&A';
const SITE_DESCRIPTION =
  'Past papers and notes, teacher reviews, a GPA calculator and answers to common questions, shared by NED University students.';

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: SITE_TITLE,
    template: '%s | NEDHub',
  },
  description: SITE_DESCRIPTION,
  openGraph: {
    title: SITE_TITLE,
    description: SITE_DESCRIPTION,
    url: SITE_URL,
    siteName: 'NEDHub',
    locale: 'en_US',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: SITE_TITLE,
    description: SITE_DESCRIPTION,
  },
};

const THEME_SCRIPT = `(function(){try{var raw=localStorage.getItem('varsigo-theme');var theme=raw?JSON.parse(raw).state.theme:'dark';if(theme==='dark')document.documentElement.classList.add('dark');}catch(e){document.documentElement.classList.add('dark');}})();`;

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script suppressHydrationWarning dangerouslySetInnerHTML={{ __html: THEME_SCRIPT }} />
      </head>
      <body
        className="flex min-h-screen flex-col bg-background antialiased"
        suppressHydrationWarning
      >
        <ErrorBoundary>
          <AnalyticsPageviewTracker />
          <Suspense fallback={null}>
            <UrlParamSync />
          </Suspense>
          <Header />
          <main id="main" tabIndex={-1} className="flex flex-1 flex-col outline-none">{children}</main>
          <Footer />
        </ErrorBoundary>
      </body>
    </html>
  );
}
