import type { Metadata } from 'next';
import AdminClient from '@/components/AdminClient';

export const metadata: Metadata = {
  title: '관리자 · 메뉴 관리',
  description: '메종디아트카페 홈페이지 메뉴와 사이트 정보를 관리하는 사장님 전용 화면입니다.',
  robots: { index: false, follow: false },
};

export default function AdminPage() {
  return <AdminClient />;
}
