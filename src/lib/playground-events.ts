/**
 * ──────────────────────────────────────────────────────────────────────────
 *  「AI 상상 놀이터」 익명 반응 이벤트 기록 — 서버 전용
 * ──────────────────────────────────────────────────────────────────────────
 *  · 원문 visitor ID·IP·이메일은 저장하지 않습니다.
 *    브라우저가 만든 익명 랜덤 ID를 서버에서 SHA-256 해시(hex 64자)로만 구분.
 *  · view    : (slug, visitor_hash, KST 하루 버킷) 최초 1회 — F5 중복 조회 방지
 *  · like    : (slug, visitor_hash) 1회 토글 — liked:true 추가 / liked:false 취소
 *  · share   : (slug, visitor_hash) 최초 1회만 집계
 *  · copy    : (slug, visitor_hash) 최초 1회만 집계
 *  · Supabase 미설정·오류 시에도 throw 하지 않고 stored:false 로 응답(클라이언트는 로컬만 유지).
 * ──────────────────────────────────────────────────────────────────────────
 */
import { createHash } from 'node:crypto';
import type { SupabaseClient } from '@supabase/supabase-js';
import { getSupabaseAdmin } from './supabase-admin';
import { EMPTY_COUNTS, kstDayBucket, normalizeCounts, scoreOf, type BestCounts } from './best-ranking';

export type EventKind = 'view' | 'like' | 'share' | 'copy';
export type ReactionKind = Exclude<EventKind, 'view'>;

export type RecordOutcome = {
  /** DB에 반영됐는지 (false = Supabase 미설정/오류 → 로컬 상태만 유지) */
  stored: boolean;
  /** 이번 요청으로 새로 집계됐는지 (중복이면 false) */
  counted: boolean;
  /** like 요청의 최종 좋아요 상태 */
  liked?: boolean;
  counts: BestCounts | null;
  score: number | null;
};

const VISITOR_RE = /^[A-Za-z0-9_-]{16,64}$/;
const SLUG_RE = /^[a-z0-9][a-z0-9-]{0,119}$/;

export function isValidVisitorId(value: unknown): value is string {
  return typeof value === 'string' && VISITOR_RE.test(value);
}

export function isValidSlug(value: unknown): value is string {
  return typeof value === 'string' && SLUG_RE.test(value);
}

/**
 * 익명 visitor ID → SHA-256 해시.
 * PLAYGROUND_VISITOR_SALT 가 있으면 앞에 붙입니다(없으면 앱 고정 salt).
 * salt 는 회전하지 않습니다 — visitor 별 1회 집계가 기간을 넘어 유지돼야 하기 때문.
 */
export function hashVisitor(visitorId: string): string {
  const salt = process.env.PLAYGROUND_VISITOR_SALT?.trim() || 'mda-playground-visitor-v1';
  return createHash('sha256').update(`${salt}:${visitorId}`).digest('hex');
}

type FreshCounts = { counts: BestCounts; score: number };

async function fetchCounts(admin: SupabaseClient, slug: string): Promise<FreshCounts | null> {
  try {
    const { data, error } = await admin
      .from('playground_best_7d')
      .select('slug, views_7d, likes_7d, copies_7d, shares_7d')
      .eq('slug', slug)
      .maybeSingle();
    if (error) throw new Error(error.message);
    const counts = normalizeCounts(data as Record<string, unknown> | null);
    return { counts, score: scoreOf(counts) };
  } catch (err) {
    console.warn(
      '[playground-events] 집계 조회 실패:',
      err instanceof Error ? err.message : String(err),
    );
    return null;
  }
}

function notStored(): RecordOutcome {
  return { stored: false, counted: false, counts: null, score: null };
}

/** 조회 1회 기록 — 같은 visitor 는 KST 하루에 한 번만 집계 */
export async function recordView(slug: string, visitorId: string): Promise<RecordOutcome> {
  const admin = getSupabaseAdmin({ noStore: true });
  if (!admin) return notStored();

  const visitorHash = hashVisitor(visitorId);
  const bucket = kstDayBucket();

  let counted = true;
  try {
    const { error } = await admin
      .from('playground_events')
      .insert({ slug, kind: 'view', visitor_hash: visitorHash, bucket });
    if (error) {
      if (error.code === '23505') {
        counted = false; // 오늘 이미 집계된 조회
      } else {
        console.warn('[playground-events] view 기록 실패:', error.message);
        return notStored();
      }
    }
  } catch (err) {
    console.warn('[playground-events] view 기록 오류:', err instanceof Error ? err.message : String(err));
    return notStored();
  }

  const fresh = await fetchCounts(admin, slug);
  return { stored: true, counted, counts: fresh?.counts ?? null, score: fresh?.score ?? null };
}

/** 좋아요 토글 · 공유 · 복사 기록 */
export async function recordReaction(
  slug: string,
  kind: ReactionKind,
  visitorId: string,
  liked?: boolean,
): Promise<RecordOutcome> {
  const admin = getSupabaseAdmin({ noStore: true });
  if (!admin) return notStored();

  const visitorHash = hashVisitor(visitorId);
  let counted = false;
  let likeState: boolean | undefined;

  try {
    if (kind === 'like') {
      const want = liked === true;
      likeState = want;
      if (want) {
        const { error } = await admin
          .from('playground_events')
          .insert({ slug, kind: 'like', visitor_hash: visitorHash, bucket: '' });
        if (error && error.code !== '23505') {
          console.warn('[playground-events] like 추가 실패:', error.message);
          return notStored();
        }
        counted = !error;
      } else {
        const { data, error } = await admin
          .from('playground_events')
          .delete()
          .eq('slug', slug)
          .eq('kind', 'like')
          .eq('visitor_hash', visitorHash)
          .select('id');
        if (error) {
          console.warn('[playground-events] like 취소 실패:', error.message);
          return notStored();
        }
        counted = (data?.length ?? 0) > 0;
      }
    } else {
      // share / copy — 최초 1회만 집계
      const { error } = await admin
        .from('playground_events')
        .insert({ slug, kind, visitor_hash: visitorHash, bucket: '' });
      if (error && error.code !== '23505') {
        console.warn(`[playground-events] ${kind} 기록 실패:`, error.message);
        return notStored();
      }
      counted = !error;
    }
  } catch (err) {
    console.warn(
      `[playground-events] ${kind} 기록 오류:`,
      err instanceof Error ? err.message : String(err),
    );
    return notStored();
  }

  const fresh = await fetchCounts(admin, slug);
  return {
    stored: true,
    counted,
    ...(kind === 'like' ? { liked: likeState === true } : {}),
    counts: fresh?.counts ?? null,
    score: fresh?.score ?? null,
  };
}

export { EMPTY_COUNTS };
