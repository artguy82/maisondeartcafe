import type { Metadata } from 'next';
import { Footer, JsonLd, SiteHeader } from '@/components/playground/parts';
import s from '@/components/playground/playground.module.css';
import { categoryOf, PLAYGROUND, SITE } from '@/data/playground';
import { getPublishedPosts, postPath } from '@/data/posts';
import { getBestBoard } from '@/lib/best-board';
import {
  BEST_FORMULA_LABEL,
  BEST_LIMIT,
  BEST_WINDOW_DAYS,
  formatKstDateTime,
} from '@/lib/best-ranking';

/** 주간 베스트 순위 — 최근 7일 집계 · 매시간 갱신 */
export const revalidate = 3600;

const PAGE_URL = `${SITE}/guide/best`;
const PAGE_TITLE = `주간 베스트 TOP 50 — ${PLAYGROUND.name}`;
const PAGE_DESCRIPTION =
  '최근 7일 반응(공유×5 · 복사×3 · 좋아요×2 · 조회×0.2)으로 매시간 자동 갱신되는 「AI 상상 놀이터」 주간 베스트 TOP 50 순위입니다.';

export const metadata: Metadata = {
  metadataBase: new URL(SITE),
  title: { absolute: PAGE_TITLE },
  description: PAGE_DESCRIPTION,
  keywords: ['주간 베스트', 'AI 상상 놀이터', '메종디아트', 'TOP 50', '인기 글'],
  alternates: { canonical: PAGE_URL },
  openGraph: {
    title: PAGE_TITLE,
    description: PAGE_DESCRIPTION,
    url: PAGE_URL,
    type: 'website',
    locale: 'ko_KR',
    siteName: PLAYGROUND.name,
    images: [{ url: '/images/playground/awesome-pickle-og.jpg', width: 1200, height: 675, alt: PAGE_TITLE }],
  },
  twitter: {
    card: 'summary_large_image',
    title: PAGE_TITLE,
    description: PAGE_DESCRIPTION,
    images: ['/images/playground/awesome-pickle-og.jpg'],
  },
  robots: { index: true, follow: true },
};

function formatDate(d?: string): string {
  return d ? d.replace(/-/g, '.') : '';
}

export default async function GuideBestPage() {
  const published = getPublishedPosts();
  const board = await getBestBoard(published);
  const bySlug = new Map(published.map((p) => [p.slug, p]));
  const ranked = board.items.flatMap((it) => {
    const p = bySlug.get(it.slug);
    return p ? [{ ...it, post: p }] : [];
  });

  const jsonLd = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'ItemList',
        name: '주간 베스트 TOP 50',
        description: PAGE_DESCRIPTION,
        url: PAGE_URL,
        inLanguage: 'ko-KR',
        numberOfItems: ranked.length,
        itemListElement: ranked.map((r) => ({
          '@type': 'ListItem',
          position: r.rank,
          name: r.post.title,
          url: SITE + postPath(r.post),
        })),
      },
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: '메종디아트', item: SITE },
          { '@type': 'ListItem', position: 2, name: PLAYGROUND.shortName, item: PLAYGROUND.url },
          { '@type': 'ListItem', position: 3, name: '주간 베스트 TOP 50', item: PAGE_URL },
        ],
      },
    ],
  };

  return (
    <div className={s.page}>
      <JsonLd data={jsonLd} />
      <div className={s.sheet}>
        <SiteHeader activeCategory="" />
        <nav className={s.crumbs} aria-label="현재 위치">
          <a href="/">메종디아트</a>
          <span className={s.crumbSep} aria-hidden="true">
            ›
          </span>
          <a href="/guide">AI 상상 놀이터</a>
          <span className={s.crumbSep} aria-hidden="true">
            ›
          </span>
          <span aria-current="page">주간 베스트 TOP 50</span>
        </nav>

        <main className={s.main}>
          <header className={s.bestHero}>
            <p className={s.bestKicker}>WEEKLY BEST · 최근 {BEST_WINDOW_DAYS}일</p>
            <h1 className={s.bestTitle}>주간 베스트 TOP 50</h1>
            <p className={s.bestSub}>
              최근 {BEST_WINDOW_DAYS}일 · {BEST_FORMULA_LABEL} · 매시간 갱신
            </p>
            <p className={s.bestStamp} data-best-updated={board.updatedAt}>
              마지막 갱신 <b>{formatKstDateTime(board.updatedAt)} (KST)</b> · 발행 게시물 {published.length}개 중 상위{' '}
              {ranked.length}개 (최대 {BEST_LIMIT}위)
            </p>
            {board.source === 'fallback' && (
              <p className={s.bestNote} role="status">
                지금은 자동 집계 저장소에 연결되지 않아 실제 발행 게시물을 점수 0 기준 최신순으로 보여드려요.
              </p>
            )}
            <p className={s.bestBackTop}>
              <a className={s.backLink} href="/guide">
                ← AI 상상 놀이터로 돌아가기
              </a>
            </p>
          </header>

          {ranked.length > 0 ? (
            <ol className={s.bestList} aria-label="주간 베스트 순위">
              {ranked.map((it) => {
                const cat = categoryOf(it.post.category);
                const href = postPath(it.post);
                return (
                  <li key={it.slug} className={s.bestItem} data-slug={it.slug} data-rank={it.rank}>
                    <span className={`${s.bestRank} ${it.rank <= 3 ? s.bestRankTop : ''}`} aria-label={`${it.rank}위`}>
                      {it.rank}
                    </span>
                    <a className={s.bestThumb} href={href} tabIndex={-1} aria-hidden="true">
                      {it.post.cover ? (
                        <img
                          src={it.post.cover.src}
                          alt=""
                          width={it.post.cover.width}
                          height={it.post.cover.height}
                          className={s.bestThumbImg}
                          loading={it.rank <= 5 ? 'eager' : 'lazy'}
                          decoding="async"
                        />
                      ) : (
                        <span
                          className={s.bestThumbFallback}
                          style={{ background: `linear-gradient(135deg, ${cat.g1}, ${cat.g2})` }}
                        >
                          {cat.label}
                        </span>
                      )}
                    </a>
                    <div className={s.bestBody}>
                      <p className={s.bestMetaTop}>
                        <span className={s.bestCat} style={{ color: cat.text }}>
                          {cat.label}
                        </span>
                        {it.post.publishedAt && (
                          <time className={s.bestDate} dateTime={it.post.publishedAt}>
                            {formatDate(it.post.publishedAt)}
                          </time>
                        )}
                        {it.post.readMinutes ? (
                          <span className={s.bestDate}>읽는 시간 {it.post.readMinutes}분</span>
                        ) : null}
                      </p>
                      <h2 className={s.bestItemTitle}>
                        <a href={href}>{it.post.title}</a>
                      </h2>
                      <p className={s.bestExcerpt}>{it.post.excerpt}</p>
                      <dl className={s.bestCounts} aria-label="최근 7일 반응 수치">
                        <div className={s.bestCount} data-kind="view">
                          <dt>조회</dt>
                          <dd data-count="view">{it.counts.views}</dd>
                        </div>
                        <div className={s.bestCount} data-kind="like">
                          <dt>좋아요</dt>
                          <dd data-count="like">{it.counts.likes}</dd>
                        </div>
                        <div className={s.bestCount} data-kind="share">
                          <dt>공유</dt>
                          <dd data-count="share">{it.counts.shares}</dd>
                        </div>
                        <div className={s.bestCount} data-kind="copy">
                          <dt>복사</dt>
                          <dd data-count="copy">{it.counts.copies}</dd>
                        </div>
                      </dl>
                    </div>
                    <div className={s.bestScore} aria-label={`종합 점수 ${it.score.toFixed(1)}점`}>
                      <span className={s.bestScoreLabel}>종합 점수</span>
                      <b className={s.bestScoreNum} data-score={it.score.toFixed(1)}>
                        {it.score.toFixed(1)}
                      </b>
                      <span className={s.bestScoreUnit}>점</span>
                    </div>
                  </li>
                );
              })}
            </ol>
          ) : (
            <div className={s.empty}>
              <p className={s.emptyTitle}>아직 순위에 올릴 발행 게시물이 없습니다.</p>
              <p className={s.emptyDesc}>새 게시물이 공개되면 여기에 바로 반영됩니다.</p>
            </div>
          )}

          <div className={s.moreWrap}>
            <a className={s.moreBtn} href="/guide">
              ← AI 상상 놀이터로 돌아가기
            </a>
          </div>

          <section className={s.bestAbout} aria-labelledby="best-about-title">
            <h2 id="best-about-title" className={s.aboutTitle}>
              주간 베스트는 이렇게 계산합니다
            </h2>
            <p>
              최근 {BEST_WINDOW_DAYS}일 동안의 반응을 <b>{BEST_FORMULA_LABEL}</b> 가중치로 합산한 종합 점수 순입니다. 동점이면
              공유 → 복사 → 좋아요 → 조회 순으로, 그래도 같으면 최신 게시물이 위에 옵니다.
            </p>
            <p>
              좋아요·공유·복사·조회는 익명 방문자 기준으로 중복 없이 집계합니다. 같은 방문자의 조회는 하루 1회,
              좋아요는 토글, 공유·복사는 최초 1회만 집계하며, IP·이메일 같은 개인정보는 저장하지 않습니다. 순위는 최대{' '}
              {BEST_LIMIT}위까지 매시간 갱신됩니다.
            </p>
          </section>
        </main>
        <Footer />
      </div>
    </div>
  );
}
