'use client';

/**
 * 「AI 상상 놀이터」 허브 (/guide)
 *  · 흰 카드 + 밝은 회색 바깥 배경 + 보라 포인트 (참고 사이트 torrentmac.net/category/games/ 구성)
 *  · 위→아래: 브랜드 헤더 · 빵글 · 카테고리 소개(제목·통계·검색) · 베스트 게시물 ·
 *    붙박이 카테고리/정렬 바 · 전체 게시물 카드 그리드 · 더보기
 *  · 카드에는 좋아요·공유·클립보드 저장 '버튼'이 없습니다. 통계 수치만 표시하고,
 *    수치는 상세 페이지에서 실제로 누른 기록(localStorage)을 그대로 따라갑니다.
 */
import { Fragment, useEffect, useMemo, useRef, useState } from 'react';
import AdSlot from '@/components/guide/AdSlot';
import { AD_CONFIG, isSlotReady } from '@/data/ads';
import {
  ALL_CATEGORY,
  CATEGORIES,
  categoryOf,
  PLAYGROUND,
} from '@/data/playground';
import {
  matchesQuery,
  normalizeQuery,
  postPath,
  searchIndex,
  type CardPost,
} from '@/data/posts';
import {
  copiesOf,
  EMPTY_REACTION,
  likesOf,
  sharesOf,
  type ReactionMap,
} from '@/lib/reactions';
import {
  BEST_TOP_PREVIEW,
  formatKstDateTime,
  type BestBoard,
} from '@/lib/best-ranking';
import Card from './Card';
import {
  CategoryGlyph,
  ChevronDownIcon,
  CloseIcon,
  FlameIcon,
  PlaygroundMark,
  SearchIcon,
} from './icons';

import s from './playground.module.css';
import { useReactionMap } from './useReactions';

type SortKey = 'latest' | 'likes' | 'shares' | 'copies';
const SORTS: { value: SortKey; label: string }[] = [
  { value: 'latest', label: '최신순' },
  { value: 'likes', label: '좋아요순' },
  { value: 'shares', label: '공유순' },
  { value: 'copies', label: '클립보드 저장순' },
];
const PAGE_SIZE = 12;

function score(post: CardPost, kind: Exclude<SortKey, 'latest'>, map: ReactionMap): number {
  // 서버 집계(최근 7일)가 있으면 그 수치로 정렬하고, 없을 때만 이 브라우저의 기록으로 정렬
  if (post.stats) {
    if (kind === 'likes') return post.stats.likes;
    if (kind === 'shares') return post.stats.shares;
    return post.stats.copies;
  }
  const r = map[post.slug] ?? EMPTY_REACTION;
  if (kind === 'likes') return likesOf(r);
  if (kind === 'shares') return sharesOf(r);
  return copiesOf(r);
}

function reactionTotal(map: ReactionMap): number {
  return Object.values(map).reduce((n, r) => n + likesOf(r) + sharesOf(r) + copiesOf(r), 0);
}

function formatDay(d?: string): string {
  return d ? d.replace(/-/g, '.') : '—';
}

export default function Hub({
  posts,
  total,
  counts,
  lastUpdated,
  bestBoard,
}: {
  posts: CardPost[];
  total: number;
  counts: { id: string; label: string; count: number; all?: boolean }[];
  lastUpdated?: string;
  /** 최근 7일 주간 베스트 보드 (서버 계산 · 매시간 갱신) */
  bestBoard: BestBoard;
}) {
  const [q, setQ] = useState('');
  const [cat, setCat] = useState('');
  const [sort, setSort] = useState<SortKey>('latest');
  const [pages, setPages] = useState(1);
  const reactions = useReactionMap();
  const heroInputRef = useRef<HTMLInputElement | null>(null);

  const indexes = useMemo(() => new Map(posts.map((p) => [p.slug, searchIndex(p)])), [posts]);

  // 주소(?q= · ?category= · ?sort=) 와 상태 동기화 (뒤로가기·공유 호환)
  useEffect(() => {
    const load = () => {
      const u = new URLSearchParams(window.location.search);
      setQ(u.get('q') ?? '');
      const c = u.get('category') ?? '';
      setCat(CATEGORIES.some((x) => x.id === c) ? c : '');
      const sParam = u.get('sort') ?? 'latest';
      setSort(SORTS.some((x) => x.value === sParam) ? (sParam as SortKey) : 'latest');
    };
    load();
    window.addEventListener('popstate', load);
    return () => window.removeEventListener('popstate', load);
  }, []);

  // "/" 키로 검색창으로 바로 이동 (입력 중일 때는 제외)
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== '/' || e.metaKey || e.ctrlKey || e.altKey) return;
      const t = e.target as HTMLElement | null;
      if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.tagName === 'SELECT' || t.isContentEditable)) {
        return;
      }
      e.preventDefault();
      heroInputRef.current?.focus();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const syncUrl = (next: { q?: string; cat?: string; sort?: SortKey }, push = false) => {
    if (typeof window === 'undefined') return;
    const u = new URL(window.location.href);
    if (next.q !== undefined) {
      if (next.q) u.searchParams.set('q', next.q);
      else u.searchParams.delete('q');
    }
    if (next.cat !== undefined) {
      if (next.cat) u.searchParams.set('category', next.cat);
      else u.searchParams.delete('category');
    }
    if (next.sort !== undefined) {
      if (next.sort && next.sort !== 'latest') u.searchParams.set('sort', next.sort);
      else u.searchParams.delete('sort');
    }
    window.history[push ? 'pushState' : 'replaceState'](null, '', u);
  };

  const changeQ = (v: string) => {
    setQ(v);
    setPages(1);
    syncUrl({ q: v });
  };

  const pick = (id: string, push = true) => {
    setCat(id);
    setPages(1);
    syncUrl({ cat: id }, push);
  };

  const changeSort = (v: SortKey) => {
    setSort(v);
    syncUrl({ sort: v });
  };

  const reset = () => {
    setQ('');
    setCat('');
    setSort('latest');
    setPages(1);
    if (typeof window !== 'undefined') window.history.pushState(null, '', window.location.pathname);
  };

  const norm = normalizeQuery(q);
  const hasStats = posts.some(
    (p) => Boolean(p.stats && p.stats.likes + p.stats.shares + p.stats.copies > 0),
  );
  const hasReactions = reactionTotal(reactions) > 0 || hasStats;
  const effectiveSort: SortKey = sort !== 'latest' && !hasReactions ? 'latest' : sort;

  const list = useMemo(() => {
    const filtered = posts.filter(
      (p) => (!cat || p.category === cat) && matchesQuery(p, q, indexes.get(p.slug)),
    );
    const latest = (a: CardPost, b: CardPost) =>
      (b.publishedAt ?? '').localeCompare(a.publishedAt ?? '');
    return [...filtered].sort((a, b) => {
      if (effectiveSort === 'latest') return latest(a, b);
      return score(b, effectiveSort, reactions) - score(a, effectiveSort, reactions) || latest(a, b);
    });
  }, [posts, cat, q, indexes, effectiveSort, reactions]);

  const postBySlug = useMemo(() => new Map(posts.map((p) => [p.slug, p])), [posts]);
  // 주간 베스트 TOP 5 — 실제 발행 게시물만(가짜 글·가짜 순위 없음). 검색 중에는 숨김.
  const best = useMemo(
    () =>
      bestBoard.items
        .map((it) => postBySlug.get(it.slug))
        .filter((p): p is CardPost => Boolean(p))
        .filter((p) => !cat || p.category === cat),
    [bestBoard, postBySlug, cat],
  );
  const bestTop = best.slice(0, BEST_TOP_PREVIEW);
  const showBest = bestTop.length > 0 && !norm;

  const heroPost = bestTop[0] ?? posts[0];
  const visible = list.slice(0, pages * PAGE_SIZE);
  const remaining = list.length - visible.length;
  const activeCat = cat ? categoryOf(cat) : ALL_CATEGORY;
  const tabs = [{ id: '', label: '전체' }, ...CATEGORIES];

  return (
    <>
      {/* ── 브랜드 헤더 ─────────────────────────────── */}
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
            {tabs.map((t) => (
              <a
                key={t.id || 'all'}
                href={t.id ? `/guide?category=${t.id}` : '/guide'}
                className={`${s.navLink} ${cat === t.id ? s.navOn : ''}`}
                aria-current={cat === t.id ? 'true' : undefined}
                onClick={(e) => {
                  if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
                  e.preventDefault();
                  pick(t.id);
                }}
              >
                <span
                  className={s.navIcon}
                  style={{ background: `linear-gradient(135deg, ${t.id ? categoryOf(t.id).g1 : ALL_CATEGORY.g1}, ${t.id ? categoryOf(t.id).g2 : ALL_CATEGORY.g2})` }}
                  aria-hidden="true"
                >
                  <CategoryGlyph name={t.id ? categoryOf(t.id).icon : 'all'} size={12} />
                </span>
                {t.label}
              </a>
            ))}
          </nav>
          <span className={s.navTag}>{PLAYGROUND.tagline}</span>
        </div>
      </header>

      {/* ── 빵글 ─────────────────────────────────────── */}
      <nav className={s.crumbs} aria-label="현재 위치">
        <a href="/">메종디아트</a>
        <span className={s.crumbSep} aria-hidden="true">
          ›
        </span>
        <span aria-current="page">AI 상상 놀이터</span>
      </nav>

      <main className={s.main}>
        {/* ── 카테고리 소개 (제목 · 실제 통계 · 검색) ── */}
        <section className={s.hero} aria-labelledby="playground-title">
          <div className={s.heroIn}>
            <div className={s.heroMain}>
              <p className={s.heroKicker}>MAISON D&apos;ART · AI PLAYGROUND</p>
              <h1 id="playground-title" className={s.heroTitle}>
                {PLAYGROUND.brandKicker} <span className={s.heroAccent}>{PLAYGROUND.shortName}</span>
              </h1>
              <p className={s.heroIntro}>{PLAYGROUND.description}</p>

              <ul className={s.heroStats} aria-label="사이트 현황">
                <li>
                  <b>{total}</b>
                  <span>게시물</span>
                </li>
                <li>
                  <b>{counts.length - 1}</b>
                  <span>카테고리</span>
                </li>
                <li>
                  <b className={s.heroStatDate}>{formatDay(lastUpdated)}</b>
                  <span>최근 업데이트</span>
                </li>
              </ul>

              <form className={s.heroSearch} role="search" onSubmit={(e) => e.preventDefault()}>
                <SearchIcon size={18} className={s.heroSearchIcon} />
                <input
                  ref={heroInputRef}
                  type="search"
                  className={s.heroSearchInput}
                  placeholder="게시물 검색: 어썸피클, 프롬프트, 자동 DM…"
                  aria-label="게시물 검색"
                  value={q}
                  onChange={(e) => changeQ(e.target.value)}
                  autoComplete="off"
                />
                {q ? (
                  <button
                    type="button"
                    className={s.heroSearchClear}
                    aria-label="검색어 지우기"
                    onClick={() => changeQ('')}
                  >
                    <CloseIcon size={15} />
                  </button>
                ) : (
                  <kbd className={s.heroKbd} aria-hidden="true">
                    /
                  </kbd>
                )}
              </form>
            </div>

            {heroPost?.cover && (
              <div className={s.heroShots}>
                <a
                  className={s.heroShot}
                  href={postPath(heroPost)}
                  aria-label={`${heroPost.title} 게시물 보기`}
                >
                  <img
                    src={heroPost.cover.src}
                    alt={heroPost.cover.alt}
                    width={heroPost.cover.width}
                    height={heroPost.cover.height}
                    className={s.heroShotImg}
                    loading="eager"
                    decoding="async"
                  />
                  <span className={s.heroShotCap}>
                    <span className={s.heroShotCat}>{categoryOf(heroPost.category).label}</span>
                    <span className={s.heroShotTitle}>{heroPost.title}</span>
                  </span>
                </a>
              </div>
            )}
          </div>
        </section>

        <AdSlot slot="top" />

        {/* ── 주간 베스트 TOP 5 (최근 7일 · 매시간 갱신) ─── */}
        {showBest && (
          <section className={s.section} aria-labelledby="best-title" data-best-section>
            <div className={`${s.secHead} ${s.bestHead}`}>
              <h2 id="best-title" className={s.secTitle}>
                <span className={s.secIcon} aria-hidden="true">
                  <FlameIcon size={19} />
                </span>
                주간 베스트
              </h2>
              <p className={s.secSub}>최근 7일 기준 · 매시간 갱신</p>
              <span className={s.bestStamp} data-best-updated={bestBoard.updatedAt}>
                마지막 갱신 {formatKstDateTime(bestBoard.updatedAt)} (KST)
              </span>
              <a className={s.bestMore} href="/guide/best" data-best-more>
                더보기 <span aria-hidden="true">→</span>
                <span className={s.srOnly}> 주간 베스트 TOP 50 전체 보기</span>
              </a>
            </div>
            {bestBoard.source === 'fallback' && (
              <p className={s.bestNote} role="status">
                자동 집계 연결 전이에요 — 지금은 실제 발행 게시물을 점수 0 기준 최신순으로 보여드려요.
              </p>
            )}
            <div className={s.grid}>
              {bestTop.map((p) => (
                <Card key={p.slug} post={p} />
              ))}
            </div>
          </section>
        )}

        <AdSlot slot="bestBottom" />

        {/* ── 전체 게시물 ───────────────────────────── */}
        <section className={s.section} aria-labelledby="all-title">
          <div className={s.bar}>
            <div className={s.barScroll}>
              <div className={s.pills} role="group" aria-label="카테고리 필터">
                {counts.map((c) => {
                  const meta = c.id ? categoryOf(c.id) : ALL_CATEGORY;
                  const on = cat === c.id;
                  return (
                    <button
                      key={c.id || 'all'}
                      type="button"
                      className={`${s.pill} ${on ? s.pillOn : ''}`}
                      aria-pressed={on}
                      onClick={() => pick(c.id)}
                    >
                      <span
                        className={s.pillIcon}
                        style={{ background: `linear-gradient(135deg, ${meta.g1}, ${meta.g2})` }}
                        aria-hidden="true"
                      >
                        <CategoryGlyph name={meta.icon} size={13} />
                      </span>
                      <span className={s.pillLabel}>{c.label}</span>
                      <small className={s.pillCount}>{c.count}</small>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className={s.barRow}>
              <div className={s.barHead}>
                <h2 id="all-title" className={s.allTitle}>
                  전체 게시물
                </h2>
                <span className={s.resultCount} aria-live="polite">
                  총 {list.length}개
                </span>
                {norm && (
                  <button type="button" className={s.resetBtn} onClick={reset}>
                    전체 보기
                  </button>
                )}
              </div>
              <div className={s.barTools}>
                <label className={s.sortWrap}>
                  <span className="sr-only">정렬</span>
                  <select
                    className={s.sortSelect}
                    value={sort}
                    onChange={(e) => changeSort(e.target.value as SortKey)}
                    aria-label="정렬"
                  >
                    {SORTS.map((o) => (
                      <option key={o.value} value={o.value}>
                        {o.label}
                      </option>
                    ))}
                  </select>
                  <ChevronDownIcon size={14} className={s.sortChev} />
                </label>
                <div className={s.findWrap}>
                  <SearchIcon size={14} className={s.findIcon} />
                  <input
                    type="search"
                    className={s.findInput}
                    placeholder="이름으로 찾기…"
                    aria-label="게시물 이름으로 찾기"
                    value={q}
                    onChange={(e) => changeQ(e.target.value)}
                    autoComplete="off"
                  />
                </div>
              </div>
            </div>
          </div>

          {sort !== 'latest' && !hasReactions && (
            <p className={s.sortNote} role="status">
              아직 집계된 반응이 없어 최신순으로 보여드려요. 게시물 상세에서 좋아요·공유·클립보드 저장을 누르면
              최근 7일 집계에 반영돼요.
            </p>
          )}
          {q && (
            <p className={s.searchNote}>
              ‘{q}’ 검색 결과 · {activeCat.id ? activeCat.label : '전체 카테고리'}에서 {list.length}개
            </p>
          )}

          {list.length > 0 ? (
            <div className={s.grid}>
              {visible.map((p, i) => (
                <Fragment key={p.slug}>
                  <Card post={p} />
                  {isSlotReady('inFeed') && (i + 1) % AD_CONFIG.everyNCards === 0 && <AdSlot slot="inFeed" />}
                </Fragment>
              ))}
            </div>
          ) : (
            <div className={s.empty}>
              <p className={s.emptyTitle}>조건에 맞는 게시물이 없습니다.</p>
              <p className={s.emptyDesc}>검색어를 짧게 바꾸거나 다른 카테고리를 골라 보세요.</p>
              <button type="button" className={s.emptyBtn} onClick={reset}>
                전체 게시물 보기
              </button>
            </div>
          )}

          {remaining > 0 && (
            <div className={s.moreWrap}>
              <button type="button" className={s.moreBtn} onClick={() => setPages(pages + 1)}>
                게시물 {Math.min(remaining, PAGE_SIZE)}개 더 보기
              </button>
            </div>
          )}
        </section>

        {/* ── 사이트 안내 ───────────────────────────── */}
        <section className={s.about} aria-labelledby="about-title">
          <h2 id="about-title" className={s.aboutTitle}>
            AI 상상 놀이터에 대하여
          </h2>
          <p>
            「AI 상상 놀이터」는 AI 도구와 스킬, 콘텐츠 제작, 부업과 업무 자동화에 관한 정보를 1인 사업자와
            크리에이터가 바로 따라 할 수 있게 정리하는 메종디아트의 정보 미디어입니다. 모든 게시물은 실제로
            써 보고 확인한 내용을 기준으로 쓰며, 화면에 보이는 조회·좋아요·공유·클립보드 저장 수치는 방문자의
            반응을 익명으로 집계한 실제 값입니다.
          </p>
          <p>
            조회·좋아요·공유·클립보드 저장은 최근 7일 기준으로 집계되어 <b>주간 베스트</b>(공유×5 · 복사×3 ·
            좋아요×2 · 조회×0.2) 순위에 반영됩니다. 같은 방문자의 조회는 하루 1회, 좋아요는 토글, 공유·
            클립보드 저장은 최초 1회만 집계하며, IP·이메일 같은 개인정보는 저장하지 않습니다. 아직 반응이
            없는 게시물은 0으로 표시됩니다.
          </p>
        </section>
      </main>
    </>
  );
}
