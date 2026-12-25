-- ═══════════════════════════════════════════════════════════════════
--  메종디아트카페 (MAISON D'ART) — Supabase 스키마
--  대상: 부산광역시 기장군 일광읍 기장대로 1047-7 메종디아트카페
--         넓은 전경의 브런치 카페 + 드로잉 & 힐링아트 체험
--
--  사용법
--    1. Supabase 대시보드 → SQL Editor → New query
--    2. 이 파일 전체를 붙여넣기
--    3. 아래 'OWNER_EMAIL@example.com' 을 사장님(관리자) 이메일로 바꾸기
--       (여러 곳에 나오므로 에디터의 "모두 바꾸기"를 사용하세요)
--    4. Run (한 번에 트랜잭션으로 실행됩니다)
--
--  운영 전 이 파일은 Supabase Free 플랜 기준으로 동작합니다.
--  ※ Storage(메뉴 사진) 정책은 맨 아래 '선택' 섹션을 참고하세요.
-- ═══════════════════════════════════════════════════════════════════

-- 0) 확장
create extension if not exists pgcrypto;

-- ═══════════════════════════════════════════════════════════════════
--  1) 테이블
-- ═══════════════════════════════════════════════════════════════════

-- 1-1) 메뉴 · 드로잉 프로그램 · 전시/이벤트
--      브런치(category = 'brunch'), 드로잉(category = 'drawing'),
--      전시·이벤트(category = 'promotion', group_key = 'exhibition' | 'event')를 한 테이블에서 관리.
--      프로토타입의 localStorage 'mda_item_{id}' 하나가 이 테이블의 행 하나에 대응한다.
create table if not exists public.menu_items (
  id          uuid primary key default gen_random_uuid(),
  category    text not null check (category in ('brunch', 'drawing', 'promotion')),
  group_key   text not null,
  title       text not null,
  description text not null default '',
  price_text  text not null default '',   -- 가격 또는 이용 안내 (비어 있으면 화면에 '가격 미정')
  tag         text not null default '',   -- 예: '예약 필수'
  image_url   text,                       -- (선택) Supabase Storage 공개 URL
  is_visible  boolean not null default true,
  is_sample   boolean not null default false, -- 예시 항목 표시
  sort_order  integer not null default 0, -- 같은 그룹 안에서의 정렬 순서
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),

  constraint menu_items_title_len check (char_length(title) between 1 and 120),
  constraint menu_items_group_matches_category check (
    (category = 'brunch'    and group_key in ('plate', 'rice', 'pizza', 'pasta', 'dessert', 'coffee')) or
    (category = 'drawing'   and group_key in ('healing', 'oneday', 'special')) or
    (category = 'promotion' and group_key in ('exhibition', 'event'))
  )
);

create index if not exists menu_items_category_sort_idx
  on public.menu_items (category, group_key, sort_order);

-- 이미 만들어진 테이블에도 새 카테고리(promotion)·새 그룹 제약이 적용되도록 다시 겁니다.
alter table public.menu_items drop constraint if exists menu_items_category_check;
alter table public.menu_items add constraint menu_items_category_check
  check (category in ('brunch', 'drawing', 'promotion'));

alter table public.menu_items drop constraint if exists menu_items_group_matches_category;
alter table public.menu_items add constraint menu_items_group_matches_category check (
  (category = 'brunch'    and group_key in ('plate', 'rice', 'pizza', 'pasta', 'dessert', 'coffee')) or
  (category = 'drawing'   and group_key in ('healing', 'oneday', 'special')) or
  (category = 'promotion' and group_key in ('exhibition', 'event'))
);

-- 1-2) 사이트 공통 정보 (주소·운영시간·휴무·주차 등) — 항상 1행
create table if not exists public.site_settings (
  id             integer primary key default 1 check (id = 1),
  brand_name     text not null default '메종디아트카페',
  brand_name_en  text not null default 'MAISON D''ART',
  address        text not null default '부산광역시 기장군 일광읍 기장대로 1047-7 메종디아트카페',
  hours_weekday  text not null default '09:30~17:00',
  hours_weekend  text not null default '10:00~17:00',
  closed_day     text not null default '매주 화요일',
  parking        text not null default '카페 앞 전용 무료 주차장',
  drawing_note   text not null default '1인 1체험 · 2시간 기준 · 네이버 예약제 · 예약 마감 17:00',
  naver_booking_url text not null default 'https://booking.naver.com/booking/13/bizes/1004799',
  contact_phone  text not null default '0507-1381-5672',
  updated_at     timestamptz not null default now()
);

-- 이미 만들어진 site_settings 테이블에도 예약 링크·전화번호 컬럼을 추가합니다.
alter table public.site_settings add column if not exists naver_booking_url text not null default 'https://booking.naver.com/booking/13/bizes/1004799';
alter table public.site_settings add column if not exists contact_phone text not null default '0507-1381-5672';

insert into public.site_settings (id) values (1)
on conflict (id) do nothing;

-- 1-3) updated_at 자동 갱신
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists menu_items_set_updated_at on public.menu_items;
create trigger menu_items_set_updated_at
  before update on public.menu_items
  for each row execute function public.set_updated_at();

drop trigger if exists site_settings_set_updated_at on public.site_settings;
create trigger site_settings_set_updated_at
  before update on public.site_settings
  for each row execute function public.set_updated_at();

-- ═══════════════════════════════════════════════════════════════════
--  2) Row Level Security (RLS)
--     · 방문자(anon): 노출 ON 메뉴(is_visible = true)와 사이트 정보만 읽기 가능
--     · 사장님(OWNER_EMAIL 로 로그인한 authenticated 계정): 전체 읽기·쓰기 가능
--     · service_role 키는 RLS를 우회하므로 절대 브라우저에 넣지 않습니다.
-- ═══════════════════════════════════════════════════════════════════
alter table public.menu_items    enable row level security;
alter table public.site_settings enable row level security;

-- 읽기: 누구나 '노출 ON' 메뉴만 / 사장님은 숨긴 메뉴까지 전부
drop policy if exists "menu_items: read visible or owner" on public.menu_items;
create policy "menu_items: read visible or owner"
  on public.menu_items
  for select
  to anon, authenticated
  using (
    is_visible = true
    or (auth.jwt() ->> 'email') = 'OWNER_EMAIL@example.com'
  );

-- 쓰기: 사장님만 (추가 / 수정 / 삭제)
drop policy if exists "menu_items: owner insert" on public.menu_items;
create policy "menu_items: owner insert"
  on public.menu_items
  for insert
  to authenticated
  with check ((auth.jwt() ->> 'email') = 'OWNER_EMAIL@example.com');

drop policy if exists "menu_items: owner update" on public.menu_items;
create policy "menu_items: owner update"
  on public.menu_items
  for update
  to authenticated
  using ((auth.jwt() ->> 'email') = 'OWNER_EMAIL@example.com')
  with check ((auth.jwt() ->> 'email') = 'OWNER_EMAIL@example.com');

drop policy if exists "menu_items: owner delete" on public.menu_items;
create policy "menu_items: owner delete"
  on public.menu_items
  for delete
  to authenticated
  using ((auth.jwt() ->> 'email') = 'OWNER_EMAIL@example.com');

-- 사이트 정보: 누구나 읽기, 사장님만 수정
drop policy if exists "site_settings: public read" on public.site_settings;
create policy "site_settings: public read"
  on public.site_settings
  for select
  to anon, authenticated
  using (true);

drop policy if exists "site_settings: owner update" on public.site_settings;
create policy "site_settings: owner update"
  on public.site_settings
  for update
  to authenticated
  using ((auth.jwt() ->> 'email') = 'OWNER_EMAIL@example.com')
  with check ((auth.jwt() ->> 'email') = 'OWNER_EMAIL@example.com');

-- ═══════════════════════════════════════════════════════════════════
--  3) 권한 (GRANT)
-- ═══════════════════════════════════════════════════════════════════
grant usage on schema public to anon, authenticated;

grant select on public.menu_items, public.site_settings to anon, authenticated;
grant insert, update, delete on public.menu_items to authenticated;
grant update on public.site_settings to authenticated;

-- ═══════════════════════════════════════════════════════════════════
--  4) 초기 데이터 (테이블이 비어 있을 때만 입력됩니다)
--     · 브런치 57개 + 드로잉 15개 + 전시·이벤트 7개 = 79개 — 메뉴·드로잉은 사장님이 공유한 실제
--       매장 메뉴판·프로그램 포스터 사진(Google Drive '메종디아트 카페')에서 그대로 옮겼고,
--       전시·이벤트는 홈페이지 '월별 무료전시 & 이벤트' 게시 내용을 옮긴 초기 항목입니다.
--       가격이 사진에 없는 항목은 price_text 가 빈 값이라 화면에 '가격 미정'으로 표시됩니다.
--       image_url 은 이 프로젝트의 public/images/ 상대 경로입니다.
--     · 이미 예전 시드가 들어 있는 Supabase 프로젝트라면 seed 부분만 다시 돌리기 전에
--       `delete from public.menu_items;` 로 초기화한 뒤 이 파일을 다시 실행하세요.
-- ═══════════════════════════════════════════════════════════════════
insert into public.menu_items
  (category, group_key, title, description, price_text, tag, image_url, is_visible, is_sample, sort_order)
select v.category, v.group_key, v.title, v.description, v.price_text, v.tag, v.image_url, v.is_visible, v.is_sample, v.sort_order
from (values
  ('brunch', 'plate', '메종 브런치 플레이트',
   '신선한 샐러드와 어우러진 든든하고 건강한 브런치 한 접시',
   '', '대표', '/images/menu-brunch-plate.jpg', true, false, 10),
  ('brunch', 'plate', '프렌치 토스트',
   '',
   '', '', '/images/menu-french-toast.jpg', true, false, 20),
  ('brunch', 'plate', '브런치 세트',
   '메종 브런치 플레이트 + 선택 메뉴 1종(잠봉 샐러드 피자 또는 새우 크림 파스타) + 아메리카노 2잔',
   '38,000원', '세트', '/images/menu-brunch-set.jpg', true, false, 30),
  ('brunch', 'rice', '베이컨 소시지 볶음밥',
   '고소한 베이컨과 탱글한 소시지를 더한 누구나 좋아하는 볶음밥',
   '13,000원', '', '/images/menu-bacon-fried.jpg', true, false, 40),
  ('brunch', 'rice', '새우 볶음밥',
   '새우의 감칠맛을 가득 담은 고소하고 담백한 볶음밥',
   '14,000원', '', '/images/menu-shrimp-fried.jpg', true, false, 50),
  ('brunch', 'rice', '아보카도 김치볶음밥',
   '고소한 아보카도와 매콤새콤한 김치볶음밥이 조화롭게 어우러져 건강과 맛까지 사로잡는 볶음밥',
   '15,000원', '', '/images/menu-avocado-kimchi-poster.jpg', true, false, 60),
  ('brunch', 'rice', '치킨 샐러드 귀리밥 포케',
   '신선한 야채와 오븐에 구운 닭다리살이 올라가 맛도 영양도 잡은 한 끼 포케',
   '15,000원', '', null, true, false, 70),
  ('brunch', 'rice', '아보카도 귀리밥 포케',
   '바질소스에 버무린 아보카도와 신선한 채소, 아보카도가 더해진 건강한 포케',
   '17,000원', '', '/images/menu-avocado-poke.jpg', true, false, 80),
  ('brunch', 'pizza', '트러플 잠봉 샌드위치',
   '향긋한 바질페스토와 깊은 트러플 향을 더한 프리미엄 잠봉 샌드위치',
   '10,000원', '', null, true, false, 90),
  ('brunch', 'pizza', '애플 잠봉 샌드위치',
   '사과와 잠봉이 어우러진 아삭하고 싱그러운 샌드위치',
   '11,000원', 'BEST', '/images/menu-apple-jambong.jpg', true, false, 100),
  ('brunch', 'pizza', '페페로니 피자',
   '풍성한 치즈와 페페로니를 가득 담은 피자',
   '15,000원', '', '/images/menu-pepperoni-pizza.jpg', true, false, 110),
  ('brunch', 'pizza', '눈사람 피자',
   '마르게리따 피자의 겨울시즌 눈사람 버전! 특별한 식사를 선물해요~',
   '16,000원', '겨울 한정', '/images/event-snowman-pizza.jpg', true, false, 120),
  ('brunch', 'pizza', '잠봉 샐러드 피자',
   '풍미가득한 트러플 잠봉과 신선한 샐러드가 만나 한 입 가득 프레시한 피자',
   '16,000원', 'BEST', '/images/menu-jambong-pizza.jpg', true, false, 130),
  ('brunch', 'pizza', '프레시 모짜렐라 피자',
   '',
   '', '', '/images/menu-fresh-mozzarella.jpg', true, false, 140),
  ('brunch', 'pasta', '치킨 크림 파스타',
   '',
   '', '', '/images/menu-chicken-cream.jpg', true, false, 150),
  ('brunch', 'pasta', '새우 크림 파스타',
   '꾸덕한 크림소스와 탱글한 새우를 가득 담아 고소하고 진한 풍미를 느낄 수 있는 파스타',
   '', '', '/images/menu-shrimp-cream.jpg', true, false, 160),
  ('brunch', 'pasta', '베이컨 알리오 올리오',
   '',
   '', '', '/images/menu-bacon-aglio-poster.jpg', true, false, 170),
  ('brunch', 'dessert', '앙버터 반미 바게트',
   '바삭하면서도 부드러운 반미 바게트 속 건강한 통팥앙금과 고소하고 부드러운 고메버터가 어우러지는 메종디아트 인기 디저트.',
   '6,000원', 'BEST', null, true, false, 180),
  ('brunch', 'dessert', '바닐라 아이스크림',
   '진한 바닐라 풍미와 부드럽고 크리미함이 매력적인 달콤한 아이스크림 디저트.',
   '5,000원', '', null, true, false, 190),
  ('brunch', 'dessert', '팥빙수크림',
   '건강한 팥과 쫀득한 인절미의 고소한 토핑에 부드러운 아이스크림을 더해 팥빙수의 매력을 색다르게 담아낸 어른이가 더 좋아하는 디저트.',
   '7,000원', '', null, true, false, 200),
  ('brunch', 'dessert', '브리오슈 빵 추가',
   '주문 즉시 따뜻하게 구워내 겉은 노릇하고 속은 부드러운, 버터 풍미 가득한 브리오슈 빵을 커피 또는 메인메뉴와 함께 즐겨보세요!',
   '3,000원', '', '/images/event-review-brioche.jpg', true, false, 210),
  ('brunch', 'coffee', '아메리카노',
   '',
   '5,000원', '', null, true, false, 220),
  ('brunch', 'coffee', '카페 라떼',
   '',
   '6,000원', '', null, true, false, 230),
  ('brunch', 'coffee', '카푸치노',
   '',
   '6,000원', '', null, true, false, 240),
  ('brunch', 'coffee', '카페모카',
   '',
   '6,500원', '', null, true, false, 250),
  ('brunch', 'coffee', '바닐라 라떼',
   '',
   '6,500원', '', null, true, false, 260),
  ('brunch', 'coffee', '카라멜 라떼',
   '',
   '6,500원', '', null, true, false, 270),
  ('brunch', 'coffee', '돌체 라떼',
   '',
   '6,500원', '', null, true, false, 280),
  ('brunch', 'coffee', '아인슈페너',
   '',
   '7,000원', 'SIGNATURE', '/images/drink-einspanner.jpg', true, false, 290),
  ('brunch', 'coffee', '메종 크림라떼',
   '',
   '7,500원', 'SIGNATURE', '/images/drink-cream-latte.jpg', true, false, 300),
  ('brunch', 'coffee', '아포카토',
   '',
   '7,500원', '', null, true, false, 310),
  ('brunch', 'coffee', '아이스크림 라떼',
   '',
   '7,500원', '', null, true, false, 320),
  ('brunch', 'coffee', '디카페인 변경',
   '메종 커피 디카페인 변경 옵션',
   '+500원', '', null, true, false, 330),
  ('brunch', 'coffee', '드립 커피',
   '',
   '6,000원', '핸드드립', null, true, false, 340),
  ('brunch', 'coffee', '카페 오레',
   '',
   '7,000원', '핸드드립', null, true, false, 350),
  ('brunch', 'coffee', '바닐라 오레',
   '',
   '7,000원', '핸드드립', null, true, false, 360),
  ('brunch', 'coffee', '카라멜 오레',
   '',
   '7,000원', '핸드드립', null, true, false, 370),
  ('brunch', 'coffee', '콜드 브루',
   '',
   '6,000원', '콜드브루', null, true, false, 380),
  ('brunch', 'coffee', '초코라떼',
   '',
   '7,000원', '', null, true, false, 390),
  ('brunch', 'coffee', '진짜 아이스티 (복숭아)',
   '',
   '7,000원', 'BEST', null, true, false, 400),
  ('brunch', 'coffee', '착즙 오렌지 주스',
   '',
   '7,000원', '', null, true, false, 410),
  ('brunch', 'coffee', '제주말차 라떼',
   '',
   '7,000원', '', '/images/drink-matcha.jpg', true, false, 420),
  ('brunch', 'coffee', '제주말차 딸기 라떼',
   '',
   '8,000원', 'NEW', '/images/drink-matcha-strawberry.jpg', true, false, 430),
  ('brunch', 'coffee', '딸기 라떼 / 딸기 에이드',
   '',
   '7,000원', 'BEST', null, true, false, 440),
  ('brunch', 'coffee', '레몬차 / 레몬 에이드',
   '',
   '7,000원', '', null, true, false, 450),
  ('brunch', 'coffee', '자몽차 / 자몽 에이드',
   '',
   '7,000원', '', null, true, false, 460),
  ('brunch', 'coffee', '생강차 / 생강라떼 / 생강 에이드',
   '',
   '7,000원', '', null, true, false, 470),
  ('brunch', 'coffee', '매실차 / 매실 에이드',
   '',
   '7,000원', '', null, true, false, 480),
  ('brunch', 'coffee', '쑥차',
   '',
   '7,000원', '', '/images/drink-mugwort.jpg', true, false, 490),
  ('brunch', 'coffee', '우유',
   '',
   '2,000원', '티백 & 어린이', null, true, false, 500),
  ('brunch', 'coffee', '뽀로로주스 (밀크 / 딸기 / 사과)',
   '',
   '2,000원', '티백 & 어린이', null, true, false, 510),
  ('brunch', 'coffee', '루이보스 / 페퍼민트 / 캐모마일',
   '',
   '4,000원', '티백', null, true, false, 520),
  ('brunch', 'coffee', '녹차 / 히비스커스 차',
   '',
   '4,000원', '티백', null, true, false, 530),
  ('brunch', 'coffee', '오렌지 레몬 그라스',
   '',
   '4,000원', '티백', null, true, false, 540),
  ('brunch', 'coffee', '도라지 차',
   '',
   '4,000원', '티백', null, true, false, 550),
  ('brunch', 'coffee', '콤부차 (샤인머스켓 / 레몬 / 피치)',
   '',
   '4,000원', '티백', null, true, false, 560),
  ('brunch', 'coffee', '코코아',
   '',
   '5,000원', '', null, true, false, 570),
  ('drawing', 'healing', '캔버스 아크릴 드로잉',
   '다양한 주제로 나만의 그림을 그려보는 캔버스 아크릴 드로잉 체험 · 정사각 판넬 (소) 28,000원 / (중) 30,000원 / (대)·원형 38,000원 / (특대) 43,000원',
   '28,000원~', '', '/images/drawing-canvas-work.jpg', true, false, 110),
  ('drawing', 'healing', '백드롭 페인팅',
   '아크릴과 미디엄, 팔레트 나이프로 완성하는 나만의 감성 작품 · 정사각 판넬 (소) 30,000원 / (중) 33,000원 / (대) 38,000원 / (대)·원형 45,000원 / (특대) 49,000원',
   '30,000원~', '', '/images/drawing-texture-art.jpg', true, false, 120),
  ('drawing', 'healing', '대형 도안 채색',
   '다양한 대형 도안을 함께 채색하는 체험 · 도안 채색 기본 25,000원 / 대형 29,000원',
   '25,000원~', '', '/images/drawing-gallery-easels.jpg', true, false, 130),
  ('drawing', 'healing', '베어브릭 아트토이 드로잉',
   '나만의 취향으로 꾸미는 베어브릭 아트토이 드로잉 · 기본 32,000원 / 대형 44,000원 · 1인 1작업, 단계별 진행으로 키즈·키덜트·초보자도 가능',
   '32,000원~', '', '/images/drawing-bear-painting.jpg', true, false, 140),
  ('drawing', 'healing', '벌룬독 아트토이 드로잉',
   '나만의 취향과 패턴으로 꾸미는 신상 벌룬독 아트토이 드로잉 · 1인 1작업',
   '38,000원', '신상', '/images/drawing-balloon-dog.jpg', true, false, 145),
  ('drawing', 'healing', '오일 파스텔 드로잉',
   '부드러운 오일파스텔로 그리는 나만의 감성 일러스트 · 소 30,000원 / 대 35,000원',
   '30,000원~', '', '/images/drawing-starry-night.jpg', true, false, 150),
  ('drawing', 'healing', '미니 드로잉',
   '작은 크기에 담는 소중한 그림 한 컷',
   '5,000원', '', '/images/drawing-mini-art.jpg', true, false, 160),
  ('drawing', 'oneday', '테라리움 클래스',
   '원형 테라리움 정원 만들기 · 리뷰 시 피규어 서비스',
   '가격 문의', '자연 클래스', '/images/drawing-nature-class.jpg', true, false, 170),
  ('drawing', 'oneday', '발포세라믹 클래스',
   '천연 광물 소재로 만드는 안심 업사이클링 아트 · 리본/트레이 추가 체험 가능',
   '가격 문의', '자연 클래스', null, true, false, 180),
  ('drawing', 'oneday', '액션! 추상 백드롭 페인팅',
   '에너지를 발산하며 만드는 역동적인 추상 예술',
   '', '예약 필수', null, true, false, 190),
  ('drawing', 'oneday', '아로마 캔들 아트',
   '향기와 아름다움을 동시에 담은 캔들 만들기',
   '', '예약 필수', null, true, false, 200),
  ('drawing', 'special', '취미반 (30호 특대형 드로잉)',
   '다양한 재료와 색으로 나만의 작품을 그려보세요 · 회화 기초, 다양한 재료 & 기법, 자유로운 작업',
   '월 4회 120,000원 / 월 8회 220,000원 / 월 12회 300,000원', '', '/images/drawing-class-window.jpg', true, false, 210),
  ('drawing', 'special', '아트티콘 (선불권)',
   '10만원권 100,000원 (+5,000포인트) / 20만원권 200,000원 (+15,000포인트) / 30만원권 300,000원 (+25,000포인트) · 구입 당일부터 사용 가능',
   '100,000원 ~ 300,000원', '', null, true, false, 220),
  ('drawing', 'special', '초등 방과후 창작 놀이터',
   '초등학생 전용 1시간 체험권. 아트티콘 구매 후 사용하며, 기존 체험 대비 30% 할인, 시간 연장 시 50% 추가 할인이 적용됩니다.',
   '', '', '/images/drawing-kids-art.jpg', true, false, 230),
  ('drawing', 'special', '취미 드로잉 프로젝트',
   '완성까지 회차 제한 없이 여유롭게 이어가는 장기 프로젝트. 30호 특대형 캔버스 아크릴 드로잉과 대형 프린트 스케치, 옵션 티칭·대리 제작(별도 상담)을 제공합니다.',
   '', '', null, true, false, 240),
  ('drawing', 'special', '단체 체험 · 비전 드로잉',
   '학교·기관·모임·워크숍을 위한 맞춤 단체 체험 · 브런치와 드로잉 연계 가능 · 카페 앞 전용 무료 주차장 · 견적서 발급 가능',
   '단체 문의', '단체 문의', '/images/group-portrait-class.jpg', true, false, 250),
  ('promotion', 'exhibition', '메종디아트 드로잉 작품전 — 12월 기획전',
   '2026년 한 해를 마무리하며, 메종디아트의 드로잉 작품들을 만나실 수 있습니다 · 그림으로 채워진 공간에서 잠시 쉬어가 보세요 · 직접 체험할 수 있는 다양한 장르의 드로잉 작품도 함께 즐겨 보세요.',
   '', '12월 무료전시', '/images/exhibit-poster-2026-12.jpg', true, false, 10),
  ('promotion', 'event', '브런치·음료 주문 시 미니드로잉 무료 체험',
   '브런치 or 음료 주문 시 1메뉴당 미니드로잉 무료체험 · 맛있는 브런치와 함께 나만의 작은 그림을 그려보세요.',
   '', '이벤트', '/images/event-mini-drawing.jpg', true, false, 10),
  ('promotion', 'event', '네이버 영수증 리뷰 — 미니 드로잉 무료 체험',
   '1만원 이상 영수증 참여 가능 · 1리뷰당 1장 · 비공개 리뷰 제외 · 미취학 아동은 체험존 안에서 이용',
   '', '리뷰 이벤트', '/images/event-review-mini-drawing.jpg', true, false, 20),
  ('promotion', 'event', '네이버 영수증 리뷰 — 갓구운 브리오슈 빵 증정',
   '브런치 메뉴(음료 포함)를 즐기고 네이버 영수증 리뷰를 작성해 직원에게 보여주면 즉시 증정',
   '', '리뷰 이벤트', '/images/event-review-brioche.jpg', true, false, 30),
  ('promotion', 'event', '네이버 영수증 리뷰 — 완두콩 키링 증정',
   '사진 3장, 글 3줄 이상 첨부 후 네이버 영수증 리뷰 작성',
   '', '리뷰 이벤트', '/images/event-review-keyring.jpg', true, false, 40),
  ('promotion', 'event', '물꽃이 베고니아 5,000원',
   '작은 잎사귀에 담긴 특별한 매력 · 물만 갈아주면 쑥쑥 자라요',
   '', '식물', '/images/event-begonia.jpg', true, false, 50),
  ('promotion', 'event', '겨울 한정 메뉴 — 눈사람 피자 16,000원',
   '귀여운 눈사람과 함께하는 행복한 겨울 브런치',
   '', '겨울 한정', '/images/event-snowman-pizza.jpg', true, false, 60)
) as v(category, group_key, title, description, price_text, tag, image_url, is_visible, is_sample, sort_order)
where not exists (select 1 from public.menu_items);

-- 이미 예전 72개 시드가 들어 있는 Supabase 프로젝트에도 전시·이벤트 7개를 한 번 채워 넣습니다.
-- (전시·이벤트 행이 하나도 없을 때만 입력되므로 여러 번 실행해도 중복되지 않습니다.)
insert into public.menu_items
  (category, group_key, title, description, price_text, tag, image_url, is_visible, is_sample, sort_order)
select v.category, v.group_key, v.title, v.description, v.price_text, v.tag, v.image_url, v.is_visible, v.is_sample, v.sort_order
from (values
  ('promotion', 'exhibition', '메종디아트 드로잉 작품전 — 12월 기획전',
   '2026년 한 해를 마무리하며, 메종디아트의 드로잉 작품들을 만나실 수 있습니다 · 그림으로 채워진 공간에서 잠시 쉬어가 보세요 · 직접 체험할 수 있는 다양한 장르의 드로잉 작품도 함께 즐겨 보세요.',
   '', '12월 무료전시', '/images/exhibit-poster-2026-12.jpg', true, false, 10),
  ('promotion', 'event', '브런치·음료 주문 시 미니드로잉 무료 체험',
   '브런치 or 음료 주문 시 1메뉴당 미니드로잉 무료체험 · 맛있는 브런치와 함께 나만의 작은 그림을 그려보세요.',
   '', '이벤트', '/images/event-mini-drawing.jpg', true, false, 10),
  ('promotion', 'event', '네이버 영수증 리뷰 — 미니 드로잉 무료 체험',
   '1만원 이상 영수증 참여 가능 · 1리뷰당 1장 · 비공개 리뷰 제외 · 미취학 아동은 체험존 안에서 이용',
   '', '리뷰 이벤트', '/images/event-review-mini-drawing.jpg', true, false, 20),
  ('promotion', 'event', '네이버 영수증 리뷰 — 갓구운 브리오슈 빵 증정',
   '브런치 메뉴(음료 포함)를 즐기고 네이버 영수증 리뷰를 작성해 직원에게 보여주면 즉시 증정',
   '', '리뷰 이벤트', '/images/event-review-brioche.jpg', true, false, 30),
  ('promotion', 'event', '네이버 영수증 리뷰 — 완두콩 키링 증정',
   '사진 3장, 글 3줄 이상 첨부 후 네이버 영수증 리뷰 작성',
   '', '리뷰 이벤트', '/images/event-review-keyring.jpg', true, false, 40),
  ('promotion', 'event', '물꽃이 베고니아 5,000원',
   '작은 잎사귀에 담긴 특별한 매력 · 물만 갈아주면 쑥쑥 자라요',
   '', '식물', '/images/event-begonia.jpg', true, false, 50),
  ('promotion', 'event', '겨울 한정 메뉴 — 눈사람 피자 16,000원',
   '귀여운 눈사람과 함께하는 행복한 겨울 브런치',
   '', '겨울 한정', '/images/event-snowman-pizza.jpg', true, false, 60)
) as v(category, group_key, title, description, price_text, tag, image_url, is_visible, is_sample, sort_order)
where not exists (select 1 from public.menu_items where category = 'promotion');

-- ═══════════════════════════════════════════════════════════════════
--  (선택) 메뉴 사진용 Storage 버킷 & 정책
--  · 먼저 대시보드 → Storage → New bucket → 이름 'menu-images', Public bucket 켜기 로
--    버킷을 만든 뒤, 아래 SQL을 별도로 실행하세요.
--  · Supabase 버전에 따라 storage.objects 정책은 대시보드(Storage → Policies)에서
--    만드는 것이 안전합니다. 정책이 필요 없다면 아래 주석을 그대로 두세요.
-- ═══════════════════════════════════════════════════════════════════
/*
insert into storage.buckets (id, name, public)
values ('menu-images', 'menu-images', true)
on conflict (id) do nothing;

create policy "menu-images: public read"
  on storage.objects for select
  to anon, authenticated
  using (bucket_id = 'menu-images');

create policy "menu-images: owner upload"
  on storage.objects for insert
  to authenticated
  with check (bucket_id = 'menu-images' and (auth.jwt() ->> 'email') = 'OWNER_EMAIL@example.com');

create policy "menu-images: owner update"
  on storage.objects for update
  to authenticated
  using (bucket_id = 'menu-images' and (auth.jwt() ->> 'email') = 'OWNER_EMAIL@example.com')
  with check (bucket_id = 'menu-images' and (auth.jwt() ->> 'email') = 'OWNER_EMAIL@example.com');

create policy "menu-images: owner delete"
  on storage.objects for delete
  to authenticated
  using (bucket_id = 'menu-images' and (auth.jwt() ->> 'email') = 'OWNER_EMAIL@example.com');
*/

-- ═══════════════════════════════════════════════════════════════════
--  5) 확인용 (선택)
-- ═══════════════════════════════════════════════════════════════════
-- select category, group_key, count(*) as n from public.menu_items group by 1, 2 order by 1, 2;
-- → brunch: plate 3 / rice 5 / pizza 6 / pasta 3 / dessert 4 / coffee 36, drawing: healing 7 / oneday 4 / special 5,
--    promotion: exhibition 1 / event 6 — 합계 80행이면 정상.
