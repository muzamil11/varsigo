import { ImageResponse } from 'next/og';

import { fetchPaperById } from '@/features/papers/api';
import { PAPER_KIND_LABELS } from '@/features/papers/data';

export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';
export const alt = 'Paper on NEDHub';
export const revalidate = 3600;

/** The card WhatsApp and other apps show with a paper's link. */
export default async function PaperImage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const paper = await fetchPaperById(id).catch(() => null);
  const title = paper?.title ?? 'Past papers and notes';
  const detail = paper
    ? [PAPER_KIND_LABELS[paper.kind], paper.year, paper.subject].filter(Boolean).join('  ·  ')
    : 'NED University';

  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          padding: 72,
          background: '#13233F',
          color: '#FAFAFA',
        }}
      >
        <div style={{ display: 'flex', fontSize: 34, color: '#C3CCE0' }}>{detail.slice(0, 90)}</div>
        <div
          style={{
            display: 'flex',
            fontSize: title.length > 45 ? 64 : 84,
            fontWeight: 700,
            lineHeight: 1.15,
            letterSpacing: -1,
          }}
        >
          {title.length > 110 ? `${title.slice(0, 109)}…` : title}
        </div>
        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 34 }}>
          <span style={{ fontWeight: 700 }}>NEDHub</span>
          <span style={{ color: '#C3CCE0' }}>View and download free</span>
        </div>
      </div>
    ),
    size,
  );
}
