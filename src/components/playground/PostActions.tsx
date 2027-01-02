'use client';

/**
 * 상세 보기 반응 바 — 좋아요 · 공유 · 클립보드 저장(링크 복사) + 조회 1회 자동 기록
 *  · 누르면 localStorage에 먼저 기록해 버튼 상태를 즉시 바꾸고(낙관적 UI),
 *    같은 동작을 서버 API(/api/playground/react · /api/playground/view)에도 보내
 *    최근 7일 주간 베스트 집계에 반영합니다.
 *  · 같은 브라우저(같은 사람) 기준: 좋아요는 토글, 공유·클립보드 저장은 최초 1회만 집계.
 *    조회는 같은 방문자·KST 하루 1회만 집계됩니다(새로고침 중복 방지).
 *  · 개인정보(IP·이메일 등)는 보내지 않습니다. 익명 랜덤 visitor ID만 보내고
 *    서버에서 SHA-256 해시로 바꿔 저장합니다.
 *  · 서버 연결이 없어도 페이지는 그대로 동작하고, 이 브라우저 기록만으로 수치를 표시합니다.
 */
import { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { copyText } from '@/lib/clipboard';
import {
  copiesOf,
  EMPTY_REACTION,
  likesOf,
  markCopied,
  markShared,
  readReaction,
  sharesOf,
  subscribeReactions,
  toggleLike,
  type ReactionState,
} from '@/lib/reactions';
import { kstDayBucket, normalizeCounts, type BestCounts } from '@/lib/best-ranking';
import { getVisitorId, VIEWED_PREFIX } from '@/lib/visitor';
import { ClipboardIcon, HeartIcon, ShareIcon } from './icons';
import s from './playground.module.css';

type Props = {
  slug: string;
  /** 사이트 루트 기준 경로 — 예: /guide/awesome-pickle */
  path: string;
  /** 페이지 톤에 맞춘 강조색 (놀이터=보라, 어썸피클 가이드=초록) */
  tone?: 'violet' | 'green';
  /** 공유 시 함께 넘길 제목 */
  title?: string;
};

type EventResponse = {
  ok?: boolean;
  stored?: boolean;
  counted?: boolean;
  liked?: boolean;
  counts?: Partial<BestCounts> | null;
};

/** 같은 페이지에 반응 바가 두 개(상단·하단) 있어도 조회 POST는 한 번만 */
const viewedThisRuntime = new Set<string>();

async function postEvent(path: string, payload: Record<string, unknown>): Promise<EventResponse | null> {
  try {
    const res = await fetch(path, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
      keepalive: true,
    });
    if (!res.ok) return null;
    return (await res.json()) as EventResponse;
  } catch {
    return null;
  }
}

export default function PostActions({ slug, path, tone = 'violet', title }: Props) {
  const [state, setState] = useState<ReactionState>(EMPTY_REACTION);
  /** 서버(최근 7일) 집계 수치 — null 이면 아직 못 불러왔거나 서버 미연결 */
  const [counts, setCounts] = useState<BestCounts | null>(null);
  const [toast, setToast] = useState('');
  const [mounted, setMounted] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    setMounted(true);
    const sync = () => setState(readReaction(slug));
    sync();
    return subscribeReactions(sync);
  }, [slug]);

  // ① 최신 집계 수치 불러오기 ② 조회 1회 자동 기록
  useEffect(() => {
    let alive = true;

    fetch(`/api/playground/stats?slug=${encodeURIComponent(slug)}`, { cache: 'no-store' })
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { source?: string; counts?: Partial<BestCounts> | null } | null) => {
        if (alive && data?.source === 'supabase' && data?.counts) {
          setCounts(normalizeCounts(data.counts as Record<string, unknown>));
        }
      })
      .catch(() => {});

    const visitorId = getVisitorId();
    if (visitorId) {
      const day = kstDayBucket();
      const key = `${VIEWED_PREFIX}${slug}`;
      let already = viewedThisRuntime.has(slug);
      if (!already) {
        try {
          already = window.sessionStorage.getItem(key) === day;
        } catch {
          /* 저장소가 막힌 환경에서는 런타임 Set 으로만 중복을 막음 */
        }
      }
      if (!already) {
        viewedThisRuntime.add(slug);
        try {
          window.sessionStorage.setItem(key, day);
        } catch {
          /* noop */
        }
        postEvent('/api/playground/view', { slug, visitorId }).then((data) => {
          if (alive && data?.counts) setCounts(normalizeCounts(data.counts as Record<string, unknown>));
        });
      }
    }

    return () => {
      alive = false;
    };
  }, [slug]);

  useEffect(() => {
    return () => {
      if (timer.current) clearTimeout(timer.current);
    };
  }, []);

  const showToast = useCallback((message: string) => {
    setToast(message);
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => setToast(''), 2400);
  }, []);

  const shareUrl = useCallback(() => {
    if (typeof window === 'undefined') return path;
    return `${window.location.origin}${path}`;
  }, [path]);

  const report = useCallback(
    (kind: 'like' | 'share' | 'copy', payload: Record<string, unknown> = {}) => {
      const visitorId = getVisitorId();
      if (!visitorId) return;
      postEvent('/api/playground/react', { slug, kind, ...payload, visitorId }).then((data) => {
        if (data?.counts) setCounts(normalizeCounts(data.counts as Record<string, unknown>));
      });
    },
    [slug],
  );

  const onLike = useCallback(() => {
    const next = toggleLike(slug);
    setState(next);
    showToast(next.liked ? '좋아요를 눌렀어요' : '좋아요를 취소했어요');
    // 낙관적 수치 반영 — 서버 응답이 오면 그 값으로 덮어씁니다.
    setCounts((cur) => (cur ? { ...cur, likes: Math.max(0, cur.likes + (next.liked ? 1 : -1)) } : cur));
    report('like', { liked: next.liked });
  }, [slug, showToast, report]);

  const onShare = useCallback(async () => {
    const url = shareUrl();
    // 이번 동작 전에 이미 공유 기록이 있었는지 — 토스트 문구에 사용
    const already = readReaction(slug).shared;
    if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
      try {
        await navigator.share({ title: title ?? document.title, url });
        setState(markShared(slug));
        showToast(already ? '공유했어요' : '공유했어요 — 공유 수에 기록했어요');
        report('share');
        return;
      } catch (err) {
        if ((err as Error)?.name === 'AbortError') return; // 사용자가 공유를 취소하면 세지 않음
        /* 그 밖의 공유 실패는 아래 링크 복사로 이어서 처리 */
      }
    }
    const ok = await copyText(url);
    if (ok) {
      setState(markShared(slug));
      showToast(already ? '링크를 다시 복사했어요' : '공유 링크를 복사했어요 — 공유 수에 기록했어요');
      report('share');
    } else {
      showToast('링크를 복사하지 못했어요. 주소창의 주소를 직접 복사해 주세요.');
    }
  }, [shareUrl, showToast, slug, title, report]);

  const onCopy = useCallback(async () => {
    const already = readReaction(slug).copied;
    const ok = await copyText(shareUrl());
    if (ok) {
      setState(markCopied(slug));
      showToast(already ? '링크를 다시 복사했어요' : '클립보드에 링크를 저장했어요 — 복사 수에 기록했어요');
      report('copy');
    } else {
      showToast('복사하지 못했어요. 주소창의 주소를 직접 복사해 주세요.');
    }
  }, [shareUrl, showToast, slug, report]);

  // 서버 집계가 있으면 그 수치(최근 7일), 없으면 이 브라우저 기록(0/1)
  const likes = counts ? counts.likes : likesOf(state);
  const shares = counts ? counts.shares : sharesOf(state);
  const copies = counts ? counts.copies : copiesOf(state);
  const views = counts ? counts.views : null;

  return (
    <div
      className={`${s.actions} ${tone === 'green' ? s.actionsGreen : ''}`}
      role="group"
      aria-label="이 게시물에 반응하기"
      data-post-actions={slug}
    >
      <div className={s.actionsBtns}>
        <button
          type="button"
          className={`${s.actBtn} ${state.liked ? s.actOn : ''}`}
          aria-pressed={state.liked}
          onClick={onLike}
          data-action="like"
        >
          <HeartIcon size={17} filled={state.liked} />
          <span className={s.actLabel}>좋아요</span>
          <span className={s.actCount} data-count="like">
            {likes}
          </span>
        </button>
        <button type="button" className={s.actBtn} onClick={onShare} data-action="share">
          <ShareIcon size={17} />
          <span className={s.actLabel}>공유</span>
          <span className={s.actCount} data-count="share">
            {shares}
          </span>
        </button>
        <button type="button" className={s.actBtn} onClick={onCopy} data-action="copy">
          <ClipboardIcon size={17} />
          <span className={s.actLabelLong}>클립보드 저장</span>
          <span className={s.actLabelShort} aria-hidden="true">
            복사
          </span>
          <span className="sr-only">클립보드 저장</span>
          <span className={s.actCount} data-count="copy">
            {copies}
          </span>
        </button>
      </div>
      <p className={s.actionsHint}>
        {views !== null && (
          <>
            <span data-count="view">{views}</span>회 조회 ·{' '}
          </>
        )}
        조회·좋아요·공유·클립보드 저장은 최근 7일 익명 집계로 중복 없이 기록돼요. 같은 브라우저에서는
        항목마다 1회만 집계돼요.
      </p>

      {mounted &&
        toast &&
        createPortal(
          <div className={s.toast} role="status" aria-live="polite" data-toast>
            {toast}
          </div>,
          document.body,
        )}
    </div>
  );
}
