import { categoryOf, PLAYGROUND, SITE } from '@/data/playground';
import { getPublishedPosts, postPath } from '@/data/posts';

export const dynamic = 'force-static';
export const revalidate = 86400;

function esc(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

/** /rss.xml — RSS 2.0 (발행 게시물만) */
export function GET() {
  const posts = getPublishedPosts();
  const lastBuild = posts
    .map((p) => p.updatedAt ?? p.publishedAt ?? '')
    .filter(Boolean)
    .sort()
    .pop();

  const items = posts
    .map((p) => {
      const url = SITE + postPath(p);
      const pub = p.publishedAt ? new Date(`${p.publishedAt}T09:00:00+09:00`).toUTCString() : '';
      return [
        '    <item>',
        `      <title>${esc(p.title)}</title>`,
        `      <link>${esc(url)}</link>`,
        `      <guid isPermaLink="true">${esc(url)}</guid>`,
        `      <description>${esc(p.excerpt)}</description>`,
        `      <category>${esc(categoryOf(p.category).label)}</category>`,
        pub ? `      <pubDate>${pub}</pubDate>` : '',
        '    </item>',
      ]
        .filter(Boolean)
        .join('\n');
    })
    .join('\n');

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>${esc(PLAYGROUND.name)}</title>
    <link>${esc(PLAYGROUND.url)}</link>
    <atom:link href="${esc(SITE)}/rss.xml" rel="self" type="application/rss+xml" />
    <description>${esc(PLAYGROUND.description)}</description>
    <language>ko</language>
    <copyright>© 2027 ${esc(PLAYGROUND.publisher)}</copyright>
${lastBuild ? `    <lastBuildDate>${new Date(`${lastBuild}T09:00:00+09:00`).toUTCString()}</lastBuildDate>\n` : ''}${items}
  </channel>
</rss>
`;

  return new Response(xml, {
    headers: {
      'Content-Type': 'application/rss+xml; charset=utf-8',
      'Cache-Control': 'public, max-age=0, s-maxage=3600',
    },
  });
}
