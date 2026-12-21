import { createClient, type SupabaseClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim();

/** Supabase 환경변수가 모두 들어와 있는지 (없으면 시드 데이터로 미리보기) */
export const isSupabaseConfigured = Boolean(supabaseUrl && supabaseAnonKey);

const inBrowser = typeof window !== 'undefined';

/**
 * 브라우저·서버 공용 Supabase 클라이언트.
 * - anon public 키만 사용합니다. 실제 접근 통제는 Supabase RLS가 담당합니다.
 * - service_role 키는 절대 사용하지 않습니다.
 * - 환경변수가 없으면 null (홈페이지는 시드 데이터로, /admin은 설정 안내로 동작).
 */
export const supabase: SupabaseClient | null = isSupabaseConfigured
  ? createClient(supabaseUrl as string, supabaseAnonKey as string, {
      auth: {
        persistSession: inBrowser,
        autoRefreshToken: inBrowser,
        detectSessionInUrl: inBrowser,
      },
    })
  : null;
