'use client';

/**
 * 게시물 카드 — 참고 사이트(torrentmac.net/cards)의 카드 구성을 우리 콘텐츠에 맞게 재해석.
 *  · 16:9 대표 이미지 + 좌상단 라벨(NEW/업데이트/BEST) + 우상단 버전 + 우하단 읽는 시간
 *  · 이미지 아래로 살짝 걸치는 카테고리 아이콘 타일 (참고 사이트의 앱 아이콘 자리)
 *  · 제목(2줄) · 날짜 · 태그 칩(카테고리 + 키워드) · 2줄 요약
 *  · 맨 아래 통계 줄: ♥ 좋아요 · ↗ 공유 · 📋 클립보드 저장 — 수치만 표시(버튼 아님)
 *    수치는 상세 페이지에서 실제로 누른 기록(localStorage)만 그대로 보여 줍니다. 처음엔 0.
 */
import { categoryOf } from '@/data/playground';
import { postPath, type CardPost } from '@/data/posts';
import { EMPTY_REACTION, copiesOf, likesOf, sharesOf, formatCount } from '@/lib/reactions';
import { CategoryGlyph, ClipboardIcon, ClockIcon, EyeIcon, HeartIcon, ShareIcon, StarIcon } from './icons';
import s from './playground.module.css';
import { useReactionMap } from './useReactions';

function formatDate(d?: string): string {
  if (!d) return '';
  return d.replace(/-/g, '.').replace(/^(\d{4})\.(\d{2})\.(\d{2})$/, '$1-$2-$3');
}

export default function Card({ post }: { post: CardPost }) {
  const cat = categoryOf(post.category);
  const href = postPath(post);
  const reactions = useReactionMap();
  const r = reactions[post.slug] ?? EMPTY_REACTION;
  // 서버 집계(최근 7일)가 있으면 그 수치를, 없을 때만 이 브라우저 기록(0/1)을 표시합니다.
  const stats = post.stats;
  const likes = stats ? stats.likes : likesOf(r);
  const shares = stats ? stats.shares : sharesOf(r);
  const copies = stats ? stats.copies : copiesOf(r);
  const views = stats ? stats.views : null;
  const best = post.badges.find((b) => b.kind === 'best');
  const fresh = post.badges.find((b) => b.kind !== 'best');
  const tags = (post.tags ?? []).slice(0, 2);
  const statsLabel = [
    views !== null ? `조회 ${views}` : null,
    `좋아요 ${likes}`,
    `공유 ${shares}`,
    `클립보드 저장 ${copies}`,
  ]
    .filter(Boolean)
    .join(', ');

  return (
    <article className={s.card} data-slug={post.slug} data-rank={stats?.rank || undefined}>
      <a className={s.cover} href={href} tabIndex={-1} aria-hidden="true">
        {post.cover ? (
          /* next/image 최적화는 sharp 설치가 전제라, 의존성 0개 원칙에 따라 원본 webp 를 그대로 씁니다 (35KB) */
          <img
            src={post.cover.src}
            alt=""
            width={post.cover.width}
            height={post.cover.height}
            className={s.coverImg}
            loading={post.featured || stats?.rank === 1 ? 'eager' : 'lazy'}
            decoding="async"
          />
        ) : (
          <span
            className={s.coverFallback}
            style={{ background: `linear-gradient(135deg, ${cat.g1}, ${cat.g2})` }}
          >
            <CategoryGlyph name={cat.icon} size={42} />
          </span>
        )}
        <span className={s.labels}>
          {fresh && (
            <span className={`${s.lab} ${fresh.kind === 'new' ? s.labNew : s.labUpd}`} title={fresh.sr}>
              {fresh.kind === 'updated' && <span className={s.labDot} aria-hidden="true" />}
              {fresh.label}
              <span className={s.srOnly}> ({fresh.sr})</span>
            </span>
          )}
          {best && (
            <span className={`${s.lab} ${s.labBest}`} title={best.sr}>
              <StarIcon size={10} /> {best.label}
              <span className={s.srOnly}> ({best.sr})</span>
            </span>
          )}
        </span>
        {post.version && <span className={s.verBadge}>{post.version}</span>}
        {post.readMinutes ? (
          <span className={s.readBadge}>
            <ClockIcon size={11} /> {post.readMinutes}분
          </span>
        ) : null}
      </a>

      <a
        className={s.thumb}
        href={href}
        tabIndex={-1}
        aria-hidden="true"
        style={{ background: `linear-gradient(135deg, ${cat.g1}, ${cat.g2})` }}
      >
        <CategoryGlyph name={cat.icon} size={22} />
      </a>

      <header className={s.cardHead}>
        <h3 className={s.title}>
          <a className={s.titleLink} href={href}>
            {post.title}
          </a>
        </h3>
        {post.publishedAt && (
          <p className={s.meta}>
            <ClockIcon size={12} />
            <time dateTime={post.publishedAt}>{formatDate(post.publishedAt)}</time>
          </p>
        )}
        <div className={s.tags}>
          <span className={`${s.tag} ${s.tagCat}`}>{cat.label}</span>
          {tags.map((t) => (
            <span key={t} className={s.tag}>
              {t}
            </span>
          ))}
        </div>
      </header>

      <p className={s.excerpt}>{post.excerpt}</p>

      <div className={s.stats} role="group" aria-label={statsLabel}>
        {views !== null && (
          <span className={s.stat} data-kind="view" title="최근 7일 조회">
            <EyeIcon size={13} />
            <span className={s.statNum}>{formatCount(views)}</span>
            <span className={s.srOnly}> 조회</span>
          </span>
        )}
        <span className={s.stat} data-kind="like" data-on={r.liked ? '1' : undefined} title="좋아요">
          <HeartIcon size={13} filled={r.liked} />
          <span className={s.statNum}>{formatCount(likes)}</span>
          <span className={s.srOnly}> 좋아요</span>
        </span>
        <span className={s.stat} data-kind="share" title="공유">
          <ShareIcon size={13} />
          <span className={s.statNum}>{formatCount(shares)}</span>
          <span className={s.srOnly}> 공유</span>
        </span>
        <span className={s.stat} data-kind="copy" title="클립보드 저장">
          <ClipboardIcon size={13} />
          <span className={s.statNum}>{formatCount(copies)}</span>
          <span className={s.srOnly}> 클립보드 저장</span>
        </span>
      </div>
    </article>
  );
}
