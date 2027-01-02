-- ══════════════════════════════════════════════════════════════════════════
--  20270103_playground_ranking.sql
--  「AI 상상 놀이터」 주간 베스트 TOP 50 — 익명 반응 이벤트 + 최근 7일 집계
-- ══════════════════════════════════════════════════════════════════════════
--  · 개인정보(IP·이메일·이름 등)는 저장하지 않습니다.
--    브라우저가 만든 익명 랜덤 visitor ID를 서버에서 SHA-256 해시한 값만 저장.
--  · 쓰기·집계는 서버(service_role) API 라우트에서만 — anon/authenticated 직접 접근 차단.
--  · 여러 번 실행해도 안전(idempotent).
--  · Supabase 대시보드 → SQL Editor 에 그대로 붙여넣고 1회 실행하면 됩니다.
-- ══════════════════════════════════════════════════════════════════════════

-- 1) 이벤트 테이블 ──────────────────────────────────────────────────────────
create table if not exists public.playground_events (
  id bigint generated always as identity primary key,
  slug text not null check (char_length(slug) between 1 and 120),
  kind text not null check (kind in ('view', 'like', 'share', 'copy')),
  visitor_hash text not null check (visitor_hash ~ '^[0-9a-f]{64}$'),
  bucket text not null default '' check (char_length(bucket) <= 16),
  created_at timestamptz not null default now()
);

comment on table public.playground_events is
  'AI 상상 놀이터 익명 반응 이벤트 — 원문 방문자 ID·IP·이메일 미저장, SHA-256 해시만 보관';
comment on column public.playground_events.slug is '게시물 slug (발행 게시물만 서버에서 검증)';
comment on column public.playground_events.kind is 'view | like | share | copy';
comment on column public.playground_events.visitor_hash is '익명 visitor ID의 서버 SHA-256 해시(hex 64자)';
comment on column public.playground_events.bucket is 'view 중복 방지 버킷(KST YYYY-MM-DD) · like/share/copy는 빈 문자열';

-- 2) 중복 방지 유니크 인덱스 ───────────────────────────────────────────────
-- like / share / copy : 같은 방문자는 게시물·종류별 최초 1회 (like 는 취소 시 행 삭제)
create unique index if not exists playground_events_react_uidx
  on public.playground_events (slug, kind, visitor_hash)
  where kind in ('like', 'share', 'copy');

-- view : 같은 방문자·같은 날(KST) 1회 — 새로고침(F5) 중복 조회 방지
create unique index if not exists playground_events_view_uidx
  on public.playground_events (slug, kind, visitor_hash, bucket)
  where kind = 'view';

-- 3) 집계용 인덱스 ──────────────────────────────────────────────────────────
create index if not exists playground_events_created_at_idx
  on public.playground_events (created_at);
create index if not exists playground_events_slug_kind_created_idx
  on public.playground_events (slug, kind, created_at);

-- 4) RLS · 권한 ─────────────────────────────────────────────────────────────
-- 정책을 하나도 만들지 않으므로 anon/authenticated 는 전면 차단,
-- service_role(서버 API 라우트 전용)만 접근합니다.
alter table public.playground_events enable row level security;

revoke all on table public.playground_events from anon, authenticated;
grant usage on schema public to service_role;
grant select, insert, update, delete on table public.playground_events to service_role;

do $$
declare
  seq_name text;
begin
  seq_name := pg_get_serial_sequence('public.playground_events', 'id');
  if seq_name is not null then
    execute format('grant usage, select on sequence %s to service_role', seq_name);
  end if;
end $$;

-- 5) 최근 7일 랭킹 집계 뷰 ──────────────────────────────────────────────────
-- score = views_7d * 0.2 + likes_7d * 2 + copies_7d * 3 + shares_7d * 5
create or replace view public.playground_best_7d
with (security_invoker = true) as
select
  slug,
  count(*) filter (where kind = 'view')  as views_7d,
  count(*) filter (where kind = 'like')  as likes_7d,
  count(*) filter (where kind = 'copy')  as copies_7d,
  count(*) filter (where kind = 'share') as shares_7d,
  round(
      count(*) filter (where kind = 'view')::numeric  * 0.2
    + count(*) filter (where kind = 'like')::numeric  * 2
    + count(*) filter (where kind = 'copy')::numeric  * 3
    + count(*) filter (where kind = 'share')::numeric * 5
  , 2) as score
from public.playground_events
where created_at >= now() - interval '7 days'
group by slug;

comment on view public.playground_best_7d is
  '최근 7일 롤링 기준 게시물별 조회·좋아요·복사·공유 집계와 가중치 점수';

revoke all on table public.playground_best_7d from anon, authenticated;
grant select on table public.playground_best_7d to service_role;

-- 6) PostgREST 스키마 캐시 새로고침 ─────────────────────────────────────────
notify pgrst, 'reload schema';
