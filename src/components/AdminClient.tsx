'use client';

import Link from 'next/link';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { User } from '@supabase/supabase-js';
import { AiAssistantPanel } from '@/components/AiAssistantPanel';
import { Icon } from '@/components/Icon';
import { MenuEditorSheet, type EditorPrefill } from '@/components/MenuEditorSheet';
import { SettingsPanel } from '@/components/SettingsPanel';
import { describeSupabaseError } from '@/lib/format';
import {
  CATEGORY_LABELS,
  DEFAULT_SETTINGS,
  groupLabel,
  nextSortOrder,
} from '@/lib/seed';
import { isSupabaseConfigured, supabase } from '@/lib/supabase';
import type {
  AdminTab,
  Category,
  MenuFilter,
  MenuItem,
  MenuItemFormValues,
  SiteSettings,
  SiteSettingsValues,
} from '@/lib/types';

const INPUT_CLASS =
  'min-h-12 w-full rounded-field border-0 bg-fill px-3.5 py-3 text-base text-ink placeholder:text-faint focus:bg-surface focus:outline-none focus:ring-2 focus:ring-accent';

const ADMIN_TABS: { key: AdminTab; label: string }[] = [
  { key: 'menu', label: '메뉴 관리' },
  { key: 'settings', label: '사이트 정보' },
  { key: 'ai', label: 'AI 운영 도우미' },
];

const FILTERS: { key: MenuFilter; label: string }[] = [
  { key: 'all', label: '전체' },
  { key: 'brunch', label: '브런치 카페' },
  { key: 'drawing', label: '드로잉 & 힐링아트' },
  { key: 'promotion', label: '전시·이벤트' },
];

export default function AdminClient() {
  const configured = Boolean(isSupabaseConfigured && supabase);
  const ownerEmail = process.env.NEXT_PUBLIC_OWNER_EMAIL?.trim() || '';

  // ── 인증 상태 ─────────────────────────────────────────────
  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [email, setEmail] = useState('');
  const [sendingLink, setSendingLink] = useState(false);
  const [magicSent, setMagicSent] = useState(false);
  const [loginError, setLoginError] = useState<string | null>(null);

  // ── 관리자 데이터 ─────────────────────────────────────────
  const [tab, setTab] = useState<AdminTab>('menu');
  const [items, setItems] = useState<MenuItem[]>([]);
  const [itemsLoading, setItemsLoading] = useState(false);
  const [settings, setSettings] = useState<SiteSettings | null>(null);
  const [settingsLoading, setSettingsLoading] = useState(false);
  const [settingsSaving, setSettingsSaving] = useState(false);
  const [filter, setFilter] = useState<MenuFilter>('all');
  const [deleteArmedId, setDeleteArmedId] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  // ── 편집 시트 ─────────────────────────────────────────────
  const [editorOpen, setEditorOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<MenuItem | null>(null);
  const [editorPrefill, setEditorPrefill] = useState<EditorPrefill | null>(null);
  const [editorDefaultCategory, setEditorDefaultCategory] = useState<Category>('brunch');
  const [editorSaving, setEditorSaving] = useState(false);

  // ── 토스트 ────────────────────────────────────────────────
  const [toast, setToast] = useState<string | null>(null);
  const toastTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const showToast = useCallback((message: string, ms = 2400) => {
    if (toastTimer.current) clearTimeout(toastTimer.current);
    setToast(message);
    toastTimer.current = setTimeout(() => {
      setToast(null);
      toastTimer.current = null;
    }, ms);
  }, []);

  useEffect(
    () => () => {
      if (toastTimer.current) clearTimeout(toastTimer.current);
    },
    [],
  );

  // ── 로그인 상태 감지 (매직링크로 돌아왔을 때 세션 자동 반영) ──
  useEffect(() => {
    if (!supabase) {
      setAuthReady(true);
      return;
    }
    let active = true;
    supabase.auth
      .getUser()
      .then(({ data }) => {
        if (!active) return;
        setUser(data.user ?? null);
      })
      .catch(() => {
        /* 세션 없음 취급 */
      })
      .finally(() => {
        if (active) setAuthReady(true);
      });

    const { data: authSub } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user ?? null);
      setAuthReady(true);
    });

    return () => {
      active = false;
      authSub.subscription.unsubscribe();
    };
  }, []);

  // ── 데이터 불러오기 ───────────────────────────────────────
  const loadItems = useCallback(async () => {
    if (!supabase) return;
    setItemsLoading(true);
    try {
      const { data, error } = await supabase
        .from('menu_items')
        .select('*')
        .order('sort_order', { ascending: true })
        .order('created_at', { ascending: true });
      if (error) throw error;
      setItems((data ?? []) as MenuItem[]);
    } catch (err) {
      showToast(describeSupabaseError(err), 3600);
    } finally {
      setItemsLoading(false);
    }
  }, [showToast]);

  const loadSettings = useCallback(async () => {
    if (!supabase) return;
    setSettingsLoading(true);
    try {
      const { data, error } = await supabase
        .from('site_settings')
        .select('*')
        .eq('id', 1)
        .single();
      if (error) throw error;
      setSettings({ ...DEFAULT_SETTINGS, ...(data as Partial<SiteSettings>) } as SiteSettings);
    } catch (err) {
      showToast(describeSupabaseError(err), 3600);
    } finally {
      setSettingsLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    if (!user) {
      setItems([]);
      setSettings(null);
      return;
    }
    void loadItems();
    void loadSettings();
  }, [user, loadItems, loadSettings]);

  // ── 매직링크 로그인 ───────────────────────────────────────
  async function handleSendMagicLink(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!supabase || sendingLink) return;

    const target = email.trim();
    if (!target) {
      setLoginError('이메일을 입력해 주세요.');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(target)) {
      setLoginError('이메일 주소 형식을 확인해 주세요.');
      return;
    }

    setSendingLink(true);
    setLoginError(null);
    setMagicSent(false);
    try {
      const { error } = await supabase.auth.signInWithOtp({
        email: target,
        options: { emailRedirectTo: `${window.location.origin}/admin` },
      });
      if (error) throw error;
      setMagicSent(true);
    } catch (err) {
      const raw =
        err && typeof err === 'object' && 'message' in err
          ? String((err as { message?: string }).message ?? '')
          : '';
      if (/rate limit|too many|seconds/i.test(raw)) {
        setLoginError('요청이 너무 잦아요. 잠시 후 다시 시도해 주세요.');
      } else {
        setLoginError(describeSupabaseError(err));
      }
    } finally {
      setSendingLink(false);
    }
  }

  async function handleSignOut() {
    if (!supabase) return;
    try {
      await supabase.auth.signOut();
    } catch {
      /* 무시하고 상태만 초기화 */
    }
    setUser(null);
    setTab('menu');
    setDeleteArmedId(null);
    showToast('로그아웃했어요.');
  }

  // ── 메뉴 CRUD ─────────────────────────────────────────────
  async function handleToggleVisible(item: MenuItem) {
    if (!supabase) return;
    setBusyId(item.id);
    try {
      const { data, error } = await supabase
        .from('menu_items')
        .update({ is_visible: !item.is_visible })
        .eq('id', item.id)
        .select('id');
      if (error) throw error;
      if (!data || data.length === 0) throw new Error('UPDATE_BLOCKED_OR_MISSING');
      setItems((prev) =>
        prev.map((it) => (it.id === item.id ? { ...it, is_visible: !it.is_visible } : it)),
      );
      showToast(!item.is_visible ? '홈페이지에 노출했어요.' : '홈페이지에서 숨겼어요.');
    } catch (err) {
      showToast(describeSupabaseError(err), 3600);
      void loadItems();
    } finally {
      setBusyId(null);
    }
  }

  async function handleDeleteItem(id: string) {
    if (!supabase) return;
    setBusyId(id);
    try {
      const { data, error } = await supabase
        .from('menu_items')
        .delete()
        .eq('id', id)
        .select('id');
      if (error) throw error;
      if (!data || data.length === 0) throw new Error('UPDATE_BLOCKED_OR_MISSING');
      setItems((prev) => prev.filter((it) => it.id !== id));
      setDeleteArmedId(null);
      showToast('메뉴를 삭제했어요.');
    } catch (err) {
      showToast(describeSupabaseError(err), 3600);
    } finally {
      setBusyId(null);
    }
  }

  const openNewEditor = useCallback(
    (prefill?: EditorPrefill | null, category?: Category) => {
      setEditingItem(null);
      setEditorPrefill(prefill ?? null);
      setEditorDefaultCategory(category ?? (filter === 'all' ? 'brunch' : filter));
      setEditorOpen(true);
    },
    [filter],
  );

  const openEditEditor = useCallback((item: MenuItem) => {
    setEditingItem(item);
    setEditorPrefill(null);
    setEditorDefaultCategory(item.category);
    setEditorOpen(true);
  }, []);

  const closeEditor = useCallback(() => {
    if (editorSaving) return;
    setEditorOpen(false);
    setEditingItem(null);
    setEditorPrefill(null);
  }, [editorSaving]);

  async function handleEditorSave(values: MenuItemFormValues): Promise<string | null> {
    if (!supabase) return 'Supabase가 설정되지 않았습니다.';
    setEditorSaving(true);
    try {
      const sortOrder =
        values.sort_order === null
          ? nextSortOrder(items, values.category, values.group_key)
          : values.sort_order;

      const payload = {
        category: values.category,
        group_key: values.group_key,
        title: values.title,
        description: values.description,
        price_text: values.price_text,
        tag: values.tag,
        image_url: values.image_url.trim() ? values.image_url.trim() : null,
        is_visible: values.is_visible,
        sort_order: sortOrder,
      };

      if (editingItem) {
        const { data, error } = await supabase
          .from('menu_items')
          .update({ ...payload, is_sample: false })
          .eq('id', editingItem.id)
          .select('id');
        if (error) throw error;
        if (!data || data.length === 0) throw new Error('UPDATE_BLOCKED_OR_MISSING');
        showToast('수정한 내용을 저장했어요.');
      } else {
        const { error } = await supabase
          .from('menu_items')
          .insert({ ...payload, is_sample: false });
        if (error) throw error;
        showToast(
          values.category === 'brunch'
            ? '새 브런치 메뉴를 추가했어요.'
            : values.category === 'drawing'
              ? '새 드로잉 프로그램을 추가했어요.'
              : '새 전시·이벤트를 추가했어요.',
        );
      }

      setEditorOpen(false);
      setEditingItem(null);
      setEditorPrefill(null);
      await loadItems();
      return null;
    } catch (err) {
      return describeSupabaseError(err);
    } finally {
      setEditorSaving(false);
    }
  }

  // ── 사이트 정보 저장 ──────────────────────────────────────
  async function handleSettingsSave(values: SiteSettingsValues): Promise<string | null> {
    if (!supabase) return 'Supabase가 설정되지 않았습니다.';
    setSettingsSaving(true);
    try {
      const { data, error } = await supabase
        .from('site_settings')
        .update(values)
        .eq('id', 1)
        .select('id');
      if (error) throw error;
      if (!data || data.length === 0) {
        return '사이트 정보를 저장하지 못했어요. 로그인한 이메일이 RLS의 사장님 이메일과 같은지, site_settings 1번 행이 있는지 확인해 주세요.';
      }
      setSettings((prev) => ({ ...DEFAULT_SETTINGS, ...(prev ?? {}), ...values, id: 1 }));
      showToast('사이트 정보를 저장했어요.');
      return null;
    } catch (err) {
      return describeSupabaseError(err);
    } finally {
      setSettingsSaving(false);
    }
  }

  // ── AI 도우미 결과를 새 메뉴 편집 시트로 전달 ─────────────
  const handleUseInNewMenu = useCallback(
    (prefill: { title?: string; description?: string; category: Category }) => {
      setTab('menu');
      openNewEditor(
        { title: prefill.title, description: prefill.description, category: prefill.category },
        prefill.category,
      );
    },
    [openNewEditor],
  );

  const counts = useMemo(
    () => ({
      all: items.length,
      brunch: items.filter((it) => it.category === 'brunch').length,
      drawing: items.filter((it) => it.category === 'drawing').length,
      promotion: items.filter((it) => it.category === 'promotion').length,
    }),
    [items],
  );

  const shownItems = useMemo(
    () => items.filter((it) => filter === 'all' || it.category === filter),
    [items, filter],
  );

  const isEmailMismatch = Boolean(
    ownerEmail && user?.email && ownerEmail.toLowerCase() !== user.email.toLowerCase(),
  );

  return (
    <>
      {/* ── Top bar ─────────────────────────────────────────────── */}
      <header className="topbar-glass sticky top-0 z-40 border-b border-line pt-[env(safe-area-inset-top)]">
        <div className="mx-auto flex max-w-[1120px] items-center justify-between gap-3 px-4 py-2.5 sm:px-6 lg:px-8">
          <Link href="/" className="flex min-w-0 flex-col gap-px">
            <span className="truncate text-[17px] font-extrabold leading-tight tracking-[0.01em] text-ink">
              MAISON D&apos;ART
            </span>
            <span className="hidden truncate text-xs font-semibold text-muted sm:block">
              메종디아트카페 · 관리자
            </span>
          </Link>
          {user ? (
            <div className="flex min-w-0 items-center gap-1.5">
              <span className="hidden max-w-[200px] truncate text-xs font-semibold text-muted sm:block">
                {user.email}
              </span>
              <button
                type="button"
                onClick={() => void handleSignOut()}
                className="inline-flex min-h-[44px] items-center gap-1.5 rounded-full px-3.5 text-sm font-semibold text-ink2 transition-colors hover:bg-fill hover:text-ink active:scale-[0.97]"
              >
                <Icon name="log-out" className="h-[17px] w-[17px]" />
                <span>로그아웃</span>
              </button>
            </div>
          ) : (
            <Link
              href="/"
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-full px-3.5 text-sm font-semibold text-ink2 transition-colors hover:bg-fill hover:text-ink active:scale-[0.97]"
            >
              <Icon name="home" className="h-[17px] w-[17px]" />
              <span>홈페이지</span>
            </Link>
          )}
        </div>
      </header>

      <main className="mx-auto w-full max-w-[1120px] px-4 pb-[calc(40px+env(safe-area-inset-bottom))] pt-4 sm:px-6 sm:pt-6 lg:px-8">
        {!configured ? (
          <SetupNotice />
        ) : !authReady ? (
          <LoadingNotice text="로그인 상태를 확인하고 있어요…" />
        ) : !user ? (
          <LoginCard
            email={email}
            setEmail={setEmail}
            sending={sendingLink}
            magicSent={magicSent}
            error={loginError}
            ownerEmail={ownerEmail}
            onSubmit={handleSendMagicLink}
          />
        ) : (
          <section
            className="flex min-w-0 flex-col rounded-card-xl border border-line bg-surface2 p-4 sm:p-8 lg:p-10"
            aria-labelledby="adminTitle"
          >
            <header className="flex flex-wrap items-start justify-between gap-4">
              <div className="min-w-0 flex-1 basis-[320px]">
                <h1
                  id="adminTitle"
                  className="m-0 mb-2 text-[clamp(1.375rem,2.6vw,1.625rem)] font-extrabold leading-[1.3] tracking-[-0.02em] text-ink"
                >
                  관리자 · 메뉴 관리
                </h1>
                <p className="m-0 max-w-[62ch] text-[0.92rem] leading-[1.65] text-ink2">
                  브런치·드로잉 메뉴와 전시·이벤트를{' '}
                  <strong className="font-bold text-ink">
                    추가 · 수정 · 숨김(노출 ON/OFF) · 삭제
                  </strong>
                  하고, 사이트 정보를 바꾸거나 AI 운영 도우미를 사용할 수 있어요. 저장한 내용은
                  홈페이지에 최대 1분 안에 반영됩니다.
                </p>
              </div>
            </header>

            {isEmailMismatch && (
              <p className="m-0 mt-4 flex items-start gap-2 rounded-[16px] bg-danger-soft px-4 py-3 text-[0.85rem] font-semibold leading-[1.6] text-danger">
                <Icon name="alert-circle" className="mt-0.5 h-[18px] w-[18px]" />
                <span>
                  지금 로그인한 이메일({user.email})이 안내된 관리자 이메일({ownerEmail})과 달라요.
                  Supabase RLS 정책의 사장님 이메일과 같은 계정으로 로그인해야 저장할 수 있습니다.
                </span>
              </p>
            )}

            {/* 관리자 탭: 메뉴 관리 | 사이트 정보 | AI 운영 도우미 */}
            <div
              className="mt-5 grid w-full max-w-[520px] grid-cols-3 gap-1 rounded-full bg-fill p-1"
              role="tablist"
              aria-label="관리자 메뉴 선택"
            >
              {ADMIN_TABS.map((t) => {
                const active = tab === t.key;
                return (
                  <button
                    key={t.key}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => {
                      setTab(t.key);
                      setDeleteArmedId(null);
                    }}
                    className={`inline-flex min-h-[44px] items-center justify-center whitespace-nowrap rounded-full px-2 text-[0.85rem] font-bold transition-colors active:scale-[0.98] ${
                      active
                        ? 'bg-surface text-accent-text shadow-xs'
                        : 'bg-transparent text-muted hover:text-ink2'
                    }`}
                  >
                    {t.label}
                  </button>
                );
              })}
            </div>

            {tab === 'menu' && (
              <div className="mt-5 flex min-w-0 flex-col">
                <div className="flex flex-wrap items-center justify-between gap-3 sm:gap-4">
                  <div className="flex flex-wrap gap-2" role="group" aria-label="카테고리 필터">
                    {FILTERS.map((f) => {
                      const active = filter === f.key;
                      return (
                        <button
                          key={f.key}
                          type="button"
                          aria-pressed={active}
                          onClick={() => {
                            setFilter(f.key);
                            setDeleteArmedId(null);
                          }}
                          className={`inline-flex min-h-[44px] items-center gap-1.5 whitespace-nowrap rounded-full px-4 text-sm font-bold transition-colors active:scale-[0.97] ${
                            active
                              ? 'bg-ink text-canvas'
                              : 'bg-fill text-ink2 hover:bg-fillStrong'
                          }`}
                        >
                          <span>{f.label}</span>
                          <span className={active ? 'opacity-70' : 'text-muted'}>
                            {counts[f.key]}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                  <button
                    type="button"
                    onClick={() => openNewEditor(null)}
                    className="inline-flex min-h-12 items-center justify-center gap-1.5 rounded-btn bg-accent px-5 text-[0.9375rem] font-bold text-white transition-colors hover:bg-accent-press active:scale-[0.97]"
                  >
                    <Icon name="plus" className="h-[18px] w-[18px]" />
                    <span>새 메뉴 추가</span>
                  </button>
                </div>
                <p className="m-0 mt-3 flex items-center gap-1.5 text-[13px] text-muted">
                  <Icon name="info" className="h-4 w-4" />
                  노출 OFF 메뉴는 홈페이지에 보이지 않습니다. 변경 내용은 저장 즉시 Supabase에
                  반영됩니다.
                </p>

                {itemsLoading && items.length === 0 ? (
                  <p className="m-0 mt-3.5 rounded-card border border-line bg-surface p-5 text-[0.9rem] text-muted">
                    메뉴를 불러오고 있어요…
                  </p>
                ) : shownItems.length === 0 ? (
                  <div className="mt-3.5 flex flex-col items-center gap-3 rounded-card bg-surface px-5 py-10 text-center">
                    <Icon name="list" className="h-7 w-7 text-faint" />
                    <p className="m-0 max-w-[40ch] text-[0.9rem] leading-[1.65] text-ink2">
                      이 분류에 등록된 메뉴가 없습니다. &lsquo;새 메뉴 추가&rsquo;로 새 메뉴를
                      등록해 보세요.
                    </p>
                    <button
                      type="button"
                      onClick={() => openNewEditor(null)}
                      className="inline-flex min-h-12 items-center justify-center gap-1.5 rounded-btn bg-accent px-5 text-[0.9375rem] font-bold text-white transition-colors hover:bg-accent-press active:scale-[0.97]"
                    >
                      <Icon name="plus" className="h-[18px] w-[18px]" />
                      <span>새 메뉴 추가</span>
                    </button>
                  </div>
                ) : (
                  <div className="mt-3.5 flex flex-col gap-2.5">
                    {shownItems.map((it) => (
                      <article
                        key={it.id}
                        className={`flex min-w-0 flex-col gap-3 rounded-card border border-line px-[18px] py-4 transition-colors ${
                          it.is_visible ? 'bg-surface' : 'bg-surface2'
                        }`}
                      >
                        <div className="flex min-w-0 items-start justify-between gap-3">
                          <div className={`min-w-0 flex-1 ${it.is_visible ? '' : 'opacity-70'}`}>
                            <div className="mb-2 flex flex-wrap items-center gap-x-2 gap-y-1.5">
                              <span
                                className={`inline-flex items-center whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-bold leading-[1.4] ${
                                  it.category === 'brunch'
                                    ? 'bg-accent-soft text-accent-text'
                                    : it.category === 'drawing'
                                      ? 'bg-ink text-canvas'
                                      : 'bg-ok-soft text-ok'
                                }`}
                              >
                                {CATEGORY_LABELS[it.category]}
                              </span>
                              <span className="text-[0.78rem] font-semibold text-muted">
                                {groupLabel(it.category, it.group_key)}
                              </span>
                              {it.is_sample && (
                                <span className="inline-flex items-center whitespace-nowrap rounded-full bg-fill px-2.5 py-1 text-xs font-bold leading-[1.4] text-ink2">
                                  예시 항목
                                </span>
                              )}
                              {!it.is_visible && (
                                <span className="inline-flex items-center whitespace-nowrap rounded-full bg-danger-soft px-2.5 py-1 text-xs font-bold leading-[1.4] text-danger">
                                  노출 OFF · 숨김
                                </span>
                              )}
                            </div>
                            <h3 className="m-0 mb-1 text-[1.03rem] font-bold leading-[1.42] tracking-[-0.01em] text-ink">
                              {it.title || '(제목 없음)'}
                            </h3>
                            {it.description && (
                              <p className="m-0 line-clamp-2 text-[0.86rem] leading-[1.58] text-muted">
                                {it.description}
                              </p>
                            )}
                            <div className="mt-2 flex flex-wrap gap-1.5">
                              {it.price_text && (
                                <span className="rounded-full bg-fill px-2.5 py-1 text-[0.78rem] font-semibold text-ink2">
                                  {it.price_text}
                                </span>
                              )}
                              {it.tag && (
                                <span className="rounded-full bg-fill px-2.5 py-1 text-[0.78rem] font-semibold text-ink2">
                                  {it.tag}
                                </span>
                              )}
                              <span className="rounded-full bg-fill px-2.5 py-1 text-[0.78rem] font-semibold text-muted">
                                순서 {it.sort_order}
                              </span>
                            </div>
                          </div>
                          {it.image_url && (
                            <img
                              src={it.image_url}
                              alt=""
                              loading="lazy"
                              decoding="async"
                              className="block h-[52px] w-[52px] flex-none rounded-[14px] bg-fill object-cover object-top"
                            />
                          )}
                          <button
                            type="button"
                            role="switch"
                            aria-checked={it.is_visible}
                            aria-label={`${it.title} 홈페이지 노출`}
                            disabled={busyId === it.id}
                            onClick={() => void handleToggleVisible(it)}
                            className="toggle-btn disabled:opacity-50"
                          >
                            <span
                              aria-hidden="true"
                              className={`text-xs font-extrabold tracking-[0.02em] ${
                                it.is_visible ? 'text-accent-text' : 'text-muted'
                              }`}
                            >
                              {it.is_visible ? 'ON' : 'OFF'}
                            </span>
                            <span className="toggle-track" aria-hidden="true" />
                          </button>
                        </div>

                        {deleteArmedId === it.id ? (
                          <div
                            className="flex w-full flex-wrap items-center gap-2 rounded-[16px] bg-danger-soft px-3.5 py-3"
                            role="group"
                            aria-label="삭제 확인"
                          >
                            <span className="min-w-0 flex-1 basis-[180px] text-[0.85rem] font-bold leading-[1.5] text-ink">
                              이 메뉴를 삭제할까요? 되돌릴 수 없습니다.
                            </span>
                            <button
                              type="button"
                              disabled={busyId === it.id}
                              onClick={() => void handleDeleteItem(it.id)}
                              className="inline-flex min-h-[44px] items-center rounded-field bg-danger-fill px-3.5 text-[0.85rem] font-bold text-white active:scale-[0.97] disabled:opacity-60"
                            >
                              삭제
                            </button>
                            <button
                              type="button"
                              onClick={() => setDeleteArmedId(null)}
                              className="inline-flex min-h-[44px] items-center rounded-field bg-fill px-3.5 text-[0.85rem] font-bold text-ink2 active:scale-[0.97]"
                            >
                              취소
                            </button>
                          </div>
                        ) : (
                          <div className="flex flex-wrap items-center gap-2">
                            <button
                              type="button"
                              onClick={() => openEditEditor(it)}
                              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-field bg-fill px-3.5 text-[0.85rem] font-bold text-ink2 transition-colors hover:bg-fillStrong active:scale-[0.97]"
                            >
                              <Icon name="pencil" className="h-[17px] w-[17px]" />
                              <span>수정</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => setDeleteArmedId(it.id)}
                              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-field bg-fill px-3.5 text-[0.85rem] font-bold text-danger transition-colors hover:bg-fillStrong active:scale-[0.97]"
                            >
                              <Icon name="trash" className="h-[17px] w-[17px]" />
                              <span>삭제</span>
                            </button>
                          </div>
                        )}
                      </article>
                    ))}
                  </div>
                )}
              </div>
            )}

            {tab === 'settings' && (
              <SettingsPanel
                settings={settings}
                loading={settingsLoading}
                saving={settingsSaving}
                onSave={handleSettingsSave}
              />
            )}

            {tab === 'ai' && (
              <AiAssistantPanel onUseInNewMenu={handleUseInNewMenu} showToast={showToast} />
            )}
          </section>
        )}
      </main>

      {editorOpen && configured && user && (
        <MenuEditorSheet
          open={editorOpen}
          item={editingItem}
          prefill={editorPrefill}
          defaultCategory={editorDefaultCategory}
          isSaving={editorSaving}
          onClose={closeEditor}
          onSave={handleEditorSave}
        />
      )}

      {toast && (
        <div className="toast-pill toast-pop" role="status" aria-live="polite">
          {toast}
        </div>
      )}
    </>
  );
}

function LoadingNotice({ text }: { text: string }) {
  return (
    <section className="mx-auto flex w-full max-w-[480px] items-center justify-center rounded-card-xl border border-line bg-surface2 px-6 py-14 text-center">
      <p className="m-0 text-[0.92rem] font-semibold text-muted">{text}</p>
    </section>
  );
}

function SetupNotice() {
  return (
    <section className="mx-auto flex w-full max-w-[640px] flex-col gap-4 rounded-card-xl border border-line bg-surface2 p-6 sm:p-9">
      <h1 className="m-0 text-[1.375rem] font-extrabold tracking-[-0.02em] text-ink">
        Supabase 설정이 아직 없어요
      </h1>
      <p className="m-0 text-[0.92rem] leading-[1.65] text-ink2">
        홈페이지는 시드 데이터로 미리보기가 되고 있어요. 관리자 로그인과 메뉴 저장을 사용하려면
        아래 두 환경변수를 <code className="rounded bg-fill px-1.5 py-0.5 text-[0.82rem]">.env.local</code>{' '}
        (또는 Vercel 환경변수)에 넣고 다시 실행해 주세요.
      </p>
      <pre className="m-0 overflow-x-auto rounded-[16px] bg-fill p-4 text-[0.8rem] leading-[1.6] text-ink2">
        <code>{`# .env.local
NEXT_PUBLIC_SUPABASE_URL=https://<프로젝트>.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=<anon public 키>`}</code>
      </pre>
      <div className="flex flex-wrap gap-2">
        <Link
          href="/"
          className="inline-flex min-h-12 items-center justify-center gap-1.5 rounded-btn bg-accent px-5 text-[0.9375rem] font-bold text-white transition-colors hover:bg-accent-press active:scale-[0.97]"
        >
          <Icon name="home" className="h-[18px] w-[18px]" />
          <span>홈페이지 미리보기</span>
        </Link>
      </div>
      <p className="m-0 text-[0.82rem] leading-[1.6] text-muted">
        자세한 순서는 프로젝트의{' '}
        <code className="rounded bg-fill px-1.5 py-0.5 text-[0.78rem]">README.md</code>에 정리되어
        있어요.
      </p>
    </section>
  );
}

function LoginCard({
  email,
  setEmail,
  sending,
  magicSent,
  error,
  ownerEmail,
  onSubmit,
}: {
  email: string;
  setEmail: (value: string) => void;
  sending: boolean;
  magicSent: boolean;
  error: string | null;
  ownerEmail: string;
  onSubmit: (e: React.FormEvent<HTMLFormElement>) => void;
}) {
  return (
    <section className="mx-auto flex w-full max-w-[480px] flex-col items-center gap-4 rounded-card-xl border border-line bg-surface2 px-6 py-10 text-center sm:px-10">
      <span className="grid h-14 w-14 place-items-center rounded-full bg-accent-soft text-accent">
        <Icon name="mail" className="h-7 w-7" />
      </span>
      <div className="flex flex-col gap-2">
        <h1 className="m-0 text-[1.375rem] font-extrabold tracking-[-0.02em] text-ink">
          사장님 로그인
        </h1>
        <p className="m-0 text-[0.92rem] leading-[1.65] text-ink2">
          등록된 사장님 이메일로 1회용 로그인 링크(매직링크)를 보내드립니다. 비밀번호는 필요하지
          않아요.
        </p>
      </div>

      <form onSubmit={onSubmit} noValidate className="flex w-full flex-col gap-3 text-left">
        <div className="flex flex-col gap-[7px]">
          <label htmlFor="login-email" className="text-[0.84rem] font-bold text-ink2">
            이메일
          </label>
          <input
            id="login-email"
            type="email"
            inputMode="email"
            autoComplete="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="owner@example.com"
            className={INPUT_CLASS}
          />
        </div>
        <button
          type="submit"
          disabled={sending}
          className="inline-flex min-h-12 w-full items-center justify-center rounded-btn bg-accent px-5 text-[0.9375rem] font-bold text-white transition-colors hover:bg-accent-press active:scale-[0.97] disabled:cursor-not-allowed disabled:opacity-60"
        >
          {sending ? '보내는 중…' : '로그인 링크 받기'}
        </button>
      </form>

      {magicSent && (
        <p
          role="status"
          className="m-0 flex w-full items-start gap-2 rounded-[16px] bg-ok-soft px-4 py-3 text-left text-[0.85rem] font-semibold leading-[1.6] text-ok"
        >
          <Icon name="check-circle" className="mt-0.5 h-[18px] w-[18px]" />
          <span>
            로그인 링크를 보냈어요. 메일함에서 링크를 눌러 주세요. 메일이 보이지 않으면 스팸함을
            확인해 주세요.
          </span>
        </p>
      )}

      {error && (
        <p
          role="alert"
          className="m-0 flex w-full items-start gap-2 rounded-[16px] bg-danger-soft px-4 py-3 text-left text-[0.85rem] font-semibold leading-[1.6] text-danger"
        >
          <Icon name="alert-circle" className="mt-0.5 h-[18px] w-[18px]" />
          <span>{error}</span>
        </p>
      )}

      <p className="m-0 text-xs leading-[1.6] text-muted">
        처음 한 번은 Supabase Authentication → Users에 사장님 이메일이 등록되어 있어야 하고,
        Redirect URLs에 이 페이지 주소가 등록되어 있어야 해요.
      </p>
      {ownerEmail && (
        <p className="m-0 text-xs leading-[1.6] text-muted">관리자 계정: {ownerEmail}</p>
      )}
    </section>
  );
}
