import type { Metadata } from 'next';
import AwesomePickleGuide from '@/components/guide/AwesomePickleGuide';

const PAGE_URL = 'https://maisondeartcafe.kr/guide/awesome-pickle';
const PAGE_TITLE = '어썸피클 한국어 가이드 · 피클이 혼자 일하게 하는 무료 레시피 16종';
const PAGE_DESCRIPTION =
  'GitHub에 공개된 awesome-pickle 레시피 16종을 한국어로 정리한 무료 가이드. 그대로 붙여넣는 한 줄과 안전 5줄을 복사 버튼 한 번으로 바로 세팅하세요. 비공식 커뮤니티 자료(문서 CC BY 4.0 · 코드 MIT).';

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
    type: 'article',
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

export default function AwesomePickleGuidePage() {
  return <AwesomePickleGuide />;
}
