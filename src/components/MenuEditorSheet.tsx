'use client';

import { useEffect, useRef, useState } from 'react';
import { Icon } from '@/components/Icon';
import { CATEGORY_LABELS, GROUPS, IMAGE_LIBRARY } from '@/lib/seed';
import type { Category, GroupKey, MenuItem, MenuItemFormValues } from '@/lib/types';

export interface EditorPrefill {
  title?: string;
  description?: string;
  category?: Category;
}

interface MenuEditorSheetProps {
  open: boolean;
  /** null이면 새 메뉴 추가, 값이 있으면 수정 */
  item: MenuItem | null;
  prefill?: EditorPrefill | null;
  defaultCategory: Category;
  isSaving: boolean;
  onClose: () => void;
  /** 성공 시 null, 실패 시 화면에 보여줄 오류 메시지를 반환 */
  onSave: (values: MenuItemFormValues) => Promise<string | null>;
}

const INPUT_CLASS =
  'min-h-12 w-full rounded-field border-0 bg-fill px-3.5 py-3 text-base text-ink placeholder:text-faint focus:bg-surface focus:outline-none focus:ring-2 focus:ring-accent';

const TEXTAREA_CLASS =
  'min-h-[92px] w-full resize-y rounded-field border-0 bg-fill px-3.5 py-3 text-base leading-[1.55] text-ink placeholder:text-faint focus:bg-surface focus:outline-none focus:ring-2 focus:ring-accent';

function isGroupKeyOf(category: Category, groupKey: string): groupKey is GroupKey {
  return GROUPS[category].some((g) => g.key === groupKey);
}

export function MenuEditorSheet({
  open,
  item,
  prefill,
  defaultCategory,
  isSaving,
  onClose,
  onSave,
}: MenuEditorSheetProps) {
  const [category, setCategory] = useState<Category>('brunch');
  const [groupKey, setGroupKey] = useState<GroupKey>('plate');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [priceText, setPriceText] = useState('');
  const [tag, setTag] = useState('');
  const [imageUrl, setImageUrl] = useState('');
  const [sortOrder, setSortOrder] = useState('');
  const [visible, setVisible] = useState(true);
  const [error, setError] = useState('');

  const titleRef = useRef<HTMLInputElement | null>(null);

  // 시트가 열릴 때 폼 초기화 (수정 / 신규 + AI 미리 채우기)
  useEffect(() => {
    if (!open) return;
    const nextCat: Category = item?.category ?? prefill?.category ?? defaultCategory;
    const fallbackGroup = GROUPS[nextCat][0].key;
    const nextGroup: GroupKey =
      item && isGroupKeyOf(nextCat, item.group_key) ? item.group_key : fallbackGroup;

    setCategory(nextCat);
    setGroupKey(nextGroup);
    setTitle(item?.title ?? prefill?.title ?? '');
    setDescription(item?.description ?? prefill?.description ?? '');
    setPriceText(item?.price_text ?? '');
    setTag(item?.tag ?? '');
    setImageUrl(item?.image_url ?? '');
    setSortOrder(item ? String(item.sort_order) : '');
    setVisible(item ? item.is_visible : true);
    setError('');

    const focusTimer = setTimeout(() => titleRef.current?.focus(), 60);
    return () => clearTimeout(focusTimer);
  }, [open, item, prefill, defaultCategory]);

  // 배경 스크롤 잠금 + Escape 닫기
  useEffect(() => {
    if (!open) return;
    document.documentElement.classList.add('sheet-open');
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !isSaving) onClose();
    };
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.documentElement.classList.remove('sheet-open');
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [open, isSaving, onClose]);

  if (!open) return null;

  function changeCategory(next: Category) {
    setCategory(next);
    setGroupKey(GROUPS[next][0].key);
    setError('');
  }

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (isSaving) return;

    const trimmedTitle = title.trim();
    if (!trimmedTitle) {
      setError('메뉴 이름을 입력해 주세요.');
      titleRef.current?.focus();
      return;
    }
    if (trimmedTitle.length > 120) {
      setError('메뉴 이름은 120자 이내로 입력해 주세요.');
      return;
    }

    const trimmedDesc = description.trim();
    if (trimmedDesc.length > 400) {
      setError('설명은 400자 이내로 입력해 주세요.');
      return;
    }

    const trimmedPrice = priceText.trim();
    if (trimmedPrice.length > 40) {
      setError('가격 · 이용 안내는 40자 이내로 입력해 주세요.');
      return;
    }

    const trimmedTag = tag.trim();
    if (trimmedTag.length > 30) {
      setError('태그는 30자 이내로 입력해 주세요.');
      return;
    }

    const trimmedImage = imageUrl.trim();
    if (trimmedImage.length > 300) {
      setError('이미지 주소는 300자 이내로 입력해 주세요.');
      return;
    }

    let parsedSort: number | null = null;
    if (sortOrder.trim() !== '') {
      const n = Number(sortOrder);
      if (!Number.isInteger(n) || n < 0 || n > 99999) {
        setError('정렬 순서는 0~99999 사이의 정수로 입력해 주세요.');
        return;
      }
      parsedSort = n;
    }

    if (!isGroupKeyOf(category, groupKey)) {
      setError('세부 그룹을 선택해 주세요.');
      return;
    }

    setError('');
    const saveError = await onSave({
      category,
      group_key: groupKey,
      title: trimmedTitle,
      description: trimmedDesc,
      price_text: trimmedPrice,
      tag: trimmedTag,
      image_url: trimmedImage,
      is_visible: visible,
      sort_order: parsedSort,
    });
    if (saveError) setError(saveError);
  }

  return (
    <>
      <div
        className="fixed inset-0 z-[60] bg-[var(--scrim)]"
        onClick={() => {
          if (!isSaving) onClose();
        }}
        aria-hidden="true"
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="editor-sheet-title"
        className="sheet-panel fixed bottom-0 left-0 right-0 z-[70] mx-auto max-h-[90svh] w-full max-w-[600px] overflow-y-auto rounded-t-[28px] border border-b-0 border-line bg-surface px-5 pb-[calc(20px+env(safe-area-inset-bottom))] pt-2.5 text-ink shadow-lg"
      >
        <div className="mx-auto mb-2.5 h-[5px] w-[42px] rounded-full bg-lineStrong" aria-hidden="true" />
        <div className="mb-3.5 flex items-center justify-between gap-2.5">
          <h2
            id="editor-sheet-title"
            className="m-0 text-[1.32rem] font-extrabold tracking-[-0.02em] text-ink"
          >
            {item ? '메뉴 수정' : '메뉴 추가'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            disabled={isSaving}
            aria-label="닫기"
            className="grid h-11 w-11 place-items-center rounded-full text-ink active:bg-fill disabled:opacity-50"
          >
            <Icon name="x" className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} noValidate>
          {/* 카테고리 */}
          <div className="mb-3.5 flex min-w-0 flex-col gap-[7px]">
            <span className="text-[0.84rem] font-bold text-ink2" id="editor-cat-label">
              카테고리
            </span>
            <div
              className="grid grid-cols-3 gap-2"
              role="radiogroup"
              aria-labelledby="editor-cat-label"
            >
              {(['brunch', 'drawing', 'promotion'] as Category[]).map((c) => {
                const active = category === c;
                return (
                  <label
                    key={c}
                    className={`relative flex min-h-12 cursor-pointer flex-col items-center justify-center gap-[3px] rounded-field px-1.5 py-1.5 text-center text-[0.78rem] font-bold leading-[1.25] transition-colors focus-within:ring-2 focus-within:ring-accent min-[520px]:text-[0.86rem] ${
                      active ? 'bg-accent text-white' : 'bg-fill text-ink2'
                    }`}
                  >
                    <input
                      type="radio"
                      name="category"
                      value={c}
                      checked={active}
                      onChange={() => changeCategory(c)}
                      className="sr-only"
                    />
                    <Icon
                      name={c === 'brunch' ? 'coffee' : c === 'drawing' ? 'pencil' : 'image'}
                      className="h-[17px] w-[17px]"
                    />
                    <span>{CATEGORY_LABELS[c]}</span>
                  </label>
                );
              })}
            </div>
          </div>

          {/* 세부 그룹 */}
          <div className="mb-3.5 flex min-w-0 flex-col gap-[7px]">
            <label className="text-[0.84rem] font-bold text-ink2" htmlFor="editor-group">
              세부 그룹
            </label>
            <div className="relative">
              <select
                id="editor-group"
                value={groupKey}
                onChange={(e) => setGroupKey(e.target.value as GroupKey)}
                className={`${INPUT_CLASS} appearance-none pr-10`}
              >
                {GROUPS[category].map((g) => (
                  <option key={g.key} value={g.key}>
                    {g.label}
                  </option>
                ))}
              </select>
              <Icon
                name="chevron-down"
                className="pointer-events-none absolute right-3 top-1/2 h-[18px] w-[18px] -translate-y-1/2 text-muted"
              />
            </div>
          </div>

          {/* 메뉴 이름 */}
          <div className="mb-3.5 flex min-w-0 flex-col gap-[7px]">
            <label className="text-[0.84rem] font-bold text-ink2" htmlFor="editor-title">
              {category === 'promotion'
                ? '전시·이벤트 이름'
                : category === 'drawing'
                  ? '프로그램 이름'
                  : '메뉴 이름'}{' '}
              <span className="text-danger">*</span>
            </label>
            <input
              ref={titleRef}
              id="editor-title"
              type="text"
              maxLength={120}
              autoComplete="off"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder={
                category === 'promotion'
                  ? '예: 12월 무료전시 — 작가명'
                  : category === 'drawing'
                    ? '예: 캔버스 아크릴 드로잉'
                    : '예: 시그니처 브런치 플레이트'
              }
              className={INPUT_CLASS}
            />
            {item?.is_sample && (
              <p className="m-0 mt-0.5 text-[0.78rem] leading-[1.55] text-muted">
                예시 항목입니다. 실제 메뉴로 고쳐 저장하면 &lsquo;예시&rsquo; 표시가 사라집니다.
              </p>
            )}
          </div>

          {/* 설명 */}
          <div className="mb-3.5 flex min-w-0 flex-col gap-[7px]">
            <label className="text-[0.84rem] font-bold text-ink2" htmlFor="editor-desc">
              설명
            </label>
            <textarea
              id="editor-desc"
              maxLength={400}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder={
                category === 'promotion'
                  ? '기간·혜택·참여 방법을 적어 주세요.'
                  : '메뉴나 체험에 대한 짧은 소개를 적어 주세요.'
              }
              className={TEXTAREA_CLASS}
            />
          </div>

          {/* 가격 · 태그 */}
          <div className="mb-3.5 grid grid-cols-1 gap-3 min-[520px]:grid-cols-2">
            <div className="flex min-w-0 flex-col gap-[7px]">
              <label className="text-[0.84rem] font-bold text-ink2" htmlFor="editor-price">
                가격 · 이용 안내
              </label>
              <input
                id="editor-price"
                type="text"
                maxLength={40}
                autoComplete="off"
                value={priceText}
                onChange={(e) => setPriceText(e.target.value)}
                placeholder="비워 두면 '가격 미정'"
                className={INPUT_CLASS}
              />
            </div>
            <div className="flex min-w-0 flex-col gap-[7px]">
              <label className="text-[0.84rem] font-bold text-ink2" htmlFor="editor-tag">
                태그 (선택)
              </label>
              <input
                id="editor-tag"
                type="text"
                maxLength={30}
                autoComplete="off"
                value={tag}
                onChange={(e) => setTag(e.target.value)}
                placeholder={
                  category === 'promotion'
                    ? '예: 11월 무료전시, 리뷰 이벤트, 겨울 한정'
                    : '예: 예약 필수, 신메뉴'
                }
                className={INPUT_CLASS}
              />
            </div>
          </div>

          {/* 이미지 */}
          <div className="mb-3.5 flex min-w-0 flex-col gap-[7px]">
            <label className="text-[0.84rem] font-bold text-ink2" htmlFor="editor-image">
              이미지 (선택)
            </label>
            <input
              id="editor-image"
              type="text"
              maxLength={300}
              autoComplete="off"
              value={imageUrl}
              onChange={(e) => setImageUrl(e.target.value)}
              placeholder="/images/event-mini-drawing.jpg 또는 https://..."
              className={INPUT_CLASS}
            />
            <div
              role="group"
              aria-label="업로드된 이미지 선택"
              className="grid max-h-[196px] grid-cols-4 gap-1.5 overflow-y-auto rounded-field bg-fill p-2 min-[520px]:grid-cols-6"
            >
              <button
                type="button"
                onClick={() => setImageUrl('')}
                aria-pressed={imageUrl.trim() === ''}
                className={`grid aspect-square min-h-11 place-items-center overflow-hidden rounded-[10px] bg-surface text-[0.74rem] font-bold transition-shadow ${
                  imageUrl.trim() === ''
                    ? 'text-accent-text ring-2 ring-accent'
                    : 'text-muted'
                }`}
              >
                없음
              </button>
              {IMAGE_LIBRARY.map((im) => {
                const on = imageUrl.trim() === im.src;
                return (
                  <button
                    key={im.src}
                    type="button"
                    title={im.label}
                    aria-label={im.label}
                    aria-pressed={on}
                    onClick={() => setImageUrl(im.src)}
                    className={`relative aspect-square min-h-11 overflow-hidden rounded-[10px] bg-surface transition-shadow active:scale-[0.96] ${
                      on ? 'ring-2 ring-accent' : ''
                    }`}
                  >
                    <img
                      src={im.src}
                      alt=""
                      loading="lazy"
                      decoding="async"
                      className="block h-full w-full object-cover object-top"
                    />
                  </button>
                );
              })}
            </div>
            <p className="m-0 text-[0.78rem] leading-[1.55] text-muted">
              아래 이미지를 누르면 바로 선택됩니다. Supabase Storage에 올린 이미지 주소를 직접
              붙여넣어도 됩니다.
            </p>
          </div>

          {/* 정렬 순서 */}
          <div className="mb-3.5 flex min-w-0 flex-col gap-[7px]">
            <label className="text-[0.84rem] font-bold text-ink2" htmlFor="editor-sort">
              정렬 순서 (선택)
            </label>
            <input
              id="editor-sort"
              type="number"
              inputMode="numeric"
              min={0}
              max={99999}
              step={10}
              value={sortOrder}
              onChange={(e) => setSortOrder(e.target.value)}
              placeholder="비워 두면 같은 그룹의 맨 뒤에 자동 배치"
              className={INPUT_CLASS}
            />
            <p className="m-0 text-[0.78rem] leading-[1.55] text-muted">
              같은 그룹 안에서 작은 숫자가 먼저 보입니다.
            </p>
          </div>

          {/* 홈페이지 노출 스위치 */}
          <div className="mb-3.5 flex items-center justify-between gap-3 rounded-[16px] bg-fill px-4 py-3">
            <span className="text-[0.9rem] font-bold text-ink" id="editor-visible-label">
              홈페이지에 노출
            </span>
            <button
              type="button"
              role="switch"
              aria-checked={visible}
              aria-labelledby="editor-visible-label"
              onClick={() => setVisible((v) => !v)}
              className="toggle-btn"
            >
              <span
                aria-hidden="true"
                className={`text-xs font-extrabold tracking-[0.02em] ${
                  visible ? 'text-accent-text' : 'text-muted'
                }`}
              >
                {visible ? 'ON' : 'OFF'}
              </span>
              <span className="toggle-track" aria-hidden="true" />
            </button>
          </div>

          {error && (
            <p
              role="alert"
              className="m-0 mb-2.5 flex items-start gap-1.5 text-[0.84rem] font-bold leading-[1.5] text-danger"
            >
              <Icon name="alert-circle" className="mt-0.5 h-[17px] w-[17px]" />
              <span>{error}</span>
            </p>
          )}

          <div className="mt-2 flex gap-2.5">
            <button
              type="button"
              onClick={onClose}
              disabled={isSaving}
              className="inline-flex min-h-12 flex-1 items-center justify-center rounded-btn bg-fill px-5 text-[0.9375rem] font-bold text-ink transition-colors hover:bg-fillStrong active:scale-[0.97] disabled:opacity-50"
            >
              취소
            </button>
            <button
              type="submit"
              disabled={isSaving}
              className="inline-flex min-h-12 flex-1 items-center justify-center rounded-btn bg-accent px-5 text-[0.9375rem] font-bold text-white transition-colors hover:bg-accent-press active:scale-[0.97] disabled:cursor-not-allowed disabled:opacity-60"
            >
              {isSaving ? '저장 중…' : '저장'}
            </button>
          </div>
        </form>
      </div>
    </>
  );
}
