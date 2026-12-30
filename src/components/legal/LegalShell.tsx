import Link from 'next/link';
import type { ReactNode } from 'react';
import { BUSINESS } from './business';
import styles from './legal.module.css';

type LegalPage = 'privacy' | 'data-deletion';

export function LegalShell({ current, children }: { current: LegalPage; children: ReactNode }) {
  return (
    <div className={styles.page}>
      <a className={styles.skip} href="#doc">
        본문으로 바로가기
      </a>

      <header className={styles.header}>
        <div className={styles.headerIn}>
          <Link className={styles.brand} href="/" aria-label="메종디아트카페 홈페이지로 이동">
            <span className={styles.brandName}>MAISON D&apos;ART</span>
            <span className={styles.brandSub}>메종디아트카페 · 법적 고지</span>
          </Link>
          <nav className={styles.nav} aria-label="법적 고지 메뉴">
            <Link
              href="/privacy"
              className={`${styles.navLink} ${current === 'privacy' ? styles.navLinkOn : ''}`}
              aria-current={current === 'privacy' ? 'page' : undefined}
            >
              개인정보 처리방침
            </Link>
            <Link
              href="/data-deletion"
              className={`${styles.navLink} ${current === 'data-deletion' ? styles.navLinkOn : ''}`}
              aria-current={current === 'data-deletion' ? 'page' : undefined}
            >
              데이터 삭제
            </Link>
            <Link className={styles.navHome} href="/">
              홈페이지 ↗
            </Link>
          </nav>
        </div>
      </header>

      <main className={styles.main}>
        <article id="doc" className={styles.sheet}>
          {children}
        </article>

        <footer className={styles.footer}>
          <div className={styles.footerTop}>
            <div>
              <p className={styles.footerBrand}>{BUSINESS.brandEn}</p>
              <p className={styles.footerTag}>부산 기장 일광읍 · 브런치 &amp; 드로잉 카페</p>
            </div>
            <nav className={styles.footerLinks} aria-label="바로 가기">
              <Link className={styles.footerLink} href="/privacy">
                개인정보 처리방침
              </Link>
              <Link className={styles.footerLink} href="/data-deletion">
                데이터 삭제 안내
              </Link>
              <Link className={styles.footerLink} href="/">
                홈페이지
              </Link>
              <a
                className={styles.footerLink}
                href={BUSINESS.instagramUrl}
                target="_blank"
                rel="noreferrer"
              >
                Instagram {BUSINESS.instagramHandle}
              </a>
            </nav>
          </div>

          <div className={styles.footerGrid}>
            <div>
              <strong>상호</strong>
              {BUSINESS.nameKo} ({BUSINESS.brandKo})
            </div>
            <div>
              <strong>대표자</strong>
              {BUSINESS.representative}
            </div>
            <div>
              <strong>사업자등록번호</strong>
              {BUSINESS.registrationNumber}
            </div>
            <div>
              <strong>연락처</strong>
              {BUSINESS.phone}
            </div>
            <div>
              <strong>이메일</strong>
              {BUSINESS.email}
            </div>
            <div>
              <strong>주소</strong>
              {BUSINESS.address}
            </div>
          </div>

          <p className={styles.footerNote}>
            © 2026 MAISON D&apos;ART. All rights reserved. Instagram 및 Meta는 Meta Platforms, Inc.의
            상표입니다. 본 서비스는 Meta Platforms, Inc.와 제휴·후원 관계가 아닙니다.
          </p>
        </footer>
      </main>
    </div>
  );
}

/** 본문 섹션 — 왼쪽 번호 배지 + 제목 + 내용 */
export function Section({
  id,
  no,
  title,
  children,
}: {
  id?: string;
  no: string;
  title: string;
  children: ReactNode;
}) {
  return (
    <section id={id} className={styles.section}>
      <h2 className={styles.h2}>
        <span className={styles.secNo} aria-hidden="true">
          {no}
        </span>
        <span>{title}</span>
      </h2>
      {children}
    </section>
  );
}

/** 표 래퍼 — 좁은 화면에서 가로 스크롤 */
export function TableWrap({ children, compact }: { children: ReactNode; compact?: boolean }) {
  return (
    <div className={styles.tableWrap}>
      <table className={`${styles.table} ${compact ? styles.tableCompact : ''}`}>{children}</table>
    </div>
  );
}
