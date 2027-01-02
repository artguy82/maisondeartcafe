/**
 * ──────────────────────────────────────────────────────────────────────────
 *  서버 전용 Supabase 클라이언트 (service_role secret key)
 * ──────────────────────────────────────────────────────────────────────────
 *  · 이 파일은 서버(라우트 핸들러·서버 컴포넌트)에서만 import 하세요.
 *    클라이언트 컴포넌트에서 import 하면 비밀 키가 번들에 섞일 수 있습니다.
 *  · SUPABASE_SERVICE_ROLE_KEY 는 NEXT_PUBLIC_ 접두사 없이 서버 환경변수로만 둡니다.
 *  · 값이 없으면 null → 호출부는 DB 없이도 200 폴백으로 동작합니다.
 *  · noStore 옵션: API 라우트처럼 매 요청 최신값이 필요할 때 fetch 캐시를
 *    명시적으로 끕니다(cache: 'no-store'). ISR 페이지는 기본값(페이지 revalidate 캐시)을 씁니다.
 * ──────────────────────────────────────────────────────────────────────────
 */
import { createClient, type SupabaseClient } from '@supabase/supabase-js';

type AdminOptions = { noStore?: boolean };

const clients: Partial<Record<'cached' | 'nostore', { client: SupabaseClient; sig: string }>> = {};

export function isPlaygroundDbConfigured(): boolean {
  return Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL?.trim() && process.env.SUPABASE_SERVICE_ROLE_KEY?.trim());
}

export function getSupabaseAdmin(opts: AdminOptions = {}): SupabaseClient | null {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();
  if (!url || !key) return null;

  const slot = opts.noStore ? 'nostore' : 'cached';
  const sig = `${url}|${key.length}`;
  const hit = clients[slot];
  if (hit && hit.sig === sig) return hit.client;

  const noStore = Boolean(opts.noStore);
  const client = createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
    global: {
      headers: { 'x-application-name': 'maisondeartcafe-playground' },
      ...(noStore
        ? {
            fetch: (input: RequestInfo | URL, init?: RequestInit) =>
              fetch(input, { ...(init ?? {}), cache: 'no-store' }),
          }
        : {}),
    },
  });
  clients[slot] = { client, sig };
  return client;
}
