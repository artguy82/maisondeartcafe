import HomeClient from '@/components/HomeClient';
import { DEFAULT_SETTINGS, SEED_ITEMS } from '@/lib/seed';
import { isSupabaseConfigured, supabase } from '@/lib/supabase';
import type { MenuItem, SiteSettings } from '@/lib/types';

// 사장님이 /admin에서 저장한 내용이 방문자 화면에 최대 60초 안에 반영됩니다.
export const revalidate = 60;

interface HomeData {
  items: MenuItem[];
  settings: SiteSettings;
  usingFallback: boolean;
}

async function loadHomeData(): Promise<HomeData> {
  // Supabase 환경변수가 아직 없으면 시드 79개 항목(실제 메뉴판·프로그램 포스터 + 전시·이벤트 기준)으로 그대로 미리보기
  if (!isSupabaseConfigured || !supabase) {
    return { items: SEED_ITEMS, settings: DEFAULT_SETTINGS, usingFallback: true };
  }

  try {
    const [itemsResult, settingsResult] = await Promise.all([
      supabase
        .from('menu_items')
        .select(
          'id, category, group_key, title, description, price_text, tag, image_url, is_visible, is_sample, sort_order',
        )
        .eq('is_visible', true) // RLS가 한 번 더 막아 주지만 명시적으로도 필터
        .order('sort_order', { ascending: true }),
      supabase.from('site_settings').select('*').eq('id', 1).maybeSingle(),
    ]);

    if (itemsResult.error) throw itemsResult.error;
    if (settingsResult.error) throw settingsResult.error;

    const items = (itemsResult.data ?? []) as MenuItem[];
    const settings: SiteSettings = settingsResult.data
      ? ({ ...DEFAULT_SETTINGS, ...(settingsResult.data as Partial<SiteSettings>) } as SiteSettings)
      : DEFAULT_SETTINGS;

    return { items, settings, usingFallback: false };
  } catch (error) {
    // 연결 실패·스키마 미적용 등 어떤 이유로든 사이트가 깨지지 않도록 시드로 폴백
    console.error('[maison-de-art] Supabase에서 데이터를 불러오지 못해 시드 데이터로 표시합니다:', error);
    return { items: SEED_ITEMS, settings: DEFAULT_SETTINGS, usingFallback: true };
  }
}

export default async function HomePage() {
  const { items, settings } = await loadHomeData();
  return <HomeClient items={items} settings={settings} />;
}
