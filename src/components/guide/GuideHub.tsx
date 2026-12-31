'use client';

import { Fragment, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { copyText } from '@/lib/clipboard';
import { AD_CONFIG, isFeedAdsReady } from '@/data/ads';
import {
  ACTIVITY_POPULAR_THRESHOLD,
  CATEGORY_BY_ID,
  GUIDE_CATEGORIES,
  GUIDES,
  NEW_WINDOW_DAYS,
  getGuideStats,
  type Guide,
  type GuideCategoryId,
} from '@/data/guides';
import AdSlot from './AdSlot';
import s from './hub.module.css';

const INSTAGRAM_URL = 'https://www.instagram.com/maisondeart_ai/';
const ORIGIN_URL = 'https://github.com/beamonic/awesome-pickle';

/** localStorage 키 — 별점·댓글·저장은 이 브라우저에만 저장한다(서버 전송 없음) */
const STORAGE_KEY = 'mda-dm-guide-hub-v1';
const MAX_COMMENT_LENGTH = 200;

type StoredComment = {
  id: string;
  text: string;
  createdAt: string;
};

type HubStore = {
  /** guide id → 내가 누른 별점 (1~5) */
  ratings: Record<string, number>;
  /** guide id → 저장(북마크) 여부 */
  bookmarks: Record<string, boolean>;
  /** guide id → 이 기기에 남긴 댓글 목록 */
  comments: Record<string, StoredComment[]>;
};

const EMPTY_STORE: HubStore = { ratings: {}, bookmarks: {}, comments: {} };

type SortKey = 'latest' | 'popular' | 'rating' | 'new';
type CategoryFilter = 'all' | GuideCategoryId;

const SORT_OPTIONS: { key: SortKey; label: string }[] = [
  { key: 'latest', label: '최신순' },
  { key: 'popular', label: '인기순' },
  { key: 'rating', label: '별점순' },
  { key: 'new', label: '신규' },
];

/* ── 아이콘 (모두 장식용 aria-hidden) ─────────────────────────────── */

function PickleMark() {
  return (
    <svg width="26" height="26" viewBox="0 0 32 32" aria-hidden="true" focusable="false">
      <path
        d="M16.2 8.6c-.3-2.6.7-4.6 3.1-5.9.5 2.4-.3 4.5-2.2 5.9"
        fill="#7bd06a"
        stroke="#1f7a3a"
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
      <rect x="5.4" y="8" width="21.2" height="20.4" rx="10.2" fill="#55b85b" stroke="#1f7a3a" strokeWidth="1.7" />
      <circle cx="12.3" cy="17" r="1.55" fill="#162219" />
      <circle cx="19.7" cy="17" r="1.55" fill="#162219" />
      <path d="M13 22.4c1.8 1.4 4.2 1.4 6 0" fill="none" stroke="#162219" strokeWidth="1.5" strokeLinecap="round" />
      <circle cx="9.9" cy="20.6" r="1.5" fill="#ffb3a7" opacity="0.85" />
      <circle cx="22.1" cy="20.6" r="1.5" fill="#ffb3a7" opacity="0.85" />
    </svg>
  );
}

function SearchIcon() {
  return (
    <svg width="17" height="17" viewBox="0 0 20 20" aria-hidden="true" focusable="false">
      <circle cx="8.6" cy="8.6" r="5.6" fill="none" stroke="currentColor" strokeWidth="1.9" />
      <path d="M13 13l4 4" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" />
    </svg>
  );
}

function StarIcon({ filled }: { filled: boolean }) {
  return (
    <svg width="19" height="19" viewBox="0 0 24 24" aria-hidden="true" focusable="false">
      <path
        d="M12 3.2l2.7 5.6 6.1.8-4.5 4.3 1.1 6.1L12 17.1 6.6 20l1.1-6.1L3.2 9.6l6.1-.8L12 3.2z"
        fill={filled ? '#B45309' : 'none'}
        stroke={filled ? '#B45309' : '#55605A'}
        strokeWidth="1.7"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function CommentIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 20 20" aria-hidden="true" focusable="false">
      <path
        d="M3.2 4.6A2.1 2.1 0 0 1 5.3 2.5h9.4a2.1 2.1 0 0 1 2.1 2.1v6.6a2.1 2.1 0 0 1-2.1 2.1H9l-3.6 3.1v-3.1h-.1a2.1 2.1 0 0 1-2.1-2.1V4.6z"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function BookmarkIcon({ filled }: { filled: boolean }) {
  return (
    <svg width="15" height="15" viewBox="0 0 20 20" aria-hidden="true" focusable="false">
      <path
        d="M5 3.4h10a1 1 0 0 1 1 1v12.4l-6-3.8-6 3.8V4.4a1 1 0 0 1 1-1z"
        fill={filled ? 'currentColor' : 'none'}
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function LinkIcon() {
  return (
    <svg width="15" height="15" viewBox="0 0 20 20" aria-hidden="true" focusable="false">
      <path
        d="M8.2 11.8a3.6 3.6 0 0 0 5.1 0l2.4-2.4a3.6 3.6 0 0 0-5.1-5.1l-1.1 1.1M11.8 8.2a3.6 3.6 0 0 0-5.1 0l-2.4 2.4a3.6 3.6 0 0 0 5.1 5.1l1.1-1.1"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinecap="round"
      />
    </svg>
  );
}

function ChevronIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 20 20" aria-hidden="true" focusable="false">
      <path d="M5 7.5l5 5 5-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function CloseIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 20 20" aria-hidden="true" focusable="false">
      <path d="M5 5l10 10M15 5L5 15" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}

function ClockIcon() {
  return (
    <svg width="13" height="13" viewBox="0 0 20 20" aria-hidden="true" focusable="false">
      <circle cx="10" cy="10" r="7.2" fill="none" stroke="currentColor" strokeWidth="1.8" />
      <path d="M10 5.8V10l2.8 1.8" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  );
}

/* ── 날짜·저장 도우미 ──────────────────────────────────────────────── */

/** 'YYYY-MM-DD' → 'YYYY.MM.DD' */
function formatDate(iso?: string): string {
  if (!iso) return '';
  return iso.replace(/-/g, '.');
}

/** 오늘(KST) 기준으로 며칠 지났는지 — 날짜가 없거나 미래면 null */
function daysSince(iso: string | undefined, nowMs: number): number | null {
  if (!iso) return null;
  const t = Date.parse(`${iso}T00:00:00+09:00`);
  if (Number.isNaN(t)) return null;
  const d = Math.floor((nowMs - t) / 86_400_000);
  return d < 0 ? null : d;
}

function loadStore(): HubStore {
  if (typeof window === 'undefined') return EMPTY_STORE;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return EMPTY_STORE;
    const parsed = JSON.parse(raw) as Partial<HubStore>;
    return {
      ratings: parsed.ratings && typeof parsed.ratings === 'object' ? parsed.ratings : {},
      bookmarks: parsed.bookmarks && typeof parsed.bookmarks === 'object' ? parsed.bookmarks : {},
      comments: parsed.comments && typeof parsed.comments === 'object' ? parsed.comments : {},
    };
  } catch {
    return EMPTY_STORE;
  }
}

function saveStore(store: HubStore) {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(store));
  } catch {
    /* 저장 공간이 막힌 브라우저(비공개 모드 등)에서는 이번 세션 동안만 유지 */
  }
}

const STATS = getGuideStats(GUIDES);
/** 광고가 켜진 상태(스위치 ON + ID 입력)일 때만 카드 사이에 인피드 슬롯을 끼운다 */
const FEED_ADS_ON = isFeedAdsReady();

export default function GuideHub() {
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<CategoryFilter>('all');
  const [sortBy, setSortBy] = useState<SortKey>('latest');
  const [store, setStore] = useState<HubStore>(EMPTY_STORE);
  const [nowMs, setNowMs] = useState<number | null>(null);
  const [openVersions, setOpenVersions] = useState<Record<string, boolean>>({});
  const [drawerId, setDrawerId] = useState<string | null>(null);
  const [commentDraft, setCommentDraft] = useState('');
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [toast, setToast] = useState('');

  const toastTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const copiedTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const drawerRef = useRef<HTMLElement | null>(null);
  const commentInputRef = useRef<HTMLTextAreaElement | null>(null);
  const lastFocusRef = useRef<HTMLElement | null>(null);

  /* 첫 마운트: 저장된 내 활동 불러오기 + 오늘 날짜(배지 계산용) */
  useEffect(() => {
    setStore(loadStore());
    setNowMs(Date.now());
    return () => {
      if (toastTimer.current) clearTimeout(toastTimer.current);
      if (copiedTimer.current) clearTimeout(copiedTimer.current);
    };
  }, []);

  const showToast = useCallback((message: string) => {
    setToast(message);
    if (toastTimer.current) clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(''), 2200);
  }, []);

  const updateStore = useCallback((fn: (prev: HubStore) => HubStore) => {
    setStore((prev) => {
      const next = fn(prev);
      saveStore(next);
      return next;
    });
  }, []);

  /* ── 내 활동: 별점 · 저장 · 댓글 ── */

  const rate = useCallback(
    (guideId: string, value: number) => {
      const prev = store.ratings[guideId];
      updateStore((st) => {
        const ratings = { ...st.ratings };
        if (prev === value) delete ratings[guideId];
        else ratings[guideId] = value;
        return { ...st, ratings };
      });
      showToast(prev === value ? '별점을 지웠어요' : `별점 ${value}점을 남겼어요 · 이 기기에만 저장돼요`);
    },
    [store.ratings, updateStore, showToast],
  );

  const toggleBookmark = useCallback(
    (guideId: string, title: string) => {
      const next = !store.bookmarks[guideId];
      updateStore((st) => {
        const bookmarks = { ...st.bookmarks };
        if (next) bookmarks[guideId] = true;
        else delete bookmarks[guideId];
        return { ...st, bookmarks };
      });
      showToast(next ? `「${title}」을(를) 저장했어요` : `「${title}」 저장을 풀었어요`);
    },
    [store.bookmarks, updateStore, showToast],
  );

  const shareGuide = useCallback(
    async (guide: Guide) => {
      if (!guide.href) return;
      const url = `${window.location.origin}${guide.href}`;
      const ok = await copyText(url);
      if (ok) {
        setCopiedId(guide.id);
        if (copiedTimer.current) clearTimeout(copiedTimer.current);
        copiedTimer.current = setTimeout(() => setCopiedId(null), 1800);
        showToast(`「${guide.title}」 링크를 복사했어요`);
        return;
      }
      showToast('복사가 안 됐어요. 주소창의 주소를 길게 눌러 복사해 주세요.');
    },
    [showToast],
  );

  const openComments = useCallback((guideId: string) => {
    lastFocusRef.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    setCommentDraft('');
    setDrawerId(guideId);
  }, []);

  const closeComments = useCallback(() => {
    setDrawerId(null);
    lastFocusRef.current?.focus?.();
    lastFocusRef.current = null;
  }, []);

  const addComment = useCallback(
    (guideId: string) => {
      const text = commentDraft.trim();
      if (!text) return;
      const entry: StoredComment = {
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        text: text.slice(0, MAX_COMMENT_LENGTH),
        createdAt: new Date().toISOString(),
      };
      updateStore((st) => ({
        ...st,
        comments: { ...st.comments, [guideId]: [...(st.comments[guideId] ?? []), entry] },
      }));
      setCommentDraft('');
      showToast('댓글을 남겼어요 · 이 기기에만 저장돼요');
      commentInputRef.current?.focus();
    },
    [commentDraft, updateStore, showToast],
  );

  const removeComment = useCallback(
    (guideId: string, commentId: string) => {
      updateStore((st) => ({
        ...st,
        comments: { ...st.comments, [guideId]: (st.comments[guideId] ?? []).filter((c) => c.id !== commentId) },
      }));
      showToast('댓글을 삭제했어요');
    },
    [updateStore, showToast],
  );

  /* 댓글 서랍: Esc 닫기 · 배경 스크롤 잠금 · 입력창 포커스 */
  useEffect(() => {
    if (!drawerId) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closeComments();
    };
    document.addEventListener('keydown', onKey);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const focusTimer = setTimeout(() => commentInputRef.current?.focus(), 60);
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = prevOverflow;
      clearTimeout(focusTimer);
    };
  }, [drawerId, closeComments]);

  /* ── 배지 계산 (실제 데이터·실제 날짜 기준) ── */

  const badgesFor = useCallback(
    (g: Guide, now: number | null) => {
      if (g.status === 'planned') return [{ key: 'planned', label: '준비 중', tone: 'planned' as const }];
      const out: { key: string; label: string; tone: 'new' | 'updated' | 'popular' | 'featured' | 'info' | 'planned' }[] = [];
      const publishedDays = now !== null ? daysSince(g.publishedAt, now) : null;
      const updatedDays = now !== null ? daysSince(g.updatedAt, now) : null;
      const isNew = publishedDays !== null && publishedDays >= 0 && publishedDays <= NEW_WINDOW_DAYS;
      const isUpdated =
        !isNew &&
        updatedDays !== null &&
        updatedDays >= 0 &&
        updatedDays <= NEW_WINDOW_DAYS &&
        g.publishedAt !== g.updatedAt;
      const comments = store.comments[g.id]?.length ?? 0;
      const hasRating = Boolean(store.ratings[g.id]);
      const hasBookmark = Boolean(store.bookmarks[g.id]);
      const engagement = (hasRating ? 1 : 0) + comments * 2 + (hasBookmark ? 1 : 0);

      if (isNew) out.push({ key: 'new', label: '신규', tone: 'new' });
      if (isUpdated) out.push({ key: 'updated', label: '업데이트', tone: 'updated' });
      if (engagement >= ACTIVITY_POPULAR_THRESHOLD) out.push({ key: 'popular', label: '인기', tone: 'popular' });
      if (g.featured) out.push({ key: 'featured', label: '추천', tone: 'featured' });
      if ((g.versions?.length ?? 0) >= 2) out.push({ key: 'versions', label: `버전 ${g.versions!.length}개`, tone: 'info' });
      if (g.readMinutes) out.push({ key: 'time', label: `읽는 시간 ${g.readMinutes}분`, tone: 'info' });
      return out;
    },
    [store.comments, store.ratings, store.bookmarks],
  );

  /* ── 검색 · 카테고리 · 정렬 ── */

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return GUIDES.filter((g) => {
      if (category !== 'all' && g.category !== category) return false;
      if (!q) return true;
      const hay = [
        g.title,
        g.summary,
        CATEGORY_BY_ID[g.category].label,
        ...g.searchKeywords,
        ...(g.triggerKeywords ?? []),
      ]
        .join(' ')
        .toLowerCase();
      return q.split(/\s+/).every((word) => hay.includes(word));
    });
  }, [query, category]);

  const sorted = useMemo(() => {
    const list = [...filtered];
    const latestTime = (g: Guide) => Date.parse(`${g.updatedAt ?? g.publishedAt ?? ''}T00:00:00+09:00`) || 0;
    const isPlanned = (g: Guide) => (g.status === 'planned' ? 1 : 0);
    const engagement = (g: Guide) =>
      (store.ratings[g.id] ? 1 : 0) + (store.comments[g.id]?.length ?? 0) * 2 + (store.bookmarks[g.id] ? 1 : 0);
    const isNew = (g: Guide) => {
      if (nowMs === null) return false;
      const d = daysSince(g.publishedAt, nowMs);
      return d !== null && d <= NEW_WINDOW_DAYS;
    };

    list.sort((a, b) => {
      // 예정(준비 중) 카드는 어떤 정렬에서도 공개 가이드 뒤에 둔다
      const p = isPlanned(a) - isPlanned(b);
      if (p !== 0) return p;
      if (sortBy === 'popular') {
        const e = engagement(b) - engagement(a);
        if (e !== 0) return e;
      } else if (sortBy === 'rating') {
        const r = (store.ratings[b.id] ?? -1) - (store.ratings[a.id] ?? -1);
        if (r !== 0) return r;
      } else if (sortBy === 'new') {
        const n = Number(isNew(b)) - Number(isNew(a));
        if (n !== 0) return n;
      }
      return latestTime(b) - latestTime(a);
    });
    return list;
  }, [filtered, sortBy, store.ratings, store.comments, store.bookmarks, nowMs]);

  const isFiltering = query.trim() !== '' || category !== 'all' || sortBy !== 'latest';

  const resetFilters = useCallback(() => {
    setQuery('');
    setCategory('all');
    setSortBy('latest');
  }, []);

  const drawerGuide = drawerId ? GUIDES.find((g) => g.id === drawerId) ?? null : null;
  const drawerComments = drawerId ? store.comments[drawerId] ?? [] : [];

  return (
    <div className={s.page} id="top">
      <a className={s.skip} href="#guides">
        가이드 목록으로 바로가기
      </a>

      {/* 상단 바 */}
      <header className={s.topbar}>
        <div className={s.topbarIn}>
          <a href="#top" className={s.brand} aria-label="DM 가이드 모음 맨 위로">
            <PickleMark />
            <span>
              DM 가이드 <span className={s.brandSub}>모음</span>
            </span>
          </a>
          <a className={s.topLink} href="/">
            메종디아트카페 ↗
          </a>
        </div>
      </header>

      <main className={s.main}>
        {/* 헤더 + 통계 요약 */}
        <section className={s.hero} aria-labelledby="hub-title">
          <div className={s.heroTop}>
            <div className={s.heroHead}>
              <p className={s.heroBadge}>
                <span className={s.heroBadgeDot} aria-hidden="true" />
                DM 가이드 허브 · @maisondeart_ai
              </p>
              <h1 id="hub-title" className={s.h1}>
                DM 가이드 <span className={s.h1Accent}>모음</span>
              </h1>
              <p className={s.sub}>
                인스타 댓글에 키워드를 남기면 보내드리는 DM 가이드를 한곳에 모았어요. 읽고 싶은 가이드를 골라
                열고, 별점·댓글·저장으로 나만의 목록을 만들어 보세요.
              </p>
            </div>
            <div className={s.heroLinks}>
              <a
                className={`${s.heroLink} ${s.heroLinkPrimary}`}
                href={INSTAGRAM_URL}
                target="_blank"
                rel="noopener noreferrer"
              >
                @maisondeart_ai ↗
              </a>
              <a className={s.heroLink} href={ORIGIN_URL} target="_blank" rel="noopener noreferrer">
                원문 링크 ↗
              </a>
            </div>
          </div>

          <ul className={s.stats} aria-label="가이드 현황">
            <li className={s.stat}>
              <span className={s.statLabel}>총 가이드</span>
              <b className={s.statValue}>{STATS.total}</b>
              <span className={s.statUnit}>개</span>
            </li>
            <li className={s.stat}>
              <span className={s.statLabel}>공개 중</span>
              <b className={s.statValue}>{STATS.published}</b>
              <span className={s.statUnit}>개</span>
            </li>
            <li className={s.stat}>
              <span className={s.statLabel}>준비 중</span>
              <b className={s.statValue}>{STATS.planned}</b>
              <span className={s.statUnit}>개</span>
            </li>
            <li className={s.stat}>
              <span className={s.statLabel}>버전 기록</span>
              <b className={s.statValue}>{STATS.versionCount}</b>
              <span className={s.statUnit}>건</span>
            </li>
          </ul>
        </section>

        {/* 필터 · 검색 · 정렬 */}
        <section className={s.controls} aria-label="가이드 찾기">
          <div className={s.searchRow}>
            <form className={s.searchForm} role="search" onSubmit={(e) => e.preventDefault()}>
              <label className={s.searchBox}>
                <span className={s.searchIcon} aria-hidden="true">
                  <SearchIcon />
                </span>
                <input
                  type="search"
                  className={s.searchInput}
                  placeholder="가이드 검색 — 제목·설명·키워드"
                  aria-label="가이드 검색"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  autoComplete="off"
                  enterKeyHint="search"
                />
                {query && (
                  <button
                    type="button"
                    className={s.clearBtn}
                    onClick={() => setQuery('')}
                    aria-label="검색어 지우기"
                  >
                    <CloseIcon />
                  </button>
                )}
              </label>
            </form>

            <label className={s.sortWrap}>
              <span className={s.sortLabel}>정렬</span>
              <select
                className={s.sortSelect}
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as SortKey)}
                aria-label="정렬 방식"
              >
                {SORT_OPTIONS.map((o) => (
                  <option key={o.key} value={o.key}>
                    {o.label}
                  </option>
                ))}
              </select>
              <span className={s.sortChevron} aria-hidden="true">
                <ChevronIcon />
              </span>
            </label>
          </div>

          <div className={s.chips} role="group" aria-label="카테고리 필터">
            <button
              type="button"
              className={`${s.chip} ${category === 'all' ? s.chipActive : ''}`}
              aria-pressed={category === 'all'}
              onClick={() => setCategory('all')}
            >
              전체
            </button>
            {GUIDE_CATEGORIES.map((c) => (
              <button
                key={c.id}
                type="button"
                className={`${s.chip} ${category === c.id ? s.chipActive : ''}`}
                aria-pressed={category === c.id}
                onClick={() => setCategory(c.id)}
              >
                <span aria-hidden="true">{c.emoji}</span> {c.label}
              </button>
            ))}
          </div>

          <div className={s.resultRow}>
            <p className={s.resultText} aria-live="polite">
              전체 <b>{GUIDES.length}</b>개 중 <b>{sorted.length}</b>개 보여요
            </p>
            {isFiltering && (
              <button type="button" className={s.resetBtn} onClick={resetFilters}>
                조건 초기화
              </button>
            )}
          </div>
        </section>

        {/* 카드 그리드 */}
        <section id="guides" aria-label="DM 가이드 목록" className={s.gridSection}>
          {sorted.length === 0 ? (
            <div className={s.empty}>
              <p className={s.emptyEmoji} aria-hidden="true">
                🥒
              </p>
              <p className={s.emptyTitle}>조건에 맞는 가이드가 없어요</p>
              <p className={s.emptyDesc}>검색어를 짧게 바꾸거나 다른 카테고리를 골라 보세요.</p>
              <button type="button" className={s.btnPrimary} onClick={resetFilters}>
                검색·필터 초기화
              </button>
            </div>
          ) : (
            <ul className={s.grid}>
              {sorted.map((g, idx) => {
                const cat = CATEGORY_BY_ID[g.category];
                const planned = g.status === 'planned';
                const badges = badgesFor(g, nowMs);
                const myRating = store.ratings[g.id] ?? 0;
                const commentCount = store.comments[g.id]?.length ?? 0;
                const bookmarked = Boolean(store.bookmarks[g.id]);
                const versions = g.versions ?? [];
                const versionsOpen = Boolean(openVersions[g.id]);
                const dateShown = g.updatedAt ?? g.publishedAt;

                const showAdAfter =
                  FEED_ADS_ON &&
                  AD_CONFIG.everyNCards > 0 &&
                  (idx + 1) % AD_CONFIG.everyNCards === 0 &&
                  idx + 1 < sorted.length;

                return (
                  <Fragment key={g.id}>
                  <li id={g.id} className={s.gridItem}>
                    <article
                      className={`${s.card} ${planned ? s.cardPlanned : ''}`}
                      aria-labelledby={`${g.id}-title`}
                    >
                      <div className={s.badgeRow}>
                        {badges.map((b) => (
                          <span key={b.key} className={`${s.badge} ${s[`tone_${b.tone}` as keyof typeof s] ?? ''}`}>
                            {b.key === 'time' && <ClockIcon />}
                            {b.label}
                          </span>
                        ))}
                      </div>

                      <h2 id={`${g.id}-title`} className={s.cardTitle}>
                        <span className={s.cardTitleText}>{g.title}</span>
                        {g.version && <span className={s.versionBadge}>{g.version}</span>}
                      </h2>

                      <p className={s.cardMeta}>
                        {planned ? (
                          <>
                            공개 예정 <span aria-hidden="true">·</span> {cat.label}
                          </>
                        ) : (
                          <>
                            <time dateTime={dateShown}>{formatDate(dateShown)}</time> <span aria-hidden="true">·</span>{' '}
                            {cat.label}
                          </>
                        )}
                      </p>

                      <p className={s.cardDesc}>{g.summary}</p>

                      {g.triggerKeywords && g.triggerKeywords.length > 0 && (
                        <div className={s.triggerRow}>
                          <span className={s.triggerLabel}>댓글 키워드</span>
                          {g.triggerKeywords.map((k) => (
                            <span key={k} className={s.triggerChip}>
                              <span className={s.triggerHash} aria-hidden="true">
                                #
                              </span>
                              {k}
                            </span>
                          ))}
                        </div>
                      )}

                      {!planned && (
                        <div className={s.metrics}>
                          <div className={s.ratingGroup} role="group" aria-label={`${g.title} 별점`}>
                            <div className={s.stars}>
                              {[1, 2, 3, 4, 5].map((n) => (
                                <button
                                  key={n}
                                  type="button"
                                  className={`${s.starBtn} ${n <= myRating ? s.starBtnOn : ''}`}
                                  aria-label={`별점 ${n}점${myRating === n ? ' (다시 누르면 지움)' : ''}`}
                                  aria-pressed={myRating === n}
                                  onClick={() => rate(g.id, n)}
                                >
                                  <StarIcon filled={n <= myRating} />
                                </button>
                              ))}
                            </div>
                            <span className={s.ratingText}>
                              {myRating ? `내 별점 ${myRating}점` : '별점 매기기'}
                            </span>
                          </div>

                          <div className={s.metricBtns}>
                            <button
                              type="button"
                              className={s.metricBtn}
                              onClick={() => openComments(g.id)}
                              aria-haspopup="dialog"
                              aria-label={`${g.title} 댓글 ${commentCount}개 — 댓글 서랍 열기`}
                            >
                              <CommentIcon />
                              <span>
                                댓글 <b className={s.metricNum}>{commentCount}</b>
                              </span>
                            </button>
                            <button
                              type="button"
                              className={`${s.metricBtn} ${bookmarked ? s.metricBtnOn : ''}`}
                              aria-pressed={bookmarked}
                              onClick={() => toggleBookmark(g.id, g.title)}
                            >
                              <BookmarkIcon filled={bookmarked} />
                              <span>{bookmarked ? '저장됨' : '저장'}</span>
                            </button>
                            <button type="button" className={s.metricBtn} onClick={() => shareGuide(g)}>
                              <LinkIcon />
                              <span>{copiedId === g.id ? '복사됨 ✓' : '퍼가기'}</span>
                            </button>
                          </div>
                        </div>
                      )}

                      {!planned && versions.length > 0 && (
                        <div className={s.accordion}>
                          <button
                            type="button"
                            className={s.accBtn}
                            aria-expanded={versionsOpen}
                            aria-controls={`${g.id}-versions`}
                            onClick={() =>
                              setOpenVersions((prev) => ({ ...prev, [g.id]: !prev[g.id] }))
                            }
                          >
                            <span>
                              버전 기록 <span className={s.accCount}>({versions.length})</span>
                            </span>
                            <span className={`${s.accChevron} ${versionsOpen ? s.accChevronOpen : ''}`} aria-hidden="true">
                              <ChevronIcon />
                            </span>
                          </button>
                          <div id={`${g.id}-versions`} className={s.accPanel} hidden={!versionsOpen}>
                            <ol className={s.verList}>
                              {versions.map((v, i) => (
                                <li key={`${v.version}-${v.date}`} className={s.verItem}>
                                  <div className={s.verHead}>
                                    <span className={s.verTag}>{v.version}</span>
                                    {i === 0 && <span className={s.verLatest}>최신</span>}
                                    <time className={s.verDate} dateTime={v.date}>
                                      {formatDate(v.date)}
                                    </time>
                                  </div>
                                  <p className={s.verNote}>{v.note}</p>
                                </li>
                              ))}
                            </ol>
                            {g.sourceUrl && (
                              <a
                                className={s.sourceLink}
                                href={g.sourceUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                              >
                                {g.sourceLabel ?? '원문 보기'} ↗
                              </a>
                            )}
                          </div>
                        </div>
                      )}

                      <div className={s.ctaRow}>
                        {planned ? (
                          <span className={`${s.cta} ${s.ctaDisabled}`} aria-disabled="true">
                            준비 중 <span aria-hidden="true">·</span> 곧 열려요
                          </span>
                        ) : (
                          <a className={s.cta} href={g.href}>
                            가이드 열기 <span aria-hidden="true">→</span>
                          </a>
                        )}
                      </div>
                    </article>
                  </li>
                  {showAdAfter && (
                    <li className={`${s.gridItem} ${s.adItem}`}>
                      <AdSlot />
                    </li>
                  )}
                  </Fragment>
                );
              })}
            </ul>
          )}
        </section>

        {/* 푸터 */}
        <footer className={s.foot} aria-label="안내와 링크">
          <div>
            <p className={s.footBrand}>MAISON D&apos;ART · @MAISONDEART_AI</p>
            <p className={s.footTitle}>새 DM 가이드는 이 페이지에 계속 추가됩니다 · @maisondeart_ai</p>
          </div>
          <div className={s.footLinks}>
            <a className={`${s.footLink} ${s.footLinkPrimary}`} href="/guide/awesome-pickle">
              어썸피클 한국어 가이드 →
            </a>
            <a className={s.footLink} href="/">
              메종디아트카페 홈페이지
            </a>
            <a className={s.footLink} href="/privacy">
              개인정보처리방침
            </a>
          </div>
          <p className={s.footSmall}>
            별점·댓글·저장은 이 브라우저에만 저장됩니다(서버로 보내지 않으며 다른 방문자에게 보이지 않아요).
            모두에게 보이는 공개 댓글은 아직 준비 중입니다.
          </p>
          <p className={s.footSmall}>
            공개 가이드의 원문·수치는 각 가이드 페이지의 출처를 확인하세요. 기준일 2026-12-31.
          </p>
        </footer>
      </main>

      {/* 댓글 서랍 */}
      {drawerGuide && (
        <div className={s.drawerRoot}>
          <div className={s.backdrop} onClick={closeComments} aria-hidden="true" />
          <aside
            className={s.drawer}
            role="dialog"
            aria-modal="true"
            aria-labelledby="comment-drawer-title"
            ref={drawerRef}
          >
            <header className={s.drawerHead}>
              <div className={s.drawerHeadText}>
                <p className={s.drawerKicker}>댓글 · 메모</p>
                <h2 id="comment-drawer-title" className={s.drawerTitle}>
                  {drawerGuide.title}
                </h2>
              </div>
              <button type="button" className={s.drawerClose} onClick={closeComments} aria-label="댓글 서랍 닫기">
                <CloseIcon />
              </button>
            </header>

            <p className={s.drawerNote}>
              댓글은 이 기기에만 저장돼요. 서버로 보내지 않고 다른 방문자에게는 보이지 않아요.
            </p>

            <div className={s.commentBody}>
              {drawerComments.length === 0 ? (
                <p className={s.commentEmpty}>아직 댓글이 없어요. 이 가이드에 대한 후기나 메모를 첫 번째로 남겨 보세요.</p>
              ) : (
                <ul className={s.commentList}>
                  {drawerComments.map((c) => (
                    <li key={c.id} className={s.commentItem}>
                      <div className={s.commentMeta}>
                        <span className={s.commentWho}>나</span>
                        <time className={s.commentTime} dateTime={c.createdAt}>
                          {new Date(c.createdAt).toLocaleString('ko-KR', {
                            month: 'numeric',
                            day: 'numeric',
                            hour: '2-digit',
                            minute: '2-digit',
                          })}
                        </time>
                        <button
                          type="button"
                          className={s.commentDel}
                          onClick={() => removeComment(drawerGuide.id, c.id)}
                          aria-label="이 댓글 삭제"
                        >
                          삭제
                        </button>
                      </div>
                      <p className={s.commentText}>{c.text}</p>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <form
              className={s.commentForm}
              onSubmit={(e) => {
                e.preventDefault();
                addComment(drawerGuide.id);
              }}
            >
              <label htmlFor="hub-comment-input" className={s.srOnly}>
                댓글 내용
              </label>
              <textarea
                id="hub-comment-input"
                ref={commentInputRef}
                className={s.commentInput}
                rows={3}
                maxLength={MAX_COMMENT_LENGTH}
                placeholder="이 가이드에 대한 후기나 메모를 남겨 주세요 (최대 200자)"
                value={commentDraft}
                onChange={(e) => setCommentDraft(e.target.value)}
              />
              <div className={s.commentFormRow}>
                <span className={s.counter}>
                  {commentDraft.length}/{MAX_COMMENT_LENGTH}
                </span>
                <button type="submit" className={s.btnPrimary} disabled={!commentDraft.trim()}>
                  댓글 등록
                </button>
              </div>
            </form>
          </aside>
        </div>
      )}

      <div className={`${s.toast} ${toast ? s.toastShow : ''}`} role="status" aria-live="polite">
        {toast}
      </div>
    </div>
  );
}
