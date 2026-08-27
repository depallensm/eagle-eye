import { ImageResponse } from 'next/og';

export const alt = 'Eagle Eye — Open Source Global Intelligence Platform';
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';

export default function OpenGraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          position: 'relative',
          overflow: 'hidden',
          background: '#07090D',
          color: '#D4AF37',
          fontFamily: 'monospace',
        }}
      >
        <div style={{ position: 'absolute', inset: 0, opacity: 0.18, background: 'radial-gradient(circle at 50% 44%, #123E4A 0%, #07090D 58%)' }} />
        <div style={{ position: 'absolute', width: 820, height: 820, border: '2px solid rgba(212,175,55,.18)', borderRadius: '50%' }} />
        <div style={{ position: 'absolute', width: 620, height: 620, border: '2px solid rgba(0,229,255,.12)', borderRadius: '50%' }} />
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', width: 150, height: 150, borderRadius: '50%', border: '4px solid #D4AF37' }}>
            <div style={{ display: 'flex', width: 72, height: 72, borderRadius: '50%', border: '18px solid #00E5FF', background: '#111820' }} />
          </div>
          <div style={{ marginTop: 36, fontSize: 78, fontWeight: 700, letterSpacing: 24 }}>EAGLE EYE</div>
          <div style={{ marginTop: 22, color: '#00E5FF', fontSize: 24, letterSpacing: 9 }}>OPEN SOURCE GLOBAL INTELLIGENCE</div>
          <div style={{ marginTop: 30, color: '#8D929B', fontSize: 19, letterSpacing: 4 }}>REAL-TIME SITUATIONAL AWARENESS · EXTENSIBLE DATA LAYERS</div>
        </div>
      </div>
    ),
    size,
  );
}
