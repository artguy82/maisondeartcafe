import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { Fragment } from 'react';
import AdSlot from '@/components/guide/AdSlot';
import CopyBlock from '@/components/playground/CopyBlock';
import PostActions from '@/components/playground/PostActions';
import Card from '@/components/playground/Card';
import { Footer, JsonLd, Promo, SiteHeader } from '@/components/playground/parts';
import s from '@/components/playground/playground.module.css';
import { categoryOf, PLAYGROUND, SITE } from '@/data/playground';
import {
  getPublishedPosts,
  getRelatedPosts,
  postPath,
  toCardPost,
  type Post,
  type PostBlock,
} from '@/data/posts';
import { getBestBoard } from '@/lib/best-board';
import { rankMapOf } from '@/lib/best-ranking';

type Props = { params: { slug: string } };

export const dynamicParams = false;
/** 주간 베스트 BEST 라벨·관련 글 수치가 매시간 갱신되도록 1시간 주기 */
export const revalidate = 3600;

/** 본문(body)이 있는 발행 게시물만 상세 템플릿으로 생성 (전용 페이지가 있는 글은 href 우선) */
const bodyPosts = (): Post[] => getPublishedPosts().filter((p) => p.body && p.body.length > 0);

export function generateStaticParams() {
  return bodyPosts().map((p) => ({ slug: p.slug }));
}

export function generateMetadata({ params }: Props): Metadata {
  const p = bodyPosts().find((x) => x.slug === params.slug);
  if (!p) return {};
  const url = SITE + postPath(p);
  const image = p.cover?.src ? SITE + p.cover.src : undefined;
  return {
    metadataBase: new URL(SITE),
    title: p.title,
    description: p.excerpt,
    alternates: { canonical: url },
    openGraph: {
      type: 'article',
      url,
      title: p.title,
      description: p.excerpt,
      siteName: PLAYGROUND.name,
      locale: 'ko_KR',
      publishedTime: p.publishedAt,
      modifiedTime: p.updatedAt ?? p.publishedAt,
      images: image ? [image] : undefined,
    },
    twitter: { card: 'summary_large_image', title: p.title, description: p.excerpt, images: image ? [image] : undefined },
  };
}

function Block({ b }: { b: PostBlock }) {
  switch (b.type) {
    case 'h2':
      return <h2 id={b.id}>{b.text}</h2>;
    case 'h3':
      return <h3>{b.text}</h3>;
    case 'p':
      return <p>{b.text}</p>;
    case 'list': {
      const L = b.ordered ? 'ol' : 'ul';
      return (
        <L>
          {b.items.map((item) => (
            <li key={item}>{item}</li>
          ))}
        </L>
      );
    }
    case 'callout':
      return (
        <aside className={s.blockCallout}>
          {b.title && <strong>{b.title}</strong>}
          <p>{b.text}</p>
        </aside>
      );
    case 'copy':
      return <CopyBlock label={b.label} text={b.text} />;
    case 'quote':
      return (
        <blockquote className={s.blockQuote}>
          {b.text}
          {b.cite ? ` — ${b.cite}` : ''}
        </blockquote>
      );
    case 'table':
      return (
        <div className={s.blockTableWrap}>
          <table className={s.blockTable}>
            <thead>
              <tr>
                {b.head.map((h) => (
                  <th key={h}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {b.rows.map((row, i) => (
                <tr key={i}>
                  {row.map((cell, j) => (
                    <td key={j}>{cell}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      );
    default:
      return null;
  }
}

export default async function PostPage({ params }: Props) {
  const lists = getPublishedPosts();
  const p = lists.find((x) => x.slug === params.slug && x.body && x.body.length > 0);
  if (!p || !p.body) notFound();

  const cat = categoryOf(p.category);
  const url = SITE + postPath(p);
  const heads = p.body.filter((b): b is Extract<PostBlock, { type: 'h2' }> => b.type === 'h2');
  const midId = heads[1]?.id;
  const board = await getBestBoard(lists);
  const ranks = rankMapOf(board);
  const related = getRelatedPosts(p).map((r) => {
    const hit = ranks.get(r.slug);
    return toCardPost(r, undefined, {
      best: board.source === 'supabase' ? Boolean(hit) : Boolean(r.featured),
      stats: hit
        ? { ...hit.counts, score: hit.score, rank: hit.rank }
        : { views: 0, likes: 0, shares: 0, copies: 0, score: 0, rank: 0 },
    });
  });
  const crumbs: [string, string][] = [
    ['메종디아트', SITE],
    [PLAYGROUND.shortName, PLAYGROUND.url],
    [cat.label, `${PLAYGROUND.url}?category=${cat.id}`],
    [p.title, url],
  ];
  const org = { '@type': 'Organization', name: PLAYGROUND.author, url: SITE };

  return (
    <div className={s.page}>
      <JsonLd
        data={{
          '@context': 'https://schema.org',
          '@graph': [
            {
              '@type': 'Article',
              headline: p.title,
              description: p.excerpt,
              image: p.cover?.src ? SITE + p.cover.src : undefined,
              datePublished: p.publishedAt,
              dateModified: p.updatedAt ?? p.publishedAt,
              inLanguage: 'ko-KR',
              author: org,
              publisher: org,
              mainEntityOfPage: url,
            },
            {
              '@type': 'BreadcrumbList',
              itemListElement: crumbs.map(([name, item], i) => ({
                '@type': 'ListItem',
                position: i + 1,
                name,
                item,
              })),
            },
          ],
        }}
      />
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
          <a href={`/guide?category=${cat.id}`}>{cat.label}</a>
          <span className={s.crumbSep} aria-hidden="true">
            ›
          </span>
          <span aria-current="page">{p.title}</span>
        </nav>

        <main className={s.main}>
          <article className={s.article}>
            <header className={s.articleHead}>
              <span className={s.articleCat} style={{ color: cat.text }}>
                {cat.label}
              </span>
              <h1 className={s.articleTitle}>{p.title}</h1>
              <p className={s.articleExcerpt}>{p.excerpt}</p>
              <p className={s.articleMeta}>
                {PLAYGROUND.author}
                {p.publishedAt && (
                  <>
                    {' · '}
                    <time dateTime={p.publishedAt}>{p.publishedAt}</time>
                  </>
                )}
                {p.readMinutes ? ` · 읽는 시간 ${p.readMinutes}분` : ''}
                {p.updatedAt && p.updatedAt !== p.publishedAt ? ` · 업데이트 ${p.updatedAt}` : ''}
              </p>
              {p.cover && (
                <figure className={s.articleCover}>
                  <img
                    src={p.cover.src}
                    alt={p.cover.alt}
                    width={p.cover.width}
                    height={p.cover.height}
                    loading="eager"
                    decoding="async"
                  />
                </figure>
              )}
              <PostActions slug={p.slug} path={postPath(p)} title={p.title} />
            </header>

            {heads.length > 0 && (
              <nav className={s.toc} aria-label="목차">
                <p className={s.tocTitle}>목차</p>
                <ol className={s.tocList}>
                  {heads.map((h) => (
                    <li key={h.id}>
                      <a href={`#${h.id}`}>{h.text}</a>
                    </li>
                  ))}
                </ol>
              </nav>
            )}

            <div className={s.articleBody}>
              {p.body.map((b, i) => (
                <Fragment key={i}>
                  {b.type === 'h2' && b.id === midId && (
                    <>
                      <AdSlot slot="articleMid" />
                      <Promo at="articleMid" />
                    </>
                  )}
                  <Block b={b} />
                </Fragment>
              ))}
            </div>

            {p.source && (
              <p className={s.articleSource}>
                출처:{' '}
                <a href={p.source.url} target="_blank" rel="noopener noreferrer">
                  {p.source.label}
                </a>
              </p>
            )}

            <Promo at="articleBottom" />
            <AdSlot slot="articleBottom" />

            <div className={s.authorBox}>
              <b>{PLAYGROUND.author}</b>
              <p>
                AI 도구와 콘텐츠 제작 이야기를 정리합니다. <a href="/">메종디아트카페 홈</a>
              </p>
            </div>

            <PostActions slug={p.slug} path={postPath(p)} title={p.title} />

            {related.length > 0 && (
              <section className={s.related} aria-labelledby="related-title">
                <h2 id="related-title" className={s.relatedTitle}>
                  관련 글
                </h2>
                <div className={s.grid}>
                  {related.map((r) => (
                    <Card key={r.slug} post={r} />
                  ))}
                </div>
              </section>
            )}
            <Promo at="related" />
          </article>
        </main>
        <Footer />
      </div>
    </div>
  );
}
