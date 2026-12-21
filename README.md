# 메종디아트카페 (MAISON D'ART) 웹사이트 — 무료 티어 배포 가이드

부산 기장 **메종디아트카페** 확장이전 버전의 리뉴얼 사이트를 **Vercel + Supabase 무료 티어(Free)** 만으로 배포·운영하기 위한 가이드입니다.
프로토타입(`mini-apps/maison-de-art-prototype/index.html`)의 화면 구성·문구·색·관리자 기능(메뉴 추가·수정·숨김·삭제)을 그대로 옮긴 **Next.js 14(App Router) + TypeScript + Tailwind CSS + Supabase** 프로젝트가 이 폴더(`maison-de-art-web/`)에 들어 있습니다. 아래 가이드대로 Supabase와 Vercel에 연결하면 무료 티어만으로 바로 배포할 수 있습니다.

---

## 0. 이 폴더의 파일

| 파일 / 폴더 | 설명 |
|---|---|
| `supabase-schema.sql` | Supabase SQL Editor에 붙여넣어 실행하는 스키마 (테이블·RLS·초기 데이터 16건) |
| `README.md` | 이 문서 — 배포·운영·보안 가이드 |
| `package.json` · `next.config.mjs` · `tailwind.config.ts` · `tsconfig.json` · `postcss.config.mjs` | Next.js 14(App Router) + TypeScript + Tailwind CSS 프로젝트 설정 |
| `.env.example` | 환경변수 예시 (Supabase 필수 · Gemini 선택) |
| `src/app/layout.tsx` · `globals.css` · `icon.svg` | 루트 레이아웃(Pretendard·Hahmlet CDN·메타데이터) · Pickle-inspired V3 디자인 토큰(크림·초록·다크 카드)/다크 모드 · 파비콘 |
| `src/app/page.tsx` · `src/components/HomeClient.tsx` · `HeroArt.tsx` · `Icon.tsx` | 공개 홈페이지 V3 (서버에서 Supabase 조회 → 풀블리드 히어로·지금 진행 중 스트립·사진 벤토 갤러리·브런치/드로잉 탭·전시 아카이브·단체 체험 문의·FAQ·복사/문자/전화/예약 연결) |
| `src/app/admin/page.tsx` · `src/components/AdminClient.tsx` · `MenuEditorSheet.tsx` · `SettingsPanel.tsx` · `AiAssistantPanel.tsx` | 사장님 관리자 (매직링크 로그인 · 메뉴 CRUD · 사이트 정보 · AI 운영 도우미) |
| `src/app/api/agent/route.ts` | AI 운영 도우미 서버 라우트 (선택 · 무료 Gemini API, `GEMINI_API_KEY` / 선택 `GROQ_API_KEY`) |
| `src/lib/supabase.ts` · `types.ts` · `seed.ts` · `format.ts` · `clipboard.ts` | Supabase 클라이언트(미설정 시 시드 폴백) · 타입 · 시드 79건(브런치 57 · 드로잉 15 · 전시·이벤트 7) + 갤러리·이미지 상수 · 유틸 |
| `public/images/` | Google Drive 실제 매장·메뉴·드로잉·전시·단체 사진 58장(웹용 최적화 JPG) |
| `../mini-apps/maison-de-art-prototype/index.html` | 리뉴얼 시안 프로토타입 (Pickle 미니앱, `localStorage` 데모용) |

> **프로토타입과 실제 사이트의 차이**
> 프로토타입은 브라우저 `localStorage`(키 `mda_seeded`, `mda_ids`, `mda_item_{id}`)에 메뉴를 저장하는 **1차 시안**입니다.
> 실제 사이트는 같은 항목을 Supabase `menu_items` 테이블에 저장하고, 사장님이 매직링크 로그인으로 들어오는 `/admin` 화면에서 관리합니다.

---

## 1. 확정된 사이트 정보 (모든 화면의 기준)

| 항목 | 내용 |
|---|---|
| 브랜드 | **메종디아트카페 (MAISON D'ART)** — 확장이전 버전 |
| 주소 | **부산광역시 기장군 일광읍 기장대로 1047-7 메종디아트카페** |
| 운영 시간 | 평일 09:30~17:00 · 주말 10:00~17:00 · 드로잉 예약 마감 17:00 |
| 휴무 | **매주 화요일** |
| 주차 | 카페 앞 전용 무료 주차장 |
| 히어로 | "넓은 전경 속에서 즐기는 브런치와 드로잉" — **넓은 전경의 브런치 카페** 분위기 |
| 카테고리 | **[브런치 카페]** / **[드로잉 & 힐링아트]** 명확히 분리 |
| 드로잉 안내 | 1인 1체험 · 2시간 기준 · 네이버 예약제 · 예약 마감 17:00 |
| 드로잉 프로그램 | 힐링아트 체험 5종 / 원데이 클래스 4종(예약 필수) / 스페셜 3종 — 기존 `maisondeartcafe.vercel.app` 공개 내용 기준 |
| 브런치 메뉴 | 매장 메뉴판 사진에서 옮긴 **실제 메뉴 57개**(플레이트 3 · 라이스·포케 5 · 샌드위치·피자 6 · 파스타 3 · 디저트 4 · 커피·음료 36). 사진에 가격이 없는 항목은 비워 두어 화면에 '가격 미정' 표시 |

---

## 2. 아키텍처 — 100% 무료 티어 구성

```
[방문자] ──▶ Vercel (정적 페이지 / Next.js, HTTPS·CDN 무료)
                │   anon key + RLS: 노출 ON(is_visible = true) 메뉴만 조회
                ▼
           Supabase (Postgres · Auth · Storage)  ← 무료 플랜
                ▲
[사장님] ──▶ /admin (매직링크 로그인)
                │   authenticated + RLS: OWNER_EMAIL 계정만 추가·수정·숨김·삭제
```

* **서버 코드가 따로 필요 없습니다.** 사이트는 Supabase에 직접 읽고 씁니다. 접근 통제는 전적으로 Supabase **RLS(Row Level Security)** 가 담당하므로, 브라우저에 들어가는 `anon` 키는 공개되어도 안전합니다. (선택 기능인 **AI 운영 도우미**만 Vercel 서버리스 라우트 `src/app/api/agent/route.ts` 를 사용하며, `GEMINI_API_KEY` · `GROQ_API_KEY` 는 서버에서만 읽습니다.)
* **Vercel Hobby(무료)** — GitHub 저장소를 연결하면 `git push` 한 번으로 배포, `*.vercel.app` 도메인과 HTTPS 자동 제공.
* **Supabase Free(무료)** — Postgres DB, 이메일 로그인(Auth), 파일 저장(Storage)을 무료 한도 안에서 사용. 이 사이트의 데이터(메뉴 16행 + 설정 1행 + 사진 몇 장)는 무료 한도 대비 매우 작습니다.
* 도메인(`.com` 등)을 연결하는 비용만 별도이며, 무료 도메인(`maison-de-art.vercel.app`)만으로도 운영할 수 있습니다.

> 무료 한도(대역폭·DB 용량·Storage 용량 등)와 약관은 시점에 따라 바뀝니다. 배포 전 각 서비스의 공식 Free/요금 페이지를 한 번 확인하되, 이 사이트 규모(메뉴 텍스트 + 소량의 사진)에서는 무료 한도가 넉넉합니다.

---

## 3. 1단계 — Supabase 설정 (약 10분)

### 3-1. 프로젝트 만들기
1. <https://supabase.com> 에서 로그인(무료) → **New project**
2. 이름 `maison-de-art`, Region은 **Northeast Asia (Tokyo)** 또는 **Seoul** 중 가까운 곳, Database Password는 따로 보관.
3. 프로젝트가 준비될 때까지 기다립니다(1~2분).

### 3-2. 스키마 적용
1. 왼쪽 메뉴 **SQL Editor → New query**
2. `supabase-schema.sql` 전체를 붙여넣기
3. 파일 안의 `OWNER_EMAIL@example.com` 을 **사장님 이메일**로 모두 바꾸기 (예: `owner@maisondartcafe.kr`) — `menu_items`·`site_settings` 정책에 여러 번 나옵니다.
4. **Run** → "Success" 확인.
5. **Table Editor** 에서 `menu_items` 를 열어 79행(브런치 57 · 드로잉 15 · 전시·이벤트 7), `site_settings` 1행이 보이면 정상입니다. (예전 16행 시드가 들어 있던 프로젝트라면 `delete from public.menu_items;` 후 seed 부분을 다시 실행)

### 3-3. 관리자 로그인(Auth) 설정
1. **Authentication → Providers → Email** 이 켜져 있는지 확인합니다. (기본 켜짐)
2. **Authentication → URL Configuration**
   * *Site URL*: 실제 사이트 주소 (예: `https://maison-de-art.vercel.app`)
   * *Redirect URLs*: `https://maison-de-art.vercel.app/admin`, 로컬 테스트용 `http://localhost:3000/admin` 추가
3. **Authentication → Users → Add user → Create new user** 로 사장님 이메일을 미리 등록합니다(비밀번호는 아무 값이나 길게, 실제로는 매직링크만 사용). 이메일 확인이 필요하면 Confirm 처리.
   * 또는 `/admin` 화면에서 매직링크(`signInWithOtp`)를 요청해 받은 메일로 로그인해도 됩니다. 처음 한 번은 *Users* 에 해당 이메일이 등록되어 있어야 합니다.
4. (권장) **Authentication → Settings** 에서 가입(Sign up) 비활성화, 매직링크 만료 시간 등은 기본값 사용.

### 3-4. API 키 확인
**Project Settings → API** 에서:
* **Project URL** → `NEXT_PUBLIC_SUPABASE_URL`
* **anon public** 키 → `NEXT_PUBLIC_SUPABASE_ANON_KEY` (브라우저에 들어가도 되는 키 — RLS가 지켜 줌)
* **service_role** 키 → **절대 브라우저·Vercel의 `NEXT_PUBLIC_*` 환경변수·GitHub 저장소에 넣지 마세요.** 이 사이트는 service_role 키가 필요 없습니다.

### 3-5. (선택) 메뉴 사진 저장소
메뉴 사진을 올리고 싶다면 **Storage → New bucket** → 이름 `menu-images`, **Public bucket** 켜기.
그다음 `supabase-schema.sql` 맨 아래 주석 처리된 Storage 정책을 복사해 별도 쿼리로 Run 하거나, **Storage → Policies** 에서 같은 내용(읽기는 누구나, 업로드/수정/삭제는 `auth.jwt() ->> 'email' = 'OWNER_EMAIL'`)의 정책을 만듭니다. 업로드한 파일의 공개 URL을 `menu_items.image_url` 에 넣으면 됩니다.

---

## 4. 2단계 — 사이트 실행 & Vercel 배포

`maison-de-art-web/` 폴더가 곧 배포할 Next.js 프로젝트입니다. 별도로 `create-next-app`을 실행할 필요 없이 이 폴더를 그대로 설치·실행하면 됩니다.

### 4-1. 프로젝트 파일 구조
```
maison-de-art-web/
├── .env.example
├── .gitignore
├── next.config.mjs
├── package.json
├── postcss.config.mjs
├── tailwind.config.ts
├── tsconfig.json
├── supabase-schema.sql
├── README.md
└── src/
    ├── app/
    │   ├── globals.css              # Pickle V3 디자인 토큰(크림·초록·다크 카드) · 사진 배경/벤토 · 스위치/시트/토스트
    │   ├── icon.svg                 # 파비콘
    │   ├── layout.tsx               # <html lang="ko"> · Pretendard CDN · 메타데이터 · viewport
    │   ├── page.tsx                 # 홈 (서버: Supabase 조회 + 60초 ISR + 시드 폴백)
    │   ├── admin/page.tsx           # 관리자 (/admin)
    │   └── api/agent/route.ts       # AI 운영 도우미 (선택 · Gemini API / 보조 Groq API)
    ├── components/
    │   ├── HomeClient.tsx           # V3 히어로 · 하이라이트 스트립 · 공간 갤러리 · 메뉴/체험 탭 · 전시·단체·FAQ·푸터
    │   ├── HeroArt.tsx              # 파노라마 창 일러스트 SVG
    │   ├── Icon.tsx                 # 인라인 SVG 아이콘 세트
    │   ├── AdminClient.tsx          # 매직링크 로그인 · 메뉴 CRUD · 탭(메뉴/사이트 정보/AI)
    │   ├── MenuEditorSheet.tsx      # 하단 시트 편집기 (추가·수정)
    │   ├── SettingsPanel.tsx        # site_settings 편집
    │   └── AiAssistantPanel.tsx     # AI 운영 도우미 패널
    └── lib/
        ├── supabase.ts              # 공용 Supabase 클라이언트 (anon 키 + RLS 전용)
        ├── types.ts                 # MenuItem · SiteSettings 등 타입
        ├── seed.ts                  # SQL 시드와 동일한 79개 항목 · 갤러리·이미지 상수 · 기본 설정 · 그룹 상수
        ├── format.ts                # 표시 형식 · 오류 메시지 한국어 변환
        └── clipboard.ts             # 주소 복사(execCommand → clipboard → 선택 폴백)
```

### 4-2. 로컬에서 실행하기
```bash
cd maison-de-art-web
cp .env.example .env.local     # 값을 채우기 전에도 시드 데이터로 미리보기 가능
npm install
npm run dev                    # http://localhost:3000 · 관리자 http://localhost:3000/admin
```
* `.env.local`에 Supabase 값이 없어도 홈페이지는 `src/lib/seed.ts`의 시드 79개 항목(브런치 57 + 드로잉 15 + 전시·이벤트 7)과 `public/images/` 실제 사진으로 그대로 미리보기가 됩니다.
* `/admin`은 Supabase 환경변수가 없으면 설정 안내 화면을 보여 줍니다.
* `npm run typecheck`(TypeScript 검사) · `npm run build`(프로덕션 빌드) · `npm start`(빌드 결과 실행)로 검증할 수 있습니다.

### 4-3. 환경변수
`.env.local`(로컬) 및 **Vercel → Project → Settings → Environment Variables**(배포):

| 변수 | 필수 | 설명 |
|---|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | 필수 | Supabase Project URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | 필수 | anon public 키 (RLS가 보호) |
| `NEXT_PUBLIC_OWNER_EMAIL` | 선택 | 관리자 화면에 안내로만 표시하는 사장님 이메일 (실제 차단은 RLS) |
| `GEMINI_API_KEY` | 선택 | AI 운영 도우미용 무료 Gemini API 키 — 서버 라우트(`/api/agent`)에서만 사용, 브라우저 비노출 |
| `GEMINI_MODEL` | 선택 | 사용할 Gemini 모델 (기본 `gemini-3.5-flash-lite`) |
| `GROQ_API_KEY` | 선택 | Groq API 키 — `provider: 'groq'` 요청이나 리뷰 요약 모드에서 사용, 없으면 Gemini로 자동 대체 |
| `GROQ_MODEL` | 선택 | 사용할 Groq 모델 (기본 `qwen/qwen3.8-27b`) |
| `OPENROUTER_API_KEY` | 선택 | OpenRouter API 키 — `provider: 'openrouter'` 요청(또는 Gemini·Groq 키가 없을 때 자동 대체)으로 무료 모델 사용, 서버 라우트에서만 읽음 |
| `OPENROUTER_MODEL` | 선택 | OpenRouter 기본 자동 모델 (기본 `openrouter/free`). 요청에서 `model` 로 `openrouter/free` · `nvidia/nemotron-3.5-super-vl:free`(비전·디자인 검수) · `nvidia/nemotron-3.5-lightning:free`(빠른 텍스트) 선택 가능 |

* `NEXT_PUBLIC_` 접두사가 붙은 값은 브라우저에 노출됩니다. **anon 키만** 넣습니다.
* **`SUPABASE_SERVICE_ROLE_KEY`는 어디에도 넣지 마세요.** 이 사이트는 사용하지 않습니다.
* 환경변수를 바꾼 뒤에는 개발 서버 재시작 / Vercel은 **Redeploy**가 필요합니다.

### 4-4. 구현 요약 (프로토타입 기능 ↔ 실제 코드)

| 화면·기능 | 코드 위치 | 동작 |
|---|---|---|
| 디자인 토큰·다크 모드 | `src/app/globals.css`, `tailwind.config.ts` | Pickle V3 팔레트 — 크림 `#F7F1E7`·초록 `#3F6B52`·잉크 `#111111`·다크 카드 `#1D1D1F`/`#0B0B0C`, `prefers-color-scheme: dark` 자동 전환, 관리자(/admin) 토큰도 같은 팔레트로 연결 |
| 루트 레이아웃·폰트 | `src/app/layout.tsx` | `<html lang="ko">`, Pretendard(본문) + Hahmlet(MAISON D'ART 워드마크) CDN, 메타데이터·viewport(theme-color) |
| 홈페이지 데이터 조회 | `src/app/page.tsx` | Supabase `menu_items`(`is_visible = true`) + `site_settings` 조회, 60초 ISR(`revalidate = 60`), 실패·미설정 시 시드 79건 폴백 |
| 홈페이지 UI (V3) | `src/components/HomeClient.tsx`, `Icon.tsx` | 풀블리드 `store-hero-interior.jpg` 히어로(크림 베일·하단 32~52px 라운드·블랙 pill CTA), 하단 하이라이트 스트립(전시 1 + 이벤트 2, 사진 배경 카드 → `#ev-*` 이동), 사진 배경 인트로·이모지/사진 마퀴·매장 사진 8컷 벤토 갤러리, 브런치(추천·전체·6분류 칩, 사진 카드/이미지 행)·드로잉 다크 패널(사진 헤더·#1D1D1F 카드), 전시·이벤트 아카이브, 풀블랙 단체 체험(사진·문의 문구 생성 → `sms:050713815672?&body=…`·`tel:0507-1381-5672`·네이버 예약), 오시는 길(네이버지도·카카오맵·복사), 6항목 FAQ 아코디언, 초록/크림 푸터 CTA, 스크롤 리빌(prefers-reduced-motion 존중) |
| 관리자 로그인 | `src/components/AdminClient.tsx` | `supabase.auth.signInWithOtp` 매직링크, `getUser()` + `onAuthStateChange` 세션 감지, 로그아웃 |
| 메뉴 CRUD | `src/components/AdminClient.tsx`, `MenuEditorSheet.tsx` | 추가·수정·노출 ON/OFF 토글·삭제(2단계 인라인 확인), 카테고리 필터, 하단 시트 편집기, `sort_order` 자동/직접 지정, 수정 저장 시 `is_sample = false` |
| 사이트 정보 편집 | `src/components/SettingsPanel.tsx` | `site_settings` 1번 행(`brand_name`·`address`·`hours_*`·`closed_day`·`parking`·`drawing_note`·`naver_booking_url`·`contact_phone`) 수정 |
| AI 운영 도우미 | `src/components/AiAssistantPanel.tsx`, `src/app/api/agent/route.ts` | 메뉴 설명 / 영어 번역 / 공지 문구 초안 생성(기본 Gemini `gemini-3.5-flash-lite`), `GROQ_API_KEY` 가 있으면 `provider: 'groq'` 또는 `review_summary` 모드로 Groq(`qwen/qwen3.8-27b`), `OPENROUTER_API_KEY` 가 있으면 `provider: 'openrouter'`(또는 키가 없을 때 자동 대체)로 무료 OpenRouter(`openrouter/free` · `nvidia/nemotron-3.5-super-vl:free` 비전 · `nvidia/nemotron-3.5-lightning:free` 빠른 텍스트) 사용. 결과 복사·새 메뉴에 넣기. 키 미설정 시 안내 메시지 |
| Supabase 클라이언트 | `src/lib/supabase.ts` | 환경변수 없으면 `null`로 안전하게 동작(`isSupabaseConfigured`) |
| 시드·그룹·갤러리 상수 | `src/lib/seed.ts`, `src/lib/types.ts` | SQL 시드 79건·기본 설정과 동일, 그룹 키·표기 순서, 매장·메뉴판·드로잉·전시·이벤트·단체 사진 목록 |
| 보조 유틸 | `src/lib/format.ts`, `src/lib/clipboard.ts` | 오류 메시지 한국어 변환, 주소 복사 폴백 |

* 그룹 키와 화면 표기:
  * `brunch`: `plate`=브런치 플레이트, `dessert`=시즌 디저트, `coffee`=스페셜티 커피 · 음료
  * `drawing`: `healing`=힐링아트 체험, `oneday`=원데이 클래스, `special`=스페셜 프로그램
* `is_sample = true` 인 항목은 제목에 `(예시 · 수정 가능)` 이 들어 있고, 브런치 패널에 예시 안내 배너가 표시됩니다. 관리자에서 실제 내용으로 고쳐 저장하면 `is_sample = false` 가 되어 예시 표시가 사라집니다.
* 저장·토글·삭제 시 `select('id')` 로 반환 행을 확인하므로, RLS에 막혀 조용히 0행만 바뀌는 경우에도 관리자 화면에 오류가 표시됩니다.
* 홈페이지의 `주소 복사` 는 동기 `document.execCommand('copy')` → 실패 시 `navigator.clipboard.writeText` → 최후에는 주소 텍스트를 선택해 직접 복사하도록 안내합니다.

### 4-5. AI 운영 도우미 (선택 · 무료)
1. <https://aistudio.google.com/apikey> 에서 무료 Gemini API 키를 발급받습니다.
2. `.env.local`(로컬) 또는 Vercel 환경변수에 `GEMINI_API_KEY` 를 넣습니다. (모델을 바꾸려면 `GEMINI_MODEL`, 기본 `gemini-3.5-flash-lite` — `gemini-2.5-flash` 는 신규 사용자에게 404를 반환하므로 사용하지 않습니다.)
   * (선택) <https://console.groq.com/keys> 에서 무료 Groq API 키를 받아 `GROQ_API_KEY` 도 넣으면 `provider: 'groq'` 또는 `review_summary` 모드에서 `qwen/qwen3.8-27b` 을 사용합니다. Groq 키가 없으면 자동으로 Gemini로 대체됩니다.
   * (선택) <https://openrouter.ai/keys> 에서 무료 OpenRouter API 키를 받아 `OPENROUTER_API_KEY` 도 넣으면 `provider: 'openrouter'` 로 무료 모델을 사용합니다. 기본 `openrouter/free`(자동 라우팅), `nvidia/nemotron-3.5-super-vl:free`(비전·디자인 검수), `nvidia/nemotron-3.5-lightning:free`(빠른 텍스트 — 공지·리뷰 요약 자동 선택). OpenRouter 키가 없으면 Gemini·Groq로 자동 대체됩니다.
3. `/admin` → **AI 운영 도우미** 탭에서 모드를 고르고 내용을 입력 → **AI로 생성하기**.
   * **메뉴 설명**: 메뉴 이름 + 재료·특징 메모 → 1~2문장 소개
   * **영어 번역**: 한국어 메뉴 이름·설명 → 영어 메뉴명·설명
   * **공지 문구**: 전할 내용 → 카페 공지·SNS 문구
4. 결과는 **복사**하거나 **새 메뉴에 이 내용 넣기**로 편집 시트에 바로 채울 수 있습니다.
* `GEMINI_API_KEY` · `GROQ_API_KEY` · `OPENROUTER_API_KEY` 는 서버 라우트(`POST /api/agent`)에서만 쓰이고 브라우저에 내려가지 않습니다. 요청에 `provider: 'gemini' | 'groq' | 'openrouter'` 를 넣어 선택할 수 있고, 고른 쪽 키가 없으면 사용 가능한 다른 쪽으로 자동 대체됩니다(`fallback: true` 응답). 키가 하나도 없거나 무료 한도에 도달하면 관리자 화면에 안내 메시지만 표시되고, 메뉴·사이트 정보 관리에는 영향이 없습니다.
* AI가 만든 문구는 초안이므로 가격·재료·일정은 저장 전에 꼭 확인해 주세요.

### 4-6. 검증 결과 (이 환경에서 실행)
* `npm run typecheck` (`tsc --noEmit`): 오류 0
* `npm run build` (Next.js 14 프로덕션 빌드): 성공 — `/`(정적 60초 ISR), `/admin`, `/api/agent`(동적), `/icon.svg` 생성 확인
* 프로덕션 서버(`npm start`) 기동 후 확인:
  * `GET /` → 200, V3 히어로·`지금, 메종디아트에서` 사진 카드 3장·사진 벤토 8컷·브런치 추천 카드 7장(사진 4장)·드로잉 카드 15장·전시/이벤트 7장·단체 체험 문의(`sms:050713815672?&body=…`, `tel:0507-1381-5672`)·네이버/카카오 지도 링크·FAQ 6항목·푸터 CTA·`/admin` 링크·Pretendard/Hahmlet 링크 모두 포함
  * `GET /admin` → 200, 환경변수 미설정 시 설정 안내 화면 표시
  * `GET /api/agent` → 405(POST 전용), `POST /api/agent` 잘못된 요청 400 / 유효 요청은 Gemini `gemini-3.5-flash-lite`·Groq `qwen/qwen3.8-27b` 각각 200 응답 확인
* `public/images/` 58장 · `IMAGE_LIBRARY` 58개 · 시드 79건(브런치 57·드로잉 15·전시·이벤트 7) 확인. 실제 Supabase 프로젝트가 없는 환경이라 매직링크 로그인·CRUD의 실 DB 왕복은 타입·빌드 검증까지 확인했습니다.

### 4-7. Vercel 배포
1. `maison-de-art-web/` 폴더를 GitHub 저장소에 push (`.env.local` 은 커밋하지 않음 — `.gitignore` 에 포함)
2. <https://vercel.com> → **Add New → Project** → 저장소 Import
3. Framework Preset: **Next.js** (자동 감지 · 저장소 루트에 `maison-de-art-web` 이 있다면 Root Directory 를 `maison-de-art-web` 으로 지정)
4. Environment Variables 에 `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY` (선택: `NEXT_PUBLIC_OWNER_EMAIL`, `GEMINI_API_KEY`, `GEMINI_MODEL`, `GROQ_API_KEY`, `GROQ_MODEL`) 입력
5. **Deploy** → 완료 후 발급된 `https://<프로젝트>.vercel.app` 주소를 Supabase의 *Site URL*·*Redirect URLs*(`https://<프로젝트>.vercel.app/admin`) 에 반영
6. (선택) **Settings → Domains** 에서 보유 도메인 연결 — HTTPS 인증서는 Vercel이 무료로 자동 발급

이후로는 `main` 브랜치에 push 할 때마다 자동 재배포됩니다.

---

## 5. 프로토타입(localStorage) ↔ Supabase 대응표

| 프로토타입 (`index.html`) | Supabase (`supabase-schema.sql`) | 비고 |
|---|---|---|
| `mda_item_{id}` (JSON 1건) | `menu_items` 1행 | `title`, `desc`→`description`, `price`→`price_text`, `tag`, `visible`→`is_visible`, `sample`→`is_sample`, `cat`→`category`, `group`→`group_key` |
| `mda_ids` (순서 있는 id 배열) | `sort_order` 컬럼 | 그룹별 10, 20, 30… 으로 정렬 |
| `mda_seeded = '1'` | 스키마의 초기 `insert` (테이블이 비었을 때만) | 실제 메뉴판 사진에서 옮긴 72건과 전시·이벤트 7건(합계 79건)이 초기 시드 |
| `초기 샘플로 되돌리기` | 관리자에서 직접 수정하거나, 필요 시 시드 `insert` 재실행 | 실제 사이트에서는 운영 중 초기화 버튼을 두지 않는 편을 권장 |
| 주소·시간 안내 (HTML 고정) | `site_settings` 1행 | 주소·운영시간·휴무·주차 문구를 DB에서 수정 가능 |

프로토타입의 **Pickle-inspired V3 디자인 시스템**은 `src/app/globals.css` 와 `tailwind.config.ts` 에 디자인 토큰으로, 화면은 `src/components/` 컴포넌트로 옮겼습니다.

### 디자인 시스템 방향 — Pickle-inspired V3 + 풍성한 실제 사진

| 항목 | 기준 |
|---|---|
| 캔버스 · 표면 | 순백 `#FFFFFF` 캔버스, 따뜻한 크림 `#F7F1E7` (`--cream`), 소프트 `#F5F4F1`, 다크 카드 `#1D1D1F` / 풀블랙 `#000000` 섹션 |
| 잉크 | 기본 `#111111` · 보조 `#3A3A3C` · 캡션 `#6E6E73` |
| 포인트 | 통창 풍경의 초록 `#3F6B52` + 소프트 틴트 `#E7F0E9` (라이브 점만 픽클 블루 `#3C90FF`) |
| 다크 모드 | `#0E0E0F` 캔버스 / `#17140F` 크림 / `#1B1B1D` 표면 / `#F7F6F2` 잉크 / `#8CC49E` 초록 |
| 타이포그래피 | **Pretendard**(본문·헤드라인, 굵게·타이트한 자간) + **Hahmlet**(`MAISON D'ART` 워드마크). 히어로 `clamp(1.95rem, 8.2vw, 3.65rem)` · 700 · `letter-spacing: -0.045em` · `line-height: 1.16` |
| 카드 · 레이아웃 | 풀블리드 히어로(하단 32~52px 라운드), **검정 pill CTA**·크림 하이라이트 셸, 24~32px 둥근 카드, 24px 사진 카드 레일, `#1D1D1F` 드로잉 카드(32px), 풀블랙 단체 섹션, FAQ 아코디언, 초록→크림 그라데이션 푸터 |
| 사진 · 배경 | `public/images/` 58장을 데이터와 1:1로 사용 — 히어로 풀블리드 `store-hero-interior.jpg`, 사진 배경 하이라이트 카드, 블러 처리된 인트로·공간·전시·오시는 길·푸터 배경, `store-*.jpg` 8컷 벤토 갤러리, 브런치 무드/메뉴판/메뉴 썸네일, 드로잉 다크 사진 헤더·포스터·작품 레일, 단체 작품 사진, 이모지+사진 마퀴 |

---

## 6. 무료 티어 유지 체크리스트

- [ ] **Vercel Hobby 약관 확인** — Hobby 플랜은 개인·비상업 프로젝트 기준입니다. 매장 홍보 사이트의 상업적 이용이 걱정되면 Pro(유료)로 올리거나, 무료 정적 호스팅 대안(예: Cloudflare Pages)을 검토하세요. (순수 정적 `export` 라면 어디든 올릴 수 있습니다.)
- [ ] **Supabase Free 프로젝트 일시정지** — 무료 프로젝트는 오랫동안 DB 활동이 없으면(대략 1주일) 일시정지될 수 있습니다. 방문자가 있는 사이트라면 문제없고, 일시정지되면 대시보드에서 **Restore** 버튼으로 되살릴 수 있습니다.
- [ ] **사용량 확인** — Supabase 대시보드 *Reports / Usage*, Vercel *Usage* 에서 무료 한도 대비 사용량을 가끔 확인합니다. 한도를 넘기면 유료 전환이 유도되므로, 사진은 업로드 전에 리사이즈(폭 1200px 이하, WebP/JPG)해 두는 것이 좋습니다.
- [ ] **Vercel 이미지 최적화** — 사진이 많아지면 `next/image` 가 제공하는 이미지 최적화 무료 한도를 의식해 사용하세요.
- [ ] **도메인 비용** — 커스텀 도메인은 별도 구매(연 단위)이며, `*.vercel.app` 무료 도메인만으로도 서비스 가능합니다.
- [ ] **정적 내보내기 선택지** — `next build` 의 정적 `export` 로 사이트를 만들면 서버리스 사용량이 0이 되어 더 가볍습니다. (단, 60초 재생성 같은 ISR 대신 방문 시 브라우저가 Supabase를 직접 읽는 방식)

---

## 7. 보안 점검

| 항목 | 상태 / 할 일 |
|---|---|
| RLS | `menu_items`, `site_settings` 모두 **RLS 켜짐**. 방문자는 `is_visible = true` 행만 SELECT 가능 |
| anon key | 공개되어도 안전(RLS가 방어). `NEXT_PUBLIC_SUPABASE_ANON_KEY` 로만 사용 |
| service_role key | **어디에도 노출 금지.** 이 사이트는 사용하지 않음 |
| AI 키 | `GEMINI_API_KEY` · `GROQ_API_KEY` 는 서버 라우트(`/api/agent`)에서만 읽으며 `NEXT_PUBLIC_` 접두사를 붙이지 않음. 없어도 사이트는 정상 동작 |
| 관리자 계정 | SQL 안의 `OWNER_EMAIL@example.com` 을 사장님 이메일로 치환했는지 재확인. 직원 계정이 필요하면 정책을 `in ('a@…', 'b@…')` 형태로 확장 |
| 매직링크 | Redirect URL 화이트리스트에 운영 주소만 등록 (임의 주소로 링크가 열리지 않게) |
| 입력 검증 | 제목 1~120자, 카테고리·그룹 조합은 DB CHECK 제약으로도 강제됨 |
| XSS | React가 기본으로 이스케이프하지만, `dangerouslySetInnerHTML` 사용 금지. 순수 HTML로 만들 경우 프로토타입처럼 텍스트를 escape해서 출력 |
| 백업 | Supabase **Table Editor → Export CSV** 로 `menu_items`·`site_settings` 주기 백업 (또는 무료 범위의 `pg_dump`) |
| 비밀값 | `.env.local`·Supabase DB 비밀번호는 저장소/채팅에 커밋 금지 |

---

## 8. 운영 FAQ · 문제 해결

**Q. 사장님이 메뉴를 추가·수정·숨김·삭제하려면?**
`/admin` 접속 → 매직링크 메일 로그인 → **메뉴 관리** 탭에서 **[전체/브런치 카페/드로잉 & 힐링아트]** 필터 → 각 메뉴 카드의 **수정 / 노출 ON·OFF 스위치 / 삭제(2단계 확인)**. 사이트 주소·운영시간·주차 문구는 **사이트 정보** 탭, AI 초안은 **AI 운영 도우미** 탭에서 다룹니다. 저장 즉시 DB에 반영되고, 방문자 화면은 최대 1분(`revalidate = 60`) 안에 갱신됩니다. 숨긴 메뉴는 방문자에게 보이지 않습니다.

**Q. 브런치 예시 항목을 실제 메뉴로 바꾸려면?**
관리자에서 제목·설명·가격을 실제 내용으로 고쳐 저장하면 `is_sample` 이 `false` 가 됩니다. 제목에 남아 있는 `(예시 · 수정 가능)` 문구도 함께 지워 주세요.

**Q. AI 운영 도우미를 쓰려면?**
무료 Gemini API 키를 <https://aistudio.google.com/apikey> 에서 발급받아 `.env.local` 또는 Vercel 환경변수에 `GEMINI_API_KEY` 로 넣고 재시작(또는 Redeploy)합니다. 키는 서버에서만 쓰이며, 없어도 메뉴·사이트 정보 관리는 그대로 됩니다. 모델을 바꾸려면 `GEMINI_MODEL`(기본 `gemini-3.5-flash-lite`)을 설정하세요. Groq API 키(`GROQ_API_KEY`, 기본 모델 `qwen/qwen3.8-27b`)를 함께 넣으면 `provider: 'groq'` 또는 `review_summary` 모드에서 Groq을 쓰고, 없으면 Gemini로 자동 대체됩니다.

**Q. 홈페이지 문구(주소·운영시간·주차)를 바꾸려면?**
`/admin` → **사이트 정보** 탭에서 수정 후 저장합니다. `site_settings` 1번 행에 저장되며 최대 1분 안에 홈페이지에 반영됩니다.

**Q. 네이버 예약 링크와 단체 문의 전화번호는 어디서 바꾸나요?**

`/admin` → **사이트 정보** 탭의 `네이버 예약 링크`(기본값 `https://booking.naver.com/booking/13/bizes/1004799`)와 `대표 전화번호 (단체·예약 문의)`(기본값 `0507-1381-5672`)에서 바꿉니다. 히어로·드로잉 섹션·단체 체험·하단 고정 바·오시는 길의 [네이버 예약]·[단체 문의] 버튼에 바로 반영됩니다.

**Q. 로그인 메일이 오지 않아요.**
* Supabase **Authentication → Users** 에 해당 이메일이 등록되어 있는지 확인 (없으면 Add user로 등록)
* **URL Configuration → Redirect URLs** 에 `/admin` 주소가 들어 있는지 확인
* 스팸함 확인, 너무 짧은 간격의 재발송은 잠시 후 다시 시도

**Q. 관리자에서 저장했는데 "new row violates row-level security policy" 오류가 나요.**
로그인 계정 이메일이 정책의 `OWNER_EMAIL` 과 다릅니다. SQL Editor에서:
```sql
-- 현재 정책 확인
select policyname, cmd, qual, with_check from pg_policies where tablename = 'menu_items';
-- 이메일 바꾸기 (예시)
-- alter policy "menu_items: owner insert" on public.menu_items
--   with check ((auth.jwt() ->> 'email') = '새이메일@example.com');
```
정책을 고친 뒤 SQL Editor에서 `supabase-schema.sql` 의 RLS 부분을 새 이메일로 다시 실행해도 됩니다(각 정책 앞에 `drop policy if exists` 가 있어 안전합니다).

**Q. 방문자 화면에 메뉴가 안 보여요.**
`menu_items.is_visible` 이 `true` 인지, `category`·`group_key` 값이 위 그룹 키와 맞는지, Vercel 환경변수(URL·anon 키)가 빌드에 반영되었는지 확인합니다. 환경변수를 바꾼 뒤에는 **Redeploy** 가 필요합니다.

**Q. 메뉴 순서를 바꾸고 싶어요.**
관리자에서 `sort_order` 값을 바꾸면 됩니다(같은 그룹 안에서 작은 숫자가 먼저). 프로토타입의 드래그 정렬을 옮기고 싶다면 `@dnd-kit/core` 같은 무료 라이브러리를 `/admin` 에만 붙이면 됩니다.

**Q. 사이트를 잠시 내리고 싶어요.**
Vercel 프로젝트를 삭제하지 말고 **Settings → Domains** 에서 도메인 연결을 잠시 해제하거나, Supabase 무료 프로젝트를 그대로 둔 채 페이지를 수정하면 됩니다. 배포를 되돌리려면 Vercel **Deployments → Instant Rollback** 을 사용하세요. 수개월 미운영 시 Supabase 프로젝트는 일시정지될 수 있고 대시보드에서 Restore 할 수 있습니다.

---

## 9. 다음 단계 체크리스트

- [ ] `supabase-schema.sql` 적용 · `OWNER_EMAIL` 치환 확인
- [ ] 사장님 이메일 등록 + 매직링크 로그인 테스트 (`/admin` → 이메일 입력 → 메일의 링크 클릭)
- [ ] 로그인 후 메뉴 추가·수정·노출 ON/OFF·삭제, 사이트 정보 저장이 실제로 반영되는지 확인
- [ ] 로컬에서 `npm install && npm run build` 성공 확인
- [ ] Vercel 배포 + 환경변수 설정 + Supabase Redirect URLs에 `/admin` 추가 + 도메인 연결
- [ ] (선택) `GEMINI_API_KEY` 설정 후 AI 운영 도우미 동작 확인 (선택: `GROQ_API_KEY` 설정 후 Groq 모드 확인)
- [ ] 실제 브런치 메뉴·가격 확정 후 예시 항목 교체 (가격은 사장님 확인 후에만 입력)
- [ ] (선택) 네이버 예약 페이지 링크 연결 — 확정된 공식 예약 URL 확인 후 버튼 추가
- [ ] (선택) 오시는 길 지도는 프로토타입처럼 주소 복사 버튼 + 네이버/카카오 지도 링크로 제공
- [ ] (선택) 메뉴 사진 Storage 업로드 + `image_url` 연결
