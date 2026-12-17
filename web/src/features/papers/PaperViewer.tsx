'use client';

import { ChevronLeft, ChevronRight, Download, ExternalLink, ImageOff, RotateCw, X } from 'lucide-react';
import React, { useEffect, useRef, useState } from 'react';

import { StateMessage } from '@/components';
import { trackEvent } from '@/lib/analytics';
import { buildDownloadUrl, downloadName, getPaperFileType, type Paper } from './data';

const TOOL =
  'inline-flex h-10 min-w-10 items-center justify-center gap-1.5 rounded-control border border-line bg-card px-2.5 text-sm font-semibold text-foreground hover:bg-inset disabled:opacity-40';

/** Full-screen reader for a paper's pages. Arrow keys turn pages. */
export function PaperViewer({ 
  paper,
  startPage = 0,
  onClose,
}: {
  paper: Paper;
  startPage?: number;
  onClose: () => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const [index, setIndex] = useState(startPage);
  // Display only: straightens a sideways photo without touching the file.
  const [rotation, setRotation] = useState(0);
  const [failed, setFailed] = useState<string | null>(null);

  const url = paper.fileUrls[index];
  const count = paper.fileUrls.length;
  const isImage = getPaperFileType(url) === 'image';
  const sideways = rotation % 180 !== 0;

  const go = (next: number) => {
    if (next < 0 || next >= count) return;
    setIndex(next);
    setRotation(0);
  };

  useEffect(() => {
    const opener = document.activeElement as HTMLElement | null;
    const dialog = ref.current;
    if (dialog && !dialog.open) dialog.showModal();
    const overflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = overflow;
      dialog?.close();
      opener?.focus?.();
    };
  }, []);

  return (
    <dialog
      ref={ref}
      aria-label={paper.title}
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      onKeyDown={(event) => {
        if (event.key === 'ArrowLeft') go(index - 1);
        if (event.key === 'ArrowRight') go(index + 1);
      }}
      className="m-0 h-dvh max-h-none w-screen max-w-none bg-background p-0 text-foreground"
    >
      <div className="flex h-full flex-col">
        <div className="flex items-center justify-between gap-3 border-b border-line bg-card px-3 py-2.5 sm:px-5">
          <div className="min-w-0">
            <h2 className="truncate font-bold">{paper.title}</h2>
            <p aria-live="polite" className="text-sm text-muted">
              Page {index + 1} of {count}
            </p>
          </div>
          <button type="button" onClick={onClose} aria-label="Close" className={TOOL}>
            <X size={19} aria-hidden />
          </button>
        </div>

        <div className="flex min-h-0 flex-1 items-center justify-center overflow-hidden p-2 sm:p-5">
          {failed === url ? (
            <StateMessage
              icon={ImageOff}
              title="This page couldn’t be shown"
              subtitle="Try opening the file in a new tab. If that fails too, the file may have been removed."
              onRetry={() => setFailed(null)}
            />
          ) : isImage ? (
            // eslint-disable-next-line @next/next/no-img-element -- full-resolution student upload of unknown size
            <img
              key={url}
              src={url}
              alt={`${paper.title}, page ${index + 1}`}
              onError={() => setFailed(url)}
              style={{
                transform: `rotate(${rotation}deg)`,
                maxWidth: sideways ? '75dvh' : '100%',
                maxHeight: sideways ? '95vw' : '100%',
              }}
              className="object-contain transition-transform"
            />
          ) : (
            <iframe key={url} src={url} title={`${paper.title}, page ${index + 1}`} className="h-full w-full" />
          )}
        </div>

        <div className="flex items-center justify-between gap-2 border-t border-line bg-card px-3 py-2.5 sm:px-5">
          <div className="flex gap-1.5">
            {count > 1 && (
              <>
                <button
                  type="button"
                  onClick={() => go(index - 1)}
                  disabled={index === 0}
                  aria-label="Previous page"
                  className={TOOL}
                >
                  <ChevronLeft size={18} aria-hidden />
                </button>
                <button
                  type="button"
                  onClick={() => go(index + 1)}
                  disabled={index === count - 1}
                  aria-label="Next page"
                  className={TOOL}
                >
                  <ChevronRight size={18} aria-hidden />
                </button>
              </>
            )}
            {isImage && (
              <button
                type="button"
                onClick={() => setRotation((r) => r + 90)}
                aria-label="Rotate page"
                className={TOOL}
              >
                <RotateCw size={17} aria-hidden />
                <span className="hidden sm:inline">Rotate</span>
              </button>
            )}
          </div>
          <div className="flex gap-1.5">
            <a
              href={url}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Open in a new tab"
              className={TOOL}
            >
              <ExternalLink size={17} aria-hidden />
              <span className="hidden sm:inline">New tab</span>
            </a>
            <a
              href={buildDownloadUrl(url, downloadName(paper, index))}
              download
              onClick={() =>
                trackEvent('paper_downloaded', { kind: paper.kind, folder_id: paper.folderId })
              }
              className="inline-flex h-10 items-center gap-1.5 rounded-control bg-accent px-4 text-sm font-semibold text-white hover:bg-accent-strong"
            >
              <Download size={16} aria-hidden />
              Download{count > 1 ? ' page' : ''}
            </a>
          </div>
        </div>
      </div>
    </dialog>
  );
}
