import type { Metadata, Viewport } from 'next';
import type { ReactNode } from 'react';
import './globals.css';

export const metadata: Metadata = {
  title: {
    default: "메종디아트카페 · MAISON D'ART",
    template: "%s · 메종디아트카페",
  },
  description:
    '부산 기장 일광읍 메종디아트카페 — 통창 너머 초록 풍경과 함께하는 브런치, 드로잉 체험, 월별 무료전시와 단체 체험. 네이버 예약 · 0507-1381-5672',
  applicationName: "메종디아트카페 (MAISON D'ART)",
  keywords: [
    '메종디아트카페',
    "MAISON D'ART",
    '부산 기장 카페',
    '일광 브런치',
    '기장 드로잉 체험',
    '힐링아트',
    '원데이 클래스',
    '단체 체험',
  ],
  openGraph: {
    title: "메종디아트카페 (MAISON D'ART)",
    description: '통창 풍경과 함께 즐기는 브런치와 드로잉 — 부산광역시 기장군 일광읍',
    type: 'website',
    locale: 'ko_KR',
  },
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#F7F1E7' },
    { media: '(prefers-color-scheme: dark)', color: '#0E0E0F' },
  ],
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="ko">
      <head>
        <link rel="preconnect" href="https://cdn.jsdelivr.net" crossOrigin="anonymous" />
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          rel="stylesheet"
          href="https://cdn.jsdelivr.net/gh/orioncactus/pretendard@v1.3.9/dist/web/variable/pretendardvariable-dynamic-subset.min.css"
        />
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=Hahmlet:wght@500;600;700&display=swap"
        />
      </head>
      <body className="min-h-screen bg-canvas font-sans text-ink antialiased">{children}</body>
    </html>
  );
}
