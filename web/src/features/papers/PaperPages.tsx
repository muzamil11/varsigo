'use client';

import { Check, Download, Link2, Maximize2, Share2 } from 'lucide-react';
import React, { useState } from 'react';

import { Button, ButtonLink } from '@/components';
import { trackEvent } from '@/lib/analytics';
import { buildDownloadUrl, downloadName, getPaperFileType, type Paper } from './data';
import { PaperViewer } from './PaperViewer';

const LINK_BUTTON =
  'inline-flex min-h-9 items-center gap-2 rounded-control border border-line bg-card px-3 text-sm font-semibold text-foreground hover:bg-inset';

/** Sends a paper's address to a WhatsApp chat or the clipboard. */
export function SharePaper({ title, url }: { title: string; url: string }) {
  const [state, setState] = useState<'idle' | 'copied' | 'failed'>('idle');

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(url);
      setState('copied');
      setTimeout(() => setState('idle'), 2500);
    } catch {
      setState('failed');
    }
  };

  return (
    <>
      <ButtonLink
        href={`https://wa.me/?text=${encodeURIComponent(`${title}\n${url}`)}`}
        icon={Share2}
        label="Share on WhatsApp"
        external
      />
      <Button
        label={state === 'copied' ? 'Link copied' : 'Copy link'}
        icon={state === 'copied' ? Check : Link2}
        variant="ghost"
        onPress={copy}
      />
      <span role="status" className={state === 'failed' ? 'basis-full text-sm text-danger' : 'sr-only'}>
        {state === 'copied' && 'Link copied'}
        {state === 'failed' && 'Your browser blocked copying. Copy the address from the address bar instead.'}
      </span>
    </>
  );
}

/** Every page of a paper, one under the other. */
export function PaperPages({ paper }: { paper: Paper }) {
  const [open, setOpen] = useState<number | null>(null);
  const count = paper.fileUrls.length;

  return (
    <>
      <ol className="space-y-6">
        {paper.fileUrls.map((url, i) => {
          const label = count > 1 ? `page ${i + 1} of ${count}` : 'the paper';
          return (
            <li key={url} className="overflow-hidden rounded-surface border border-line bg-card">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line px-4 py-2.5">
                <h2 className="text-sm font-semibold text-foreground">
                  {count > 1 ? `Page ${i + 1} of ${count}` : 'Paper'}
                </h2>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setOpen(i)}
                    aria-label={`View ${label} full screen`}
                    className={LINK_BUTTON}
                  >
                    <Maximize2 size={15} aria-hidden />
                    Full screen
                  </button>
                  <a
                    href={buildDownloadUrl(url, downloadName(paper, i))}
                    download
                    aria-label={`Download ${label}`}
                    onClick={() =>
                      trackEvent('paper_downloaded', { kind: paper.kind, folder_id: paper.folderId })
                    }
                    className={LINK_BUTTON}
                  >
                    <Download size={15} aria-hidden />
                    Download
                  </a>
                </div>
              </div>
              {getPaperFileType(url) === 'image' ? (
                // eslint-disable-next-line @next/next/no-img-element -- full-resolution student upload of unknown size
                <img
                  src={url}
                  alt={`${paper.title}${count > 1 ? `, page ${i + 1}` : ''}`}
                  loading={i === 0 ? 'eager' : 'lazy'}
                  className="mx-auto min-h-40 w-full object-contain"
                />
              ) : (
                <iframe
                  src={url}
                  title={`${paper.title}${count > 1 ? `, page ${i + 1}` : ''}`}
                  loading="lazy"
                  className="h-[80dvh] w-full"
                />
              )}
            </li>
          );
        })}
      </ol>
      {open !== null && <PaperViewer paper={paper} startPage={open} onClose={() => setOpen(null)} />}
    </>
  );
}
