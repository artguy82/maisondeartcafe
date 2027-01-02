'use client';

/**
 * 상세 보기 반응 바 — 좋아요 · 공유 · 클립보드 저장(링크 복사)
 *  · 게시물 상세(/guide/awesome-pickle · /guide/[slug])에서만 동작하는 버튼입니다.
 *  · 누른 결과는 localStorage 에만 저장되고, 메인 카드(/guide)의 통계 수치에 즉시 반영됩니다.
 *  · 토스트는 document.body 로 포털 렌더해서 transform 이 걸린 조상 안에서도 화면에 고정됩니다.
 */
import { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { copyText } from '@/lib/clipboard';
import {
  addCopy,
  addShare,
  EMPTY_REACTION,
  likesOf,
  readReaction,
  subscribeReactions,
  toggleLike,
  type ReactionState,
} from '@/lib/reactions';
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

export default function PostActions({ slug, path, tone = 'violet', title }: Props) {
  const [state, setState] = useState<ReactionState>(EMPTY_REACTION);
  const [toast, setToast] = useState('');
  const [mounted, setMounted] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    setMounted(true);
    const sync = () => setState(readReaction(slug));
    sync();
    return subscribeReactions(sync);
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

  const onLike = useCallback(() => {
    const next = toggleLike(slug);
    setState(next);
    showToast(next.liked ? '좋아요를 눌렀어요' : '좋아요를 취소했어요');
  }, [slug, showToast]);

  const onShare = useCallback(async () => {
    const url = shareUrl();
    if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
      try {
        await navigator.share({ title: title ?? document.title, url });
        setState(addShare(slug));
        showToast('공유했어요 — 공유 수에 기록했어요');
        return;
      } catch (err) {
        if ((err as Error)?.name === 'AbortError') return; // 사용자가 공유를 취소하면 세지 않음
        /* 그 밖의 공유 실패는 아래 링크 복사로 이어서 처리 */
      }
    }
    const ok = await copyText(url);
    if (ok) {
      setState(addShare(slug));
      showToast('공유 링크를 복사했어요 — 공유 수에 기록했어요');
    } else {
      showToast('링크를 복사하지 못했어요. 주소창의 주소를 직접 복사해 주세요.');
    }
  }, [shareUrl, showToast, slug, title]);

  const onCopy = useCallback(async () => {
    const ok = await copyText(shareUrl());
    if (ok) {
      setState(addCopy(slug));
      showToast('클립보드에 링크를 저장했어요 — 복사 수에 기록했어요');
    } else {
      showToast('복사하지 못했어요. 주소창의 주소를 직접 복사해 주세요.');
    }
  }, [shareUrl, showToast, slug]);

  const likes = likesOf(state);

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
            {state.shares}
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
            {state.copies}
          </span>
        </button>
      </div>
      <p className={s.actionsHint}>좋아요·공유·클립보드 저장 수치는 이 브라우저에 실제로 기록돼요.</p>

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
