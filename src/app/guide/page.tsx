import type { Metadata } from 'next';
import GuideHub from '@/components/guide/GuideHub';

const PAGE_URL = 'https://maisondeartcafe.kr/guide';
const PAGE_TITLE = 'DM 가이드 모음 · @maisondeart_ai';
const PAGE_DESCRIPTION =
  '인스타 댓글 키워드로 보내드리는 DM 가이드를 한곳에 모았습니다. 어썸피클 한국어 가이드(무료 레시피 16종)를 열고 별점·댓글·저장으로 나만의 목록을 만들어 보세요.';

export const metadata: Metadata = {
  title: PAGE_TITLE,
  description: PAGE_DESCRIPTION,
  alternates: {
    canonical: PAGE_URL,
  },
  openGraph: {
    title: PAGE_TITLE,
    description: PAGE_DESCRIPTION,
    url: PAGE_URL,
    type: 'website',
    locale: 'ko_KR',
    siteName: "메종디아트카페 · MAISON D'ART",
  },
  twitter: {
    card: 'summary',
    title: PAGE_TITLE,
    description: PAGE_DESCRIPTION,
  },
  robots: {
    index: true,
    follow: true,
  },
};

export default function GuideHubPage() {
  return <GuideHub />;
}
