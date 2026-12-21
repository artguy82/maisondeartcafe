'use client';

import { useEffect, useState } from 'react';
import { Icon } from '@/components/Icon';
import { DEFAULT_SETTINGS } from '@/lib/seed';
import type { SiteSettings, SiteSettingsValues } from '@/lib/types';

interface SettingsPanelProps {
  settings: SiteSettings | null;
  loading: boolean;
  saving: boolean;
  /** 성공 시 null, 실패 시 오류 메시지 반환 */
  onSave: (values: SiteSettingsValues) => Promise<string | null>;
}

const INPUT_CLASS =
  'min-h-12 w-full rounded-field border-0 bg-fill px-3.5 py-3 text-base text-ink placeholder:text-faint focus:bg-surface focus:outline-none focus:ring-2 focus:ring-accent';

const FIELD_META: {
  key: keyof SiteSettingsValues;
  label: string;
  placeholder: string;
  hint?: string;
  wide?: boolean;
}[] = [
  { key: 'brand_name', label: '브랜드 이름 (한국어)', placeholder: '메종디아트카페' },
  { key: 'brand_name_en', label: '브랜드 이름 (영문)', placeholder: "MAISON D'ART" },
  {
    key: 'address',
    label: '주소',
    placeholder: '부산광역시 기장군 일광읍 기장대로 1047-7 메종디아트카페',
    wide: true,
  },
  { key: 'hours_weekday', label: '평일 운영 시간', placeholder: '09:30~17:00' },
  { key: 'hours_weekend', label: '주말 운영 시간', placeholder: '10:00~17:00' },
  { key: 'closed_day', label: '휴무일', placeholder: '매주 화요일' },
  { key: 'parking', label: '주차 안내', placeholder: '카페 앞 전용 무료 주차장' },
  {
    key: 'drawing_note',
    label: '드로잉 체험 안내 배너',
    placeholder: '1인 1체험 · 2시간 기준 · 네이버 예약제 · 예약 마감 17:00',
    hint: '가운데 점(·)으로 항목을 나누면 홈페이지 파란 배너에 항목별로 표시됩니다.',
    wide: true,
  },
  {
    key: 'naver_booking_url',
    label: '네이버 예약 링크',
    placeholder: 'https://naver.me/... 또는 https://booking.naver.com/...',
    hint: '입력하면 히어로·단체 체험·하단 고정 바의 [네이버 예약] 버튼이 이 주소로 연결됩니다. (기본값: https://booking.naver.com/booking/13/bizes/1004799) 비워 두면 버튼에 안내 문구가 표시됩니다.',
    wide: true,
  },
  {
    key: 'contact_phone',
    label: '대표 전화번호 (단체·예약 문의)',
    placeholder: '0507-1381-5672',
    hint: '전화 문의 버튼(tel:)과 단체 체험 안내에 표시됩니다. 비워 두면 기본 번호(0507-1381-5672)가 쓰입니다.',
  },
];

function toValues(settings: SiteSettings | null): SiteSettingsValues {
  const source = settings ?? DEFAULT_SETTINGS;
  return {
    brand_name: source.brand_name,
    brand_name_en: source.brand_name_en,
    address: source.address,
    hours_weekday: source.hours_weekday,
    hours_weekend: source.hours_weekend,
    closed_day: source.closed_day,
    parking: source.parking,
    drawing_note: source.drawing_note,
    naver_booking_url: source.naver_booking_url ?? '',
    contact_phone: source.contact_phone ?? '',
  };
}

export function SettingsPanel({ settings, loading, saving, onSave }: SettingsPanelProps) {
  const [values, setValues] = useState<SiteSettingsValues>(() => toValues(settings));
  const [error, setError] = useState('');

  useEffect(() => {
    setValues(toValues(settings));
    setError('');
  }, [settings]);

  function update(key: keyof SiteSettingsValues, value: string) {
    setValues((prev) => ({ ...prev, [key]: value }));
  }

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (saving) return;

    const trimmed: SiteSettingsValues = {
      brand_name: values.brand_name.trim(),
      brand_name_en: values.brand_name_en.trim(),
      address: values.address.trim(),
      hours_weekday: values.hours_weekday.trim(),
      hours_weekend: values.hours_weekend.trim(),
      closed_day: values.closed_day.trim(),
      parking: values.parking.trim(),
      drawing_note: values.drawing_note.trim(),
      naver_booking_url: values.naver_booking_url.trim(),
      contact_phone: values.contact_phone.trim(),
    };

    if (!trimmed.brand_name || !trimmed.address) {
      setError('브랜드 이름과 주소는 비워 둘 수 없어요.');
      return;
    }
    if (trimmed.address.length > 200 || trimmed.drawing_note.length > 200) {
      setError('주소와 드로잉 안내 문구는 200자 이내로 입력해 주세요.');
      return;
    }
    if (trimmed.naver_booking_url && !/^https?:\/\//i.test(trimmed.naver_booking_url)) {
      setError('네이버 예약 링크는 https:// 로 시작하는 주소를 입력해 주세요.');
      return;
    }
    if (trimmed.naver_booking_url.length > 300) {
      setError('네이버 예약 링크는 300자 이내로 입력해 주세요.');
      return;
    }
    if (trimmed.contact_phone && !/^[0-9+\-\s()]{7,20}$/.test(trimmed.contact_phone)) {
      setError('대표 전화번호는 숫자와 - 로 입력해 주세요.');
      return;
    }

    setError('');
    const saveError = await onSave(trimmed);
    if (saveError) setError(saveError);
  }

  if (loading && !settings) {
    return (
      <p className="m-0 mt-5 rounded-card border border-line bg-surface p-5 text-[0.9rem] text-muted">
        사이트 정보를 불러오고 있어요…
      </p>
    );
  }

  return (
    <form
      onSubmit={handleSubmit}
      noValidate
      className="mt-5 flex min-w-0 flex-col gap-4 rounded-card border border-line bg-surface p-5 sm:p-6"
    >
      <div>
        <h2 className="m-0 mb-1.5 text-[1.0625rem] font-bold tracking-[-0.01em] text-ink">
          사이트 정보
        </h2>
        <p className="m-0 max-w-[62ch] text-[0.87rem] leading-[1.65] text-ink2">
          홈페이지의 히어로 요약 칩, 오시는 길 &amp; 운영 안내, 드로잉 배너, 그리고 예약·단체 문의 버튼에 쓰이는 값입니다. 저장하면
          최대 1분 안에 방문자 화면에 반영됩니다.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-3.5 min-[560px]:grid-cols-2">
        {FIELD_META.map((field) => (
          <div
            key={field.key}
            className={`flex min-w-0 flex-col gap-[7px] ${field.wide ? 'min-[560px]:col-span-2' : ''}`}
          >
            <label className="text-[0.84rem] font-bold text-ink2" htmlFor={`settings-${field.key}`}>
              {field.label}
            </label>
            <input
              id={`settings-${field.key}`}
              type="text"
              autoComplete="off"
              maxLength={200}
              value={values[field.key]}
              onChange={(e) => update(field.key, e.target.value)}
              placeholder={field.placeholder}
              className={INPUT_CLASS}
            />
            {field.hint && (
              <p className="m-0 text-[0.78rem] leading-[1.55] text-muted">{field.hint}</p>
            )}
          </div>
        ))}
      </div>

      {error && (
        <p
          role="alert"
          className="m-0 flex items-start gap-1.5 text-[0.84rem] font-bold leading-[1.5] text-danger"
        >
          <Icon name="alert-circle" className="mt-0.5 h-[17px] w-[17px]" />
          <span>{error}</span>
        </p>
      )}

      <div className="flex flex-wrap items-center justify-end gap-2.5">
        <button
          type="button"
          onClick={() => {
            setValues(toValues(settings));
            setError('');
          }}
          disabled={saving}
          className="inline-flex min-h-12 items-center justify-center rounded-btn bg-fill px-5 text-[0.9375rem] font-bold text-ink transition-colors hover:bg-fillStrong active:scale-[0.97] disabled:opacity-50"
        >
          되돌리기
        </button>
        <button
          type="submit"
          disabled={saving}
          className="inline-flex min-h-12 items-center justify-center rounded-btn bg-accent px-5 text-[0.9375rem] font-bold text-white transition-colors hover:bg-accent-press active:scale-[0.97] disabled:cursor-not-allowed disabled:opacity-60"
        >
          {saving ? '저장 중…' : '사이트 정보 저장'}
        </button>
      </div>
    </form>
  );
}
