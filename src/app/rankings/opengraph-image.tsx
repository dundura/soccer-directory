import { ImageResponse } from 'next/og';

export const alt = 'USA Youth Soccer National Rankings | Soccer Near Me';
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';

// Social preview image for /rankings and every page under it.
export default function Image() {
  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'center',
          padding: '80px',
          background: 'linear-gradient(135deg, #0B2545 0%, #1E3A5F 55%, #2563EB 100%)',
          color: 'white',
          fontFamily: 'sans-serif',
        }}
      >
        <div style={{ display: 'flex', fontSize: 30, fontWeight: 700, letterSpacing: 6, color: '#93C5FD' }}>
          SOCCER NEAR ME
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', marginTop: 28, fontSize: 92, fontWeight: 800, lineHeight: 1.05 }}>
          <span>USA Youth Soccer</span>
          <span>National Rankings</span>
        </div>
        <div style={{ display: 'flex', marginTop: 36, width: 160, height: 8, borderRadius: 4, background: '#FFD700' }} />
        <div style={{ display: 'flex', marginTop: 36, fontSize: 32, color: '#DBEAFE' }}>
          Boys &amp; Girls · U13–U19 · Updated weekly
        </div>
      </div>
    ),
    size,
  );
}
