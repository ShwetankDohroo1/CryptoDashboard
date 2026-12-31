import { ImageResponse } from 'next/og';
import { SITE_NAME } from '@/lib/site';

export const alt = `${SITE_NAME}: practise crypto trading against your own ghosts`;
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';

//social preview card, also used by pages that don't set their own
export default function OpengraphImage() {
    return new ImageResponse(
        (
            <div style={{ width: '100%', height: '100%', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', padding: 80, background: 'linear-gradient(to bottom, #1d1a2c, #09090c 80%)', color: '#f5f5f7', fontFamily: 'sans-serif' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 20 }}>
                    <svg width={72} height={72} viewBox="0 0 32 32">
                        <path d="M16 2.5C9.1 2.5 4.5 7.7 4.5 14.3v13.1c0 1.7 2 2.5 3.2 1.3l1.6-1.6c.7-.7 1.8-.7 2.5 0l2.9 2.9c.7.7 1.9.7 2.6 0l2.9-2.9c.7-.7 1.8-.7 2.5 0l1.6 1.6c1.2 1.2 3.2.4 3.2-1.3V14.3C27.5 7.7 22.9 2.5 16 2.5Z" fill="#aba4fb" />
                        <circle cx="12" cy="13.5" r="2.1" fill="#110d2c" />
                        <circle cx="20" cy="13.5" r="2.1" fill="#110d2c" />
                    </svg>
                    <div style={{ fontSize: 48, fontWeight: 700 }}>{SITE_NAME}</div>
                </div>
                <div style={{ fontSize: 92, fontWeight: 700, lineHeight: 1.05, letterSpacing: -4 }}>Practise crypto trading. Then face your ghosts.</div>
            </div>
        ),
        size,
    );
}
