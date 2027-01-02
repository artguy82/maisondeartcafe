import { BUSINESS } from '@/components/legal/business';
import { ALL_CATEGORY, CATEGORIES, categoryOf, PLAYGROUND } from '@/data/playground';
import { CategoryGlyph, PlaygroundMark } from './icons';
import s from './playground.module.css';

/** 상세 페이지 등에서 쓰는 서버용 헤더 — 허브(Hub)의 헤더와 같은 모양 */
export function SiteHeader({ activeCategory }: { activeCategory?: string }) {
  const tabs = [{ id: '', label: '전체' }, ...CATEGORIES];
  return (
    <header className={s.siteHeader}>
      <div className={s.brandRow}>
        <a className={s.brand} href="/guide" aria-label={`${PLAYGROUND.name} 홈`}>
          <PlaygroundMark size={38} />
          <span className={s.brandText}>
            <span className={s.brandKicker}>{PLAYGROUND.brandKicker}</span>
            <span className={s.brandName}>{PLAYGROUND.shortName}</span>
          </span>
        </a>
        <a className={s.headerHome} href="/" aria-label="메종디아트카페 홈페이지">
          <span className={s.headerHomeLong}>메종디아트카페</span>
          <span aria-hidden="true">↗</span>
        </a>
      </div>
      <div className={s.navRow}>
        <nav className={s.nav} aria-label="카테고리 내비게이션">
          {tabs.map((t) => {
            const meta = t.id ? categoryOf(t.id) : ALL_CATEGORY;
            return (
              <a
                key={t.id || 'all'}
                href={t.id ? `/guide?category=${t.id}` : '/guide'}
                className={`${s.navLink} ${activeCategory === t.id ? s.navOn : ''}`}
              >
                <span
                  className={s.navIcon}
                  style={{ background: `linear-gradient(135deg, ${meta.g1}, ${meta.g2})` }}
                  aria-hidden="true"
                >
                  <CategoryGlyph name={meta.icon} size={12} />
                </span>
                {t.label}
              </a>
            );
          })}
        </nav>
        <span className={s.navTag}>{PLAYGROUND.tagline}</span>
      </div>
    </header>
  );
}

/** 구조화 데이터(JSON-LD) — 실측 없는 평점·반응 수치는 넣지 않습니다. */
export function JsonLd({ data }: { data: Record<string, unknown> }) {
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, '\\u003c') }}
    />
  );
}

/** 허용된 수익 상품(제휴·자체 상품) 자리 — 대표 확정 전에는 아무것도 그리지 않습니다. */
export type PromoItem = {
  id: string;
  placement: 'bestBottom' | 'articleMid' | 'articleBottom' | 'related';
  kind: 'affiliate' | 'own-service' | 'own-product' | 'tool';
  label: string;
  title: string;
  description: string;
  href: string;
  cta: string;
  disclosure?: string;
  active: boolean;
};

export const PROMOS: PromoItem[] = [];

export const AFFILIATE_NOTICE =
  '이 글에는 제휴 링크가 포함되어 있어 구매 시 일정 수수료를 받을 수 있습니다.';

export function Promo({ at }: { at: PromoItem['placement'] }) {
  const items = PROMOS.filter((p) => p.active && p.placement === at);
  if (!items.length) return null;
  return (
    <aside className={s.promoBox} aria-label="추천 안내">
      {items.map((p) => (
        <div key={p.id} className={s.promoItem}>
          <p className={s.promoLabel}>{p.label}</p>
          <h3 className={s.promoTitle}>{p.title}</h3>
          <p className={s.promoDesc}>{p.description}</p>
          <a
            className={s.promoBtn}
            href={p.href}
            {...(p.kind === 'affiliate'
              ? { rel: 'sponsored nofollow noopener noreferrer', target: '_blank' }
              : {})}
          >
            {p.cta}
          </a>
          {p.kind === 'affiliate' && (
            <p className={s.promoNotice}>{p.disclosure || AFFILIATE_NOTICE}</p>
          )}
        </div>
      ))}
    </aside>
  );
}

export function Footer() {
  return (
    <footer className={s.footer} aria-label="사이트 안내">
      <div className={s.footGrid}>
        <div className={s.footBrand}>
          <a className={s.footLogo} href="/guide">
            <PlaygroundMark size={32} />
            <span>
              메종디아트의 <b>AI 상상 놀이터</b>
            </span>
          </a>
          <p className={s.footDesc}>{PLAYGROUND.description}</p>
        </div>

        <nav className={s.footCol} aria-label="둘러보기">
          <p className={s.footH}>둘러보기</p>
          <a href="/">메종디아트카페 홈</a>
          <a href="/guide">전체 게시물</a>
          <a href="/guide/best">주간 베스트 TOP 50</a>
          <a href="/guide/awesome-pickle">어썸피클 한국어 가이드</a>
          <a href="/privacy">개인정보처리방침</a>
          <a href="/data-deletion">데이터 삭제 안내</a>
        </nav>

        <div className={s.footCol}>
          <p className={s.footH}>사업자 정보</p>
          <p>
            {BUSINESS.nameKo} · 대표 {BUSINESS.representative}
          </p>
          <p>사업자등록번호 {BUSINESS.registrationNumber}</p>
          <p>{BUSINESS.address}</p>
          <p>대표번호 {BUSINESS.phone}</p>
        </div>
      </div>

      <p className={s.footNotice}>
        광고·제휴 상품이 포함된 글은 본문에 그 사실을 밝힙니다. 조회·좋아요·공유·클립보드 저장 수치는 익명
        방문자 기준으로 중복 없이 집계된 실제 값이며(최근 7일 · 매시간 갱신 주간 베스트에 반영), IP·이메일
        같은 개인정보는 저장하지 않습니다.
      </p>
      <p className={s.footCopy}>© 2027 {BUSINESS.nameKo} · {BUSINESS.brandEn}. All rights reserved.</p>
    </footer>
  );
}
