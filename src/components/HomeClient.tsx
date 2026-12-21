'use client';

import Link from 'next/link';
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { Icon, type IconName } from '@/components/Icon';
import { copyText, selectElementText } from '@/lib/clipboard';
import {
  extractClosingTime,
  formatClosedChip,
  formatHoursRange,
  withObjectParticle,
} from '@/lib/format';
import {
  DEFAULT_SETTINGS,
  DRAWING_BANNER_ICONS,
  DRAWING_SUB_TEXT,
  GALLERY,
  GROUP_HIGHLIGHTS,
  GROUP_PROGRAMS,
  GROUPS,
  groupLabel,
} from '@/lib/seed';
import type { Category, GroupKey, MenuItem, SiteSettings } from '@/lib/types';

interface HomeClientProps {
  items: MenuItem[];
  settings: SiteSettings;
}

type BrunchFilter = 'recommended' | 'all' | GroupKey;

const GROUP_PROGRAM_LABELS = ['찾아가는 클래스', '매장 단체 체험', '공간 대관'];

const INQUIRY_PROGRAMS = [
  { value: '찾아가는 힐링 아트 클래스', label: '찾아가는 힐링 아트' },
  { value: '프리미엄 단체 체험 & 비전 드로잉', label: '단체 체험 · 비전 드로잉' },
  { value: '공간 대관 & 행사 운영', label: '공간 대관 · 행사' },
];

/** 브런치 '추천' 칩 기준 — BEST · SIGNATURE 태그가 붙은 메뉴만 모읍니다. */
function isRecommended(it: Pick<MenuItem, 'tag'>): boolean {
  if (!it.tag) return false;
  return it.tag
    .toUpperCase()
    .split(/[/·,|]/)
    .some((token) => {
      const t = token.trim();
      return t === 'BEST' || t === 'SIGNATURE';
    });
}

function fmtDateKo(v: string): string {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(v || '');
  if (!m) return '';
  return `${m[1]}년 ${parseInt(m[2], 10)}월 ${parseInt(m[3], 10)}일`;
}

function buildInquiryText(program: string, countRaw: string, dateRaw: string): string {
  const n = parseInt(countRaw, 10);
  const date = fmtDateKo(dateRaw);
  const lines = ['[메종디아트카페 단체 체험 문의]', `· 희망 프로그램: ${program}`];
  if (!Number.isNaN(n) && n > 0) lines.push(`· 예상 인원: ${n}명`);
  if (date) lines.push(`· 희망일: ${date}`);
  lines.push('가능한 시간대와 견적 안내 부탁드립니다.');
  return lines.join('\n');
}

/** 네이버 예약 버튼 — 링크가 비어 있으면 안내 토스트를 띄우는 버튼으로 대체 */
function BookingCta({
  bookingUrl,
  onMissing,
  className,
  children,
}: {
  bookingUrl: string;
  onMissing: () => void;
  className: string;
  children: ReactNode;
}) {
  if (bookingUrl && /^https?:\/\//i.test(bookingUrl)) {
    return (
      <a href={bookingUrl} target="_blank" rel="noopener noreferrer" className={className}>
        {children}
      </a>
    );
  }
  return (
    <button type="button" onClick={onMissing} className={className}>
      {children}
    </button>
  );
}

function PhotoRail({
  photos,
  caption,
  poster = false,
  heading,
  hint = '옆으로 넘겨 보세요',
}: {
  photos: { src: string; caption: string }[];
  caption: string;
  poster?: boolean;
  heading: string;
  hint?: string;
}) {
  return (
    <div className="rail-block" aria-label={caption}>
      <div className="rail-head">
        <h3 className="rail-title">{heading}</h3>
        <p className="rail-hint">{hint}</p>
      </div>
      <div className="photo-rail">
        {photos.map((p) => (
          <figure key={p.src} className={`photo-card ${poster ? 'is-poster' : ''}`}>
            <img
              src={p.src}
              alt={`메종디아트카페 ${p.caption}`}
              loading="lazy"
              decoding="async"
            />
            <figcaption>{p.caption}</figcaption>
          </figure>
        ))}
      </div>
    </div>
  );
}

function MenuRow({ it }: { it: MenuItem }) {
  return (
    <li className="menu-row">
      {it.image_url ? (
        <img
          className="menu-thumb"
          src={it.image_url}
          alt=""
          loading="lazy"
          decoding="async"
        />
      ) : (
        <span className="menu-thumb menu-thumb-empty" aria-hidden="true">
          <Icon name="coffee" />
        </span>
      )}
      <div className="menu-main">
        <div className="menu-line">
          <span className="menu-name">
            {it.title}
            {it.tag && (
              <span className="menu-tags">
                <span className="tag-chip sm">{it.tag}</span>
              </span>
            )}
          </span>
          <span className={`menu-price ${it.price_text ? '' : 'is-unset'}`}>
            {it.price_text || '가격 미정'}
          </span>
        </div>
        {it.description && <p className="menu-desc">{it.description}</p>}
      </div>
    </li>
  );
}

function EmptyState({
  icon,
  text,
  action,
}: {
  icon: IconName;
  text: string;
  action?: ReactNode;
}) {
  return (
    <div className="empty">
      <Icon name={icon} />
      <p>{text}</p>
      {action ?? (
        <Link href="/admin" className="btn soft btn-sm">
          관리로 이동
        </Link>
      )}
    </div>
  );
}

export default function HomeClient({ items, settings }: HomeClientProps) {
  const [activeCat, setActiveCat] = useState<Category>('brunch');
  const [brunchFilter, setBrunchFilter] = useState<BrunchFilter>('recommended');
  const [copied, setCopied] = useState(false);
  const [phoneCopied, setPhoneCopied] = useState(false);
  const [inquiryCopied, setInquiryCopied] = useState(false);
  const [inqProgram, setInqProgram] = useState(INQUIRY_PROGRAMS[0].value);
  const [inqCount, setInqCount] = useState('10');
  const [inqDate, setInqDate] = useState('');
  const [toast, setToast] = useState<string | null>(null);
  const [scrolled, setScrolled] = useState(false);

  const toastTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const copyTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const phoneCopyTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const inqCopyTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const addressRef = useRef<HTMLParagraphElement | null>(null);
  const tabBrunchRef = useRef<HTMLButtonElement | null>(null);
  const tabDrawingRef = useRef<HTMLButtonElement | null>(null);
  const mainRef = useRef<HTMLElement | null>(null);
  const progressRef = useRef<HTMLSpanElement | null>(null);
  const heroParallaxRef = useRef<HTMLDivElement | null>(null);
  const prefersReducedRef = useRef(false);

  // V3 시안처럼 마지막으로 보던 탭을 같은 세션 동안 기억
  useEffect(() => {
    try {
      const saved = window.sessionStorage.getItem('mda_tab');
      if (saved === 'drawing') setActiveCat('drawing');
    } catch {
      /* sessionStorage를 쓸 수 없는 환경은 기본 탭 유지 */
    }
  }, []);

  useEffect(
    () => () => {
      if (toastTimer.current) clearTimeout(toastTimer.current);
      if (copyTimer.current) clearTimeout(copyTimer.current);
      if (phoneCopyTimer.current) clearTimeout(phoneCopyTimer.current);
      if (inqCopyTimer.current) clearTimeout(inqCopyTimer.current);
    },
    [],
  );

  // 스크롤 리빌은 JS가 켜진 뒤에만 숨김 상태를 적용 → JS 없이도 항상 보임
  useEffect(() => {
    document.documentElement.classList.add('js-reveal');
    try {
      prefersReducedRef.current = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    } catch {
      prefersReducedRef.current = false;
    }
    return () => {
      document.documentElement.classList.remove('js-reveal');
    };
  }, []);

  // 읽기 진행 바 + 헤더 그림자 + 히어로 사진 패럴랙스
  useEffect(() => {
    let ticking = false;
    const run = () => {
      ticking = false;
      const y = window.scrollY || window.pageYOffset || 0;
      const max = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      if (progressRef.current) {
        progressRef.current.style.transform = `scaleX(${Math.min(1, Math.max(0, y / max)).toFixed(4)})`;
      }
      setScrolled((prev) => {
        const next = y > 10;
        return prev === next ? prev : next;
      });
      if (heroParallaxRef.current && !prefersReducedRef.current) {
        const shift = Math.min(28, Math.max(0, y * 0.045));
        heroParallaxRef.current.style.transform = `translate3d(0, ${shift.toFixed(1)}px, 0)`;
      }
    };
    const onScroll = () => {
      if (ticking) return;
      ticking = true;
      if (typeof window.requestAnimationFrame === 'function') window.requestAnimationFrame(run);
      else window.setTimeout(run, 16);
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    onScroll();
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
    };
  }, []);

  // IntersectionObserver 스크롤 리빌 (탭·메뉴 필터 변경 때마다 새 요소 관찰)
  useEffect(() => {
    const root = mainRef.current;
    if (!root) return;
    const els = Array.from(root.querySelectorAll<HTMLElement>('[data-reveal]:not(.is-in)'));
    if (els.length === 0) return;
    if (prefersReducedRef.current || typeof IntersectionObserver === 'undefined') {
      els.forEach((el) => el.classList.add('is-in'));
      return;
    }
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((en) => {
          if (en.isIntersecting) {
            en.target.classList.add('is-in');
            io.unobserve(en.target);
          }
        });
      },
      { threshold: 0.12, rootMargin: '0px 0px -6% 0px' },
    );
    els.forEach((el) => {
      if (!el.style.getPropertyValue('--reveal-delay')) {
        const d = el.dataset.delay;
        el.style.setProperty('--reveal-delay', `${d ? parseInt(d, 10) : 0}ms`);
      }
      io.observe(el);
    });
    // 안전장치: 이미 화면 안에 있는데 관찰자가 놓친 요소는 잠시 뒤 확실히 보여줍니다.
    const fallback = window.setTimeout(() => {
      els.forEach((el) => {
        if (el.classList.contains('is-in')) return;
        const r = el.getBoundingClientRect();
        if (r.width > 0 && r.height > 0 && r.top < window.innerHeight && r.bottom > -80) {
          el.classList.add('is-in');
        }
      });
    }, 900);
    return () => {
      io.disconnect();
      window.clearTimeout(fallback);
    };
  }, [items, activeCat, brunchFilter]);

  const showToast = useCallback((message: string, ms = 2200) => {
    if (toastTimer.current) clearTimeout(toastTimer.current);
    setToast(message);
    toastTimer.current = setTimeout(() => {
      setToast(null);
      toastTimer.current = null;
    }, ms);
  }, []);

  const selectCat = useCallback((cat: Category) => {
    setActiveCat(cat);
    try {
      window.sessionStorage.setItem('mda_tab', cat);
    } catch {
      /* ignore */
    }
  }, []);

  const onTabKeyDown = useCallback(
    (e: React.KeyboardEvent<HTMLDivElement>) => {
      if (!['ArrowRight', 'ArrowLeft', 'Home', 'End'].includes(e.key)) return;
      e.preventDefault();
      let next: Category;
      if (e.key === 'Home') next = 'brunch';
      else if (e.key === 'End') next = 'drawing';
      else next = activeCat === 'brunch' ? 'drawing' : 'brunch';
      selectCat(next);
      (next === 'brunch' ? tabBrunchRef : tabDrawingRef).current?.focus();
    },
    [activeCat, selectCat],
  );

  const visibleItems = useMemo(
    () =>
      items
        .filter((it) => it.is_visible)
        .slice()
        .sort((a, b) => a.sort_order - b.sort_order),
    [items],
  );

  const brunchItems = useMemo(
    () => visibleItems.filter((it) => it.category === 'brunch'),
    [visibleItems],
  );
  const drawingItems = useMemo(
    () => visibleItems.filter((it) => it.category === 'drawing'),
    [visibleItems],
  );
  const exhibitionItems = useMemo(
    () => visibleItems.filter((it) => it.category === 'promotion' && it.group_key === 'exhibition'),
    [visibleItems],
  );
  const eventItems = useMemo(
    () => visibleItems.filter((it) => it.category === 'promotion' && it.group_key === 'event'),
    [visibleItems],
  );
  const promotionCount = exhibitionItems.length + eventItems.length;
  const recommendedItems = useMemo(() => brunchItems.filter(isRecommended), [brunchItems]);
  const hasSample = useMemo(() => brunchItems.some((it) => it.is_sample), [brunchItems]);

  // 하이라이트 스트립: 노출 중인 '월별 무료전시' 1건 + '진행 이벤트' 최대 2건 (전시가 없으면 이벤트 최대 3건)
  const highlightPicks = useMemo(() => {
    if (exhibitionItems.length > 0) {
      return [...exhibitionItems.slice(0, 1), ...eventItems.slice(0, 2)];
    }
    return eventItems.slice(0, 3);
  }, [exhibitionItems, eventItems]);

  const closedChip = formatClosedChip(settings.closed_day);
  const parkingChip = settings.parking.includes('무료') ? '전용 무료 주차' : settings.parking;
  const closingTime = extractClosingTime(settings.drawing_note);
  const weekdayHours = formatHoursRange(settings.hours_weekday);
  const weekendHours = formatHoursRange(settings.hours_weekend);

  const bookingUrl = (settings.naver_booking_url ?? '').trim();
  const phoneText = (settings.contact_phone ?? '').trim() || DEFAULT_SETTINGS.contact_phone;
  const telHref = `tel:${phoneText.replace(/[^0-9+\-]/g, '')}`;
  const smsDigits = phoneText.replace(/[^0-9]/g, '');
  const onMissingBooking = useCallback(() => {
    showToast('관리자 화면의 사이트 정보에서 네이버 예약 링크를 입력하면 바로 연결됩니다.', 3400);
  }, [showToast]);

  // 지도 검색 링크 — 주소 끝에 붙은 브랜드명은 빼고 도로명 주소로 검색
  const mapQuery = useMemo(() => {
    const raw = settings.address.trim();
    const brand = settings.brand_name.trim();
    if (brand && raw.endsWith(brand)) return raw.slice(0, -brand.length).trim() || raw;
    return raw;
  }, [settings.address, settings.brand_name]);
  const naverMapHref = `https://map.naver.com/p/search/${encodeURIComponent(mapQuery)}`;
  const kakaoMapHref = `https://map.kakao.com/link/search/${encodeURIComponent(mapQuery)}`;

  const drawingBannerItems = useMemo(() => {
    const note = settings.drawing_note.trim() || DEFAULT_SETTINGS.drawing_note;
    const parts = note
      .split('·')
      .map((s) => s.trim())
      .filter(Boolean);
    const source = parts.length > 0 ? parts : DEFAULT_SETTINGS.drawing_note.split('·').map((s) => s.trim());
    return source.map((label, idx) => ({
      label,
      icon: DRAWING_BANNER_ICONS[idx % DRAWING_BANNER_ICONS.length] as IconName,
    }));
  }, [settings.drawing_note]);

  const inquiryText = useMemo(
    () => buildInquiryText(inqProgram, inqCount, inqDate),
    [inqProgram, inqCount, inqDate],
  );
  const smsHref = `sms:${smsDigits}?&body=${encodeURIComponent(inquiryText)}`;

  const markCopied = useCallback(() => {
    setCopied(true);
    showToast('주소가 복사되었어요.');
    if (copyTimer.current) clearTimeout(copyTimer.current);
    copyTimer.current = setTimeout(() => {
      setCopied(false);
      copyTimer.current = null;
    }, 1800);
  }, [showToast]);

  const copyAddress = useCallback(async () => {
    const text = settings.address;
    const ok = await copyText(text);
    if (ok) {
      markCopied();
      return;
    }
    selectElementText(addressRef.current);
    showToast('주소를 선택했어요. 길게 눌러 복사해 주세요.', 3200);
  }, [markCopied, settings.address, showToast]);

  const copyPhone = useCallback(async () => {
    const ok = await copyText(phoneText);
    if (!ok) {
      showToast(`전화번호를 길게 눌러 복사해 주세요: ${phoneText}`, 3200);
      return;
    }
    setPhoneCopied(true);
    showToast('전화번호가 복사되었어요.');
    if (phoneCopyTimer.current) clearTimeout(phoneCopyTimer.current);
    phoneCopyTimer.current = setTimeout(() => {
      setPhoneCopied(false);
      phoneCopyTimer.current = null;
    }, 1800);
  }, [phoneText, showToast]);

  const copyInquiry = useCallback(async () => {
    const ok = await copyText(inquiryText);
    if (!ok) {
      showToast('문의 문구를 길게 눌러 복사해 주세요.', 3200);
      return;
    }
    setInquiryCopied(true);
    showToast('문의 문구가 복사되었어요. 문자로 보내 주세요.');
    if (inqCopyTimer.current) clearTimeout(inqCopyTimer.current);
    inqCopyTimer.current = setTimeout(() => {
      setInquiryCopied(false);
      inqCopyTimer.current = null;
    }, 1800);
  }, [inquiryText, showToast]);

  const isBrunch = activeCat === 'brunch';
  const brandEn = settings.brand_name_en || "MAISON D'ART";

  // 빠른 요약 (사진 썸네일을 곁들인 4칸 카드)
  const quickFacts: { icon: IconName; title: string; sub: string; img: string }[] = [
    {
      icon: 'calendar',
      title: '네이버 예약제',
      sub: `드로잉 예약 마감 ${closingTime}`,
      img: '/images/drink-einspanner.jpg',
    },
    {
      icon: 'pencil',
      title: '1인 1체험 · 2시간',
      sub: '기본 코칭과 마무리까지',
      img: '/images/drawing-canvas-work.jpg',
    },
    {
      icon: 'car',
      title: parkingChip,
      sub: '썬골프 건물 1층 주차장',
      img: '/images/store-exterior.jpg',
    },
    {
      icon: 'clock',
      title: closedChip,
      sub: `평일 ${weekdayHours} · 주말 ${weekendHours}`,
      img: '/images/store-brunch-table.jpg',
    },
  ];

  // 이모지 + 실제 사진 pill 마퀴
  const marqueeItems: { key: string; emoji?: string; img?: string; label: string }[] = [
    { key: 'brunch', emoji: '🥐', img: '/images/menu-brunch-plate.jpg', label: `브런치 메뉴 ${brunchItems.length}종` },
    { key: 'drawing', emoji: '🎨', img: '/images/drawing-canvas-work.jpg', label: `드로잉 프로그램 ${drawingItems.length}종` },
    { key: 'exhibition', emoji: '🖼️', label: '월별 무료전시' },
    { key: 'cream-latte', emoji: '☕', img: '/images/drink-cream-latte.jpg', label: '메종 시그니처 크림라떼' },
    { key: 'parking', emoji: '🅿️', label: '전용 무료 주차' },
    { key: 'sms', emoji: '💬', label: '단체 체험 문자 문의' },
    { key: 'view', emoji: '🗺️', img: '/images/store-interior-wide.jpg', label: '부산 기장 일광 · 통창 풍경' },
    { key: 'refill', emoji: '🖌️', label: '미완성 작품 재방문 50% 할인' },
  ];

  const groupPillIcons: IconName[] = ['check-circle', 'coffee', 'car', 'list'];

  const faqItems: { q: string; a: ReactNode }[] = [
    {
      q: '예약은 어떻게 하나요?',
      a: `네이버 예약에서 시간을 선택해 예약할 수 있습니다. 드로잉 예약 마감은 ${closingTime}이며, 당일 예약은 희망 체험 1시간 전까지 가능합니다.`,
    },
    {
      q: '주차는 되나요?',
      a: '네, 썬골프 건물 1층에 있는 카페 앞 전용 무료 주차장을 이용하실 수 있습니다.',
    },
    {
      q: '운영 시간과 휴무는 언제인가요?',
      a: `평일 ${weekdayHours}, 주말 ${weekendHours} 운영하며 휴무일은 ${settings.closed_day}입니다.`,
    },
    {
      q: '드로잉 체험은 어떻게 진행되나요?',
      a: '모든 체험은 1인 1체험 · 기본 2시간으로 운영되며 기본 코칭과 마무리를 도와드립니다. 외부 음료 반입은 금지됩니다.',
    },
    {
      q: '미완성 작품은 어떻게 하나요?',
      a: '미완성 작품을 가지고 재방문하시면 체험비의 50% 할인으로 이어서 완성하실 수 있습니다.',
    },
    {
      q: '단체 체험·대관 문의는 어떻게 하나요?',
      a: (
        <>
          전화 <a href={telHref}>{phoneText}</a> 또는 문자로 문의해 주세요. 학교·기관·모임·워크숍을 위한
          찾아가는 힐링 아트 클래스, 단체 체험·비전 드로잉, 공간 대관·행사를 제안해 드립니다.
        </>
      ),
    },
  ];

  return (
    <>
      <div className="scroll-progress" aria-hidden="true">
        <span ref={progressRef} />
      </div>

      {/* ── Top bar ─────────────────────────────────────────────── */}
      <header
        className={`topbar topbar-glass sticky top-0 z-50 border-b border-line ${
          scrolled ? 'topbar-scrolled' : ''
        }`}
      >
        <div className="wrap topbar-in">
          <a className="brand" href="#top" aria-label="메종디아트카페 처음으로">
            <span className="brand-name">{brandEn}</span>
            <span className="brand-sub">{settings.brand_name} · 부산 기장</span>
          </a>
          <div className="topbar-actions">
            <a className="nav-link" href="#highlight">
              지금 진행 중
            </a>
            <a className="nav-link" href="#explore">
              메뉴 · 체험
            </a>
            <a className="nav-link" href="#events">
              전시 &amp; 이벤트
            </a>
            <a className="nav-link" href="#visit">
              오시는 길
            </a>
            <Link
              href="/admin"
              className="mode-btn"
              aria-label="메뉴 관리 화면으로 이동"
            >
              <Icon name="settings" />
              <span>관리</span>
            </Link>
            <BookingCta
              bookingUrl={bookingUrl}
              onMissing={onMissingBooking}
              className="btn primary btn-book"
            >
              <Icon name="calendar" />
              <span>예약</span>
            </BookingCta>
          </div>
        </div>
      </header>

      <main id="top" ref={mainRef}>
        {/* ── Full-bleed hero with bottom radius ─────────────────── */}
        <section className="hero" aria-labelledby="heroTitle">
          <div className="hero-frame">
            <div ref={heroParallaxRef} className="hero-photo-wrap">
              <img
                className="hero-photo"
                src="/images/store-hero-interior.jpg"
                width={1600}
                height={900}
                alt="초록빛 통창과 식물이 있는 메종디아트카페 매장 내부"
                decoding="async"
              />
            </div>
            <div className="hero-veil" aria-hidden="true" />
            <div className="hero-content">
              <p className="hero-wordmark">{brandEn}</p>
              <p className="hero-eyebrow">부산 기장 일광 · 브런치 &amp; 드로잉</p>
              <h1 id="heroTitle">
                <span className="hero-line">통창 풍경과 함께</span>
                <span className="hero-line">즐기는 브런치와 드로잉</span>
              </h1>
              <p className="hero-lead">
                부산 기장 일광의 넓은 전경 속에서 브런치로 여유를 채우고, 드로잉 체험으로 나만의 작품을
                완성해 보세요.
              </p>
              <div className="hero-ctas">
                <BookingCta
                  bookingUrl={bookingUrl}
                  onMissing={onMissingBooking}
                  className="btn primary"
                >
                  <Icon name="calendar" />
                  <span>네이버 예약</span>
                </BookingCta>
                <a className="btn white" href="#group">
                  <Icon name="user" />
                  <span>단체 체험 문의</span>
                </a>
              </div>
              <ul className="hero-chips" aria-label="운영 요약">
                <li>
                  <Icon name="calendar" />
                  {closedChip}
                </li>
                <li>
                  <Icon name="clock" />
                  평일 {weekdayHours} · 주말 {weekendHours}
                </li>
                <li>
                  <Icon name="car" />
                  {parkingChip}
                </li>
              </ul>
            </div>
            <div className="hero-mini-cards" aria-hidden="true">
              <figure>
                <img
                  src="/images/store-brunch-table.jpg"
                  alt=""
                  loading="lazy"
                  decoding="async"
                />
                <figcaption>창가 브런치</figcaption>
              </figure>
              <figure>
                <img
                  src="/images/store-drawing-table.jpg"
                  alt=""
                  loading="lazy"
                  decoding="async"
                />
                <figcaption>드로잉 테이블</figcaption>
              </figure>
            </div>
            <a className="hero-scroll" href="#highlight" aria-label="아래로 스크롤">
              <Icon name="chevron-down" />
            </a>
          </div>
        </section>

        {/* ── Top-placed highlight strip — 지금, 메종디아트에서 ─── */}
        {highlightPicks.length > 0 && (
          <section className="highlight" id="highlight" aria-labelledby="hlTitle">
            <div className="wrap">
              <div className="hl-shell" data-reveal>
                <div className="hl-head">
                  <div>
                    <p className="hl-live">
                      <span className="live-dot" aria-hidden="true" />
                      지금 진행 중
                    </p>
                    <h2 className="hl-title" id="hlTitle">
                      지금, 메종디아트에서
                    </h2>
                  </div>
                  <a className="hl-more" href="#events">
                    전체 혜택 보기
                    <Icon name="chevron-right" />
                  </a>
                </div>
                <div
                  className="hl-rail"
                  role="list"
                  aria-label="지금 진행 중인 전시와 이벤트"
                >
                  {highlightPicks.map((it) => (
                    <a
                      key={it.id}
                      role="listitem"
                      href={`#ev-${it.id}`}
                      className={`hl-card ${it.image_url ? 'has-photo' : ''}`}
                      aria-label={`${it.title} — 전시·이벤트에서 보기`}
                    >
                      {it.image_url && (
                        <img
                          className="hl-bg"
                          src={it.image_url}
                          alt=""
                          loading="lazy"
                          decoding="async"
                        />
                      )}
                      {!it.image_url && (
                        <span className="hl-fallback" aria-hidden="true">
                          <Icon name="calendar" />
                        </span>
                      )}
                      <span className="hl-body">
                        <span className="hl-tag">
                          {it.tag || groupLabel('promotion', it.group_key)}
                        </span>
                        <span className="hl-name">{it.title}</span>
                        <span className="hl-go">
                          자세히 보기
                          <Icon name="arrow-up-right" />
                        </span>
                      </span>
                    </a>
                  ))}
                </div>
              </div>
            </div>
          </section>
        )}

        {/* ── Intro claim + subtle photo backdrop ──────────────── */}
        <section className="intro" id="intro" aria-labelledby="introTitle">
          <div className="intro-backdrop" aria-hidden="true">
            <img
              src="/images/store-interior-window.jpg"
              alt=""
              loading="lazy"
              decoding="async"
            />
          </div>
          <div className="wrap">
            <p className="intro-eyebrow" data-reveal>
              메종디아트카페
            </p>
            <h2 id="introTitle" data-reveal data-delay="50">
              초록빛 통창 너머에서
              <br />
              브런치와 드로잉을 만나요
            </h2>
            <p className="intro-lead" data-reveal data-delay="100">
              부산 기장 일광읍, 통창 너머 초록 풍경과 함께 브런치를 즐기고 드로잉으로 나만의 작품을 남기는
              공간입니다. 월별 무료전시와 단체 체험도 함께 만나 보세요.
            </p>
            <div className="intro-ctas" data-reveal data-delay="150">
              <BookingCta
                bookingUrl={bookingUrl}
                onMissing={onMissingBooking}
                className="btn primary"
              >
                <Icon name="calendar" />
                <span>네이버 예약</span>
              </BookingCta>
              <a className="btn soft" href="#explore">
                <Icon name="coffee" />
                <span>메뉴 · 체험 보기</span>
              </a>
            </div>
          </div>
        </section>

        {/* ── Quick facts ───────────────────────────────────────── */}
        <section className="quickfacts" aria-label="운영 요약">
          <div className="wrap quickfacts-grid">
            {quickFacts.map((f, i) => (
              <div key={f.title} className="qf" data-reveal data-delay={i * 60}>
                <Icon name={f.icon} />
                <div className="qf-body">
                  <strong>{f.title}</strong>
                  <span>{f.sub}</span>
                </div>
                <img
                  className="qf-thumb"
                  src={f.img}
                  alt=""
                  loading="lazy"
                  decoding="async"
                />
              </div>
            ))}
          </div>
        </section>

        {/* ── Emoji + photo pill marquee ────────────────────────── */}
        <div className="marquee" aria-label="메종디아트카페 한눈에 보기">
          <div className="marquee-track">
            {[0, 1].map((gi) => (
              <ul
                key={gi}
                className="marquee-group"
                aria-hidden={gi === 1 ? 'true' : undefined}
              >
                {marqueeItems.map((m) => (
                  <li key={m.key} className="marquee-pill">
                    {m.img ? (
                      <img
                        className="marquee-thumb"
                        src={m.img}
                        alt=""
                        loading="lazy"
                        decoding="async"
                      />
                    ) : (
                      <span aria-hidden="true">{m.emoji}</span>
                    )}
                    {m.label}
                  </li>
                ))}
              </ul>
            ))}
          </div>
        </div>

        {/* ── Space bento gallery + blurred photo backdrop ─────── */}
        <section className="space" id="space" aria-labelledby="spaceTitle">
          <div className="space-backdrop" aria-hidden="true">
            <img src="/images/store-exterior.jpg" alt="" loading="lazy" decoding="async" />
          </div>
          <div className="wrap">
            <header className="section-head">
              <h2 id="spaceTitle" data-reveal>
                자연이 담긴 공간
              </h2>
              <p className="section-line" data-reveal data-delay="60">
                통창 너머로 시원하게 펼쳐지는 초록의 풍경.
              </p>
            </header>
            <div className="store-grid">
              {GALLERY.store.map((photo, i) => (
                <figure
                  key={photo.src}
                  className={i === 0 ? 'store-lead' : i === 6 ? 'store-wide' : undefined}
                  data-reveal
                  data-delay={Math.min(i, 7) * 55}
                >
                  <img
                    src={photo.src}
                    alt={`메종디아트카페 ${photo.caption}`}
                    loading="lazy"
                    decoding="async"
                  />
                  <figcaption>{photo.caption}</figcaption>
                </figure>
              ))}
            </div>
          </div>
        </section>

        {/* ── Explore: Brunch | Drawing ─────────────────────────── */}
        <section className="explore" id="explore" aria-label="브런치 카페와 드로잉 체험">
          <div className="wrap">
            <div className="cat-tabs-wrap">
              <div
                className="cat-tabs"
                role="tablist"
                aria-label="카테고리 선택"
                onKeyDown={onTabKeyDown}
              >
                <button
                  ref={tabBrunchRef}
                  type="button"
                  role="tab"
                  id="tab-brunch"
                  aria-selected={isBrunch}
                  aria-controls="panel-brunch"
                  tabIndex={isBrunch ? 0 : -1}
                  onClick={() => selectCat('brunch')}
                  className={`cat-tab ${isBrunch ? 'is-active' : ''}`}
                >
                  <Icon name="coffee" />
                  <span>브런치 카페</span>
                </button>
                <button
                  ref={tabDrawingRef}
                  type="button"
                  role="tab"
                  id="tab-drawing"
                  aria-selected={!isBrunch}
                  aria-controls="panel-drawing"
                  tabIndex={!isBrunch ? 0 : -1}
                  onClick={() => selectCat('drawing')}
                  className={`cat-tab ${!isBrunch ? 'is-active' : ''}`}
                >
                  <Icon name="pencil" />
                  <span>드로잉 체험</span>
                </button>
              </div>
            </div>

            {/* ── 브런치 카페 패널 ─────────────────────────────── */}
            <section
              className="cat-panel brunch-panel"
              id="panel-brunch"
              role="tabpanel"
              aria-labelledby="tab-brunch"
              hidden={!isBrunch}
            >
              <header className="panel-head">
                <h2>브런치 카페</h2>
                <p className="panel-line">좋은 재료로 정성껏 준비한 메뉴.</p>
                <p className="panel-body">
                  브런치 플레이트와 라이스·포케, 샌드위치·피자, 파스타부터 디저트와 음료까지
                  준비되어 있습니다. 매장 메뉴판에 안내된 실제 메뉴를 그대로 정리했습니다.
                </p>
              </header>

              <div className="brunch-mood" aria-label="대표 브런치와 음료 사진">
                {GALLERY.brunchMood.map((p, i) => (
                  <figure key={p.src} data-reveal data-delay={i * 60}>
                    <img
                      src={p.src}
                      alt={`메종디아트카페 ${p.caption}`}
                      loading="lazy"
                      decoding="async"
                    />
                    <figcaption>{p.caption}</figcaption>
                  </figure>
                ))}
              </div>

              <div className="brunch-chips" role="group" aria-label="브런치 메뉴 분류">
                <button
                  type="button"
                  className={`chip ${brunchFilter === 'recommended' ? 'is-active' : ''}`}
                  aria-pressed={brunchFilter === 'recommended'}
                  onClick={() => setBrunchFilter('recommended')}
                >
                  추천 <span className="chip-count">{recommendedItems.length}</span>
                </button>
                <button
                  type="button"
                  className={`chip ${brunchFilter === 'all' ? 'is-active' : ''}`}
                  aria-pressed={brunchFilter === 'all'}
                  onClick={() => setBrunchFilter('all')}
                >
                  전체 <span className="chip-count">{brunchItems.length}</span>
                </button>
                {GROUPS.brunch.map((g) => {
                  const n = brunchItems.filter((it) => it.group_key === g.key).length;
                  return (
                    <button
                      key={g.key}
                      type="button"
                      className={`chip ${brunchFilter === g.key ? 'is-active' : ''}`}
                      aria-pressed={brunchFilter === g.key}
                      onClick={() => setBrunchFilter(g.key)}
                    >
                      {g.label} <span className="chip-count">{n}</span>
                    </button>
                  );
                })}
              </div>

              {brunchFilter === 'recommended' && (
                <p className="brunch-hint">
                  <Icon name="star" />
                  <span>
                    BEST · SIGNATURE 표시가 붙은 메뉴만 먼저 모았습니다. 전체 메뉴는 ‘전체’에서 볼 수
                    있어요.
                  </span>
                </p>
              )}

              <p className="sample-note">
                <Icon name="info" />
                <span>
                  매장에 게시된 <strong>실제 메뉴판 사진</strong>에서 메뉴명과 가격을 그대로
                  옮겼습니다. 시즌·매장 사정에 따라 달라질 수 있으며, 상단 <strong>관리</strong>에서
                  언제든 추가·수정·숨김할 수 있습니다.
                  {hasSample && ' ‘예시 항목’ 표시가 있는 메뉴는 관리자에서 실제 메뉴로 바꿔 주세요.'}
                </span>
              </p>

              <PhotoRail
                photos={GALLERY.menuPosters}
                caption="매장 메뉴판 사진"
                heading="매장 메뉴판 사진으로 보기"
                poster
              />

              {brunchItems.length === 0 ? (
                <EmptyState
                  icon="coffee"
                  text="지금은 표시할 브런치 메뉴가 없습니다. 관리자 화면에서 새 메뉴를 추가하거나 노출을 켜 주세요."
                />
              ) : brunchFilter === 'recommended' ? (
                recommendedItems.length > 0 ? (
                  <div className="recommend-grid">
                    {recommendedItems.map((it, idx) => (
                      <article
                        key={it.id}
                        className="rec-card"
                        data-reveal
                        data-delay={Math.min(idx, 5) * 60}
                      >
                        {it.image_url ? (
                          <img
                            className="rec-thumb"
                            src={it.image_url}
                            alt={`메종디아트카페 ${it.title}`}
                            loading="lazy"
                            decoding="async"
                          />
                        ) : (
                          <div className="rec-thumb rec-thumb-empty" aria-hidden="true">
                            <Icon name="coffee" />
                          </div>
                        )}
                        <div className="rec-body">
                          <div className="rec-top">
                            {it.tag && <span className="tag-chip">{it.tag}</span>}
                            <span className={`menu-price ${it.price_text ? '' : 'is-unset'}`}>
                              {it.price_text || '가격 미정'}
                            </span>
                          </div>
                          <h3>{it.title}</h3>
                          {it.description && <p>{it.description}</p>}
                          <span className="rec-group">{groupLabel('brunch', it.group_key)}</span>
                        </div>
                      </article>
                    ))}
                  </div>
                ) : (
                  <EmptyState
                    icon="star"
                    text="지금은 추천 표시(BEST · SIGNATURE)가 붙은 메뉴가 없습니다. ‘전체’에서 모든 메뉴를 볼 수 있어요."
                    action={
                      <button
                        type="button"
                        className="btn soft btn-sm"
                        onClick={() => setBrunchFilter('all')}
                      >
                        전체 메뉴 보기
                      </button>
                    }
                  />
                )
              ) : (
                <div className="brunch-groups">
                  {GROUPS.brunch.map((g, gi) => {
                    if (brunchFilter !== 'all' && brunchFilter !== g.key) return null;
                    const groupItems = brunchItems.filter((it) => it.group_key === g.key);
                    if (groupItems.length === 0) return null;
                    return (
                      <section
                        key={g.key}
                        className="menu-group"
                        data-reveal
                        data-delay={Math.min(gi, 5) * 60}
                      >
                        <h3 className="group-title">
                          <span>{g.label}</span>
                          <span className="group-count">{groupItems.length}</span>
                        </h3>
                        <ul className="menu-list">
                          {groupItems.map((it) => (
                            <MenuRow key={it.id} it={it} />
                          ))}
                        </ul>
                      </section>
                    );
                  })}
                </div>
              )}
            </section>

            {/* ── 드로잉 & 힐링아트 패널 (다크) ──────────────── */}
            <section
              className="cat-panel drawing-panel"
              id="panel-drawing"
              role="tabpanel"
              aria-labelledby="tab-drawing"
              hidden={isBrunch}
            >
              <header className="draw-head">
                <img
                  className="draw-head-img"
                  src="/images/drawing-gallery-easels.jpg"
                  alt=""
                  loading="lazy"
                  decoding="async"
                />
                <div className="draw-head-veil" aria-hidden="true" />
                <div className="draw-head-content">
                  <h2>드로잉 &amp; 힐링아트</h2>
                  <p className="panel-line">캔버스에 색을 채우며 온전히 몰입하는 시간.</p>
                  <p className="panel-body">
                    힐링아트 체험부터 원데이 클래스, 스페셜 프로그램까지 취향에 맞게 선택할 수
                    있습니다.
                  </p>
                </div>
              </header>

              <ul className="drawing-banner" aria-label="드로잉 체험 운영 안내">
                {drawingBannerItems.map((b) => (
                  <li key={b.label}>
                    <Icon name={b.icon} />
                    <span>{b.label}</span>
                  </li>
                ))}
              </ul>
              <p className="drawing-sub">{DRAWING_SUB_TEXT}</p>

              <PhotoRail
                photos={GALLERY.drawingPosters}
                caption="드로잉 체험 프로그램 포스터"
                heading="드로잉 체험 프로그램 & 가격"
                poster
              />
              <PhotoRail
                photos={GALLERY.drawingPhotos}
                caption="실제 드로잉 체험 사진"
                heading="실제 드로잉 체험 사진"
              />

              <div className="panel-cta">
                <p>
                  드로잉 체험은 네이버 예약으로 편하게 예약하시고, 단체·원데이 클래스는 전화로
                  문의해 주세요.
                </p>
                <BookingCta
                  bookingUrl={bookingUrl}
                  onMissing={onMissingBooking}
                  className="btn primary"
                >
                  <Icon name="calendar" />
                  <span>네이버 예약</span>
                </BookingCta>
                <a href={telHref} className="btn soft">
                  <Icon name="link" />
                  <span>전화 문의</span>
                </a>
              </div>

              {drawingItems.length > 0 ? (
                <div className="drawing-groups">
                  {GROUPS.drawing.map((g) => {
                    const groupItems = drawingItems.filter((it) => it.group_key === g.key);
                    if (groupItems.length === 0) return null;
                    return (
                      <section key={g.key} className="draw-group">
                        <h3 className="group-title">
                          <Icon name={g.icon ?? 'pencil'} />
                          <span>{g.label}</span>
                          <span className="group-count">{groupItems.length}</span>
                        </h3>
                        <div className="draw-grid">
                          {groupItems.map((it, idx) => (
                            <article
                              key={it.id}
                              className="draw-card"
                              data-reveal
                              data-delay={Math.min(idx, 5) * 70}
                            >
                              {it.image_url ? (
                                <img
                                  className="draw-thumb"
                                  src={it.image_url}
                                  alt={`메종디아트카페 ${it.title}`}
                                  loading="lazy"
                                  decoding="async"
                                />
                              ) : (
                                <div className="draw-thumb draw-thumb-empty" aria-hidden="true">
                                  <Icon name={g.icon ?? 'pencil'} />
                                </div>
                              )}
                              <h4>{it.title}</h4>
                              {it.description && <p>{it.description}</p>}
                              {(it.tag || it.price_text) && (
                                <div className="card-foot">
                                  {it.tag && <span className="tag-chip">{it.tag}</span>}
                                  {it.price_text && (
                                    <span className="card-price">{it.price_text}</span>
                                  )}
                                </div>
                              )}
                            </article>
                          ))}
                        </div>
                      </section>
                    );
                  })}
                </div>
              ) : (
                <EmptyState
                  icon="pencil"
                  text="지금은 표시할 드로잉 프로그램이 없습니다. 관리자 화면에서 프로그램을 추가하거나 노출을 켜 주세요."
                />
              )}
            </section>
          </div>
        </section>

        {/* ── Monthly free exhibition & events archive ─────────── */}
        <section id="events" className="events-section" aria-labelledby="eventsTitle">
          <div className="events-backdrop" aria-hidden="true">
            <img src="/images/event-mini-drawing.jpg" alt="" loading="lazy" decoding="async" />
          </div>
          <div className="wrap">
            <header className="section-head">
              <h2 id="eventsTitle" data-reveal>
                전시 &amp; 이벤트
              </h2>
              <p className="section-line" data-reveal data-delay="60">
                월별 무료전시와 지금 진행 중 이벤트를 한곳에서 확인해 보세요.
              </p>
            </header>

            <div className="events-list">
              {exhibitionItems.map((it, idx) => (
                <article
                  key={it.id}
                  id={`ev-${it.id}`}
                  className={`exhibit-card ${it.image_url ? '' : 'no-img'}`}
                  data-reveal
                  data-delay={Math.min(idx, 3) * 70}
                >
                  {it.image_url && (
                    <img
                      src={it.image_url}
                      loading="lazy"
                      decoding="async"
                      alt={`${it.tag ? `${it.tag} · ` : ''}${it.title}`}
                    />
                  )}
                  <div className="exhibit-body">
                    <span className="eyebrow">
                      <Icon name="image" />
                      {it.tag || groupLabel('promotion', it.group_key)}
                    </span>
                    <h3>{it.title}</h3>
                    {it.price_text && <p className="exhibit-sub">{it.price_text}</p>}
                    {it.description && <p className="exhibit-desc">{it.description}</p>}
                  </div>
                </article>
              ))}

              {eventItems.length > 0 && (
                <div className="event-grid">
                  {eventItems.map((it, idx) => (
                    <article
                      key={it.id}
                      id={`ev-${it.id}`}
                      className="event-card"
                      data-reveal
                      data-delay={Math.min(idx, 5) * 70}
                    >
                      <div className="event-poster">
                        {it.image_url ? (
                          <img
                            src={it.image_url}
                            loading="lazy"
                            decoding="async"
                            alt={it.title}
                          />
                        ) : (
                          <div className="event-poster-empty" aria-hidden="true">
                            <Icon name="calendar" />
                          </div>
                        )}
                        {it.tag && <span className="event-badge">{it.tag}</span>}
                      </div>
                      <div className="event-body">
                        <h3>{it.title}</h3>
                        {it.price_text && <p className="event-price">{it.price_text}</p>}
                        {it.description && <p>{it.description}</p>}
                      </div>
                    </article>
                  ))}
                </div>
              )}
            </div>

            {promotionCount === 0 && (
              <EmptyState
                icon="calendar"
                text="지금은 표시할 전시·이벤트가 없습니다. 관리자 화면에서 새 전시·이벤트를 추가하거나 노출을 켜 주세요."
              />
            )}
          </div>
        </section>

        {/* ── Group experience — full-black section ────────────── */}
        <section id="group" className="group" aria-labelledby="groupTitle">
          <div className="wrap">
            <header className="group-head">
              <span className="group-kicker" data-reveal>
                <Icon name="user" />
                TOGETHER · 단체 체험
              </span>
              <h2 id="groupTitle" data-reveal data-delay="30">
                특별한 날을 완성하는
                <br />
                단체 체험 &amp; 공간 대관
              </h2>
              <p className="group-lead" data-reveal data-delay="60">
                학교, 기관, 모임, 워크숍까지 인원과 목적에 맞춘 프로그램을 제안합니다. 넓은 공간에서
                브런치와 드로잉을 함께 즐겨보세요.
              </p>
              <ul className="group-pills" data-reveal data-delay="110">
                {GROUP_HIGHLIGHTS.map((h, i) => (
                  <li key={h}>
                    <Icon name={groupPillIcons[i] ?? 'check-circle'} />
                    {h}
                  </li>
                ))}
              </ul>
            </header>

            <div className="group-programs">
              {GROUP_PROGRAMS.map((prog, i) => (
                <article
                  key={prog.title}
                  className="group-program"
                  data-reveal
                  data-delay={i * 70}
                >
                  <span className="gp-label">{GROUP_PROGRAM_LABELS[i] ?? '단체 프로그램'}</span>
                  <h3>{prog.title}</h3>
                  <p>{prog.description}</p>
                </article>
              ))}
            </div>

            <div className="group-media">
              <figure className="group-photo" data-reveal>
                <img
                  src="/images/group-portrait-class.jpg"
                  loading="lazy"
                  decoding="async"
                  alt="메종디아트카페 단체 인물화 드로잉 체험"
                />
                <figcaption>단체 인물화 드로잉 · 함께 그리는 시간</figcaption>
              </figure>
              <figure className="group-photo" data-reveal data-delay="70">
                <img
                  src="/images/group-portrait-wall.jpg"
                  loading="lazy"
                  decoding="async"
                  alt="메종디아트카페 단체 체험에서 완성된 작품들"
                />
                <figcaption>완성된 단체 작품들</figcaption>
              </figure>
            </div>

            <div className="inquiry" id="group-inquiry" data-reveal>
              <h3>문의 문구 만들기</h3>
              <p>프로그램과 인원을 고르면 문자로 보낼 문의 문구를 바로 만들어 드려요.</p>

              <div className="seg-radio" role="radiogroup" aria-label="희망 프로그램">
                {INQUIRY_PROGRAMS.map((p) => (
                  <label key={p.value}>
                    <input
                      type="radio"
                      name="inqProgram"
                      value={p.value}
                      checked={inqProgram === p.value}
                      onChange={() => setInqProgram(p.value)}
                    />
                    <span>{p.label}</span>
                  </label>
                ))}
              </div>

              <div className="field-row">
                <div className="field">
                  <label className="field-label" htmlFor="inq-count">
                    예상 인원
                  </label>
                  <input
                    id="inq-count"
                    type="number"
                    min={1}
                    max={500}
                    step={1}
                    inputMode="numeric"
                    value={inqCount}
                    onChange={(e) => setInqCount(e.target.value)}
                  />
                </div>
                <div className="field">
                  <label className="field-label" htmlFor="inq-date">
                    희망일 (선택)
                  </label>
                  <input
                    id="inq-date"
                    type="date"
                    value={inqDate}
                    onChange={(e) => setInqDate(e.target.value)}
                  />
                </div>
              </div>

              <pre className="inquiry-text" aria-live="polite">
                {inquiryText}
              </pre>

              <div className="inquiry-actions">
                <a className="btn primary" href={smsHref}>
                  <Icon name="message" />
                  <span>문자로 바로 보내기</span>
                </a>
                <button type="button" className="btn soft" onClick={() => void copyInquiry()}>
                  <Icon name={inquiryCopied ? 'check' : 'link'} />
                  <span>{inquiryCopied ? '복사됨' : '문의 문구 복사'}</span>
                </button>
                <a className="btn ghost" href={telHref}>
                  <Icon name="link" />
                  <span>단체 체험 문의 · {phoneText}</span>
                </a>
                <BookingCta
                  bookingUrl={bookingUrl}
                  onMissing={onMissingBooking}
                  className="btn ghost"
                >
                  <Icon name="calendar" />
                  <span>네이버 예약</span>
                </BookingCta>
              </div>
              <p className="inquiry-hint">
                [문자로 바로 보내기]를 누르면 휴대폰 문자 앱에 문의 문구가 함께 입력됩니다. 문자 앱이
                열리지 않으면 [문의 문구 복사] 후 문자에 붙여넣어 보내 주세요.
              </p>
            </div>
          </div>
        </section>

        {/* ── Visit & guide (cream band + photo texture) ───────── */}
        <section className="visit" id="visit" aria-labelledby="visitTitle">
          <div className="visit-texture" aria-hidden="true">
            <img src="/images/store-front.jpg" alt="" loading="lazy" decoding="async" />
          </div>
          <div className="wrap">
            <header className="section-head">
              <h2 id="visitTitle" data-reveal>
                오시는 길
              </h2>
              <p className="section-line" data-reveal data-delay="60">
                썬골프 건물 1층, 전용 무료 주차장을 이용하실 수 있습니다.
              </p>
            </header>

            <div className="visit-grid">
              <article className="visit-card is-wide" data-reveal>
                <h3>
                  <Icon name="calendar" />
                  예약 · 단체 문의
                </h3>
                <p className="contact-phone">{phoneText}</p>
                <p>
                  네이버 예약은 아래 버튼에서 바로, 단체 체험·출강·행사 문의는 전화나 문자로 편하게
                  연락해 주세요.
                </p>
                <div className="visit-actions">
                  <BookingCta
                    bookingUrl={bookingUrl}
                    onMissing={onMissingBooking}
                    className="btn primary"
                  >
                    <Icon name="calendar" />
                    <span>네이버 예약하기</span>
                  </BookingCta>
                  <a href={telHref} className="btn soft">
                    <Icon name="link" />
                    <span>전화 걸기</span>
                  </a>
                  <button type="button" className="btn ghost" onClick={() => void copyPhone()}>
                    <Icon name={phoneCopied ? 'check' : 'link'} />
                    <span>{phoneCopied ? '복사됨' : '전화번호 복사'}</span>
                  </button>
                </div>
              </article>

              <article className="visit-card is-wide" data-reveal data-delay="70">
                <h3>
                  <Icon name="map-pin" />
                  주소 &amp; 길찾기
                </h3>
                <p className="address-text" ref={addressRef}>
                  {settings.address}
                </p>
                <p className="place-note">
                  <Icon name="car" />
                  <span>썬골프 건물 1층, 전용 무료 주차장</span>
                </p>
                <div className="visit-actions">
                  <a
                    href={naverMapHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="btn primary"
                  >
                    <Icon name="navigation" />
                    <span>네이버 지도</span>
                  </a>
                  <a
                    href={kakaoMapHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="btn soft"
                  >
                    <Icon name="map-pin" />
                    <span>카카오맵</span>
                  </a>
                  <button type="button" className="btn ghost" onClick={() => void copyAddress()}>
                    <Icon name={copied ? 'check' : 'link'} />
                    <span>{copied ? '복사됨' : '주소 복사'}</span>
                  </button>
                </div>
              </article>

              <article className="visit-card" data-reveal>
                <h3>
                  <Icon name="clock" />
                  운영 시간
                </h3>
                <dl className="info-list">
                  <div>
                    <dt>평일</dt>
                    <dd>{weekdayHours}</dd>
                  </div>
                  <div>
                    <dt>주말</dt>
                    <dd>{weekendHours}</dd>
                  </div>
                  <div>
                    <dt>휴무</dt>
                    <dd>{settings.closed_day}</dd>
                  </div>
                  <div>
                    <dt>드로잉 예약 마감</dt>
                    <dd>{closingTime}</dd>
                  </div>
                </dl>
              </article>

              <article className="visit-card" data-reveal data-delay="70">
                <h3>
                  <Icon name="car" />
                  주차
                </h3>
                <p>
                  {withObjectParticle(settings.parking)} 편하게 이용하실 수 있습니다. 썬골프 건물 1층에
                  있습니다.
                </p>
                <p className="place-note">
                  <Icon name="car" />
                  <span>썬골프 건물 1층, 전용 무료 주차장</span>
                </p>
              </article>

              <article className="visit-card is-wide" data-reveal data-delay="140">
                <h3>
                  <Icon name="pencil" />
                  드로잉 체험 안내
                </h3>
                <ul className="guide-list">
                  <li>
                    <Icon name="check-circle" />
                    <span>1인 1체험 · 2시간 기준으로 운영</span>
                  </li>
                  <li>
                    <Icon name="check-circle" />
                    <span>네이버 예약제 · 예약 마감 {closingTime}</span>
                  </li>
                  <li>
                    <Icon name="check-circle" />
                    <span>당일 예약은 희망 체험 1시간 전까지</span>
                  </li>
                  <li>
                    <Icon name="check-circle" />
                    <span>외부 음료 반입 금지 · 미완성 작품 재방문 시 체험비 50% 할인</span>
                  </li>
                </ul>
              </article>
            </div>
          </div>
        </section>

        {/* ── FAQ — black accordion ─────────────────────────────── */}
        <section className="faq" id="faq" aria-labelledby="faqTitle">
          <div className="wrap">
            <div className="faq-head">
              <h2 id="faqTitle" data-reveal>
                자주 묻는 질문
              </h2>
              <a href={telHref}>
                <Icon name="link" />
                전화 문의 · {phoneText}
              </a>
            </div>
            <div className="faq-list">
              {faqItems.map((f) => (
                <details key={f.q} className="faq-item">
                  <summary>
                    {f.q}
                    <Icon name="chevron-right" />
                  </summary>
                  <div className="faq-a">
                    <p>{f.a}</p>
                  </div>
                </details>
              ))}
            </div>
          </div>
        </section>

        {/* ── Closing CTA + footer (soft green/cream + photo texture) ── */}
        <footer className="closing-footer">
          <div className="closing-photo" aria-hidden="true">
            <img src="/images/store-interior-wide.jpg" alt="" loading="lazy" decoding="async" />
          </div>
          <div className="closing-cta" data-reveal>
            <p className="closing-eyebrow">{brandEn} · 부산 기장 일광</p>
            <h2 className="closing-line">
              오늘, 당신의 일상에
              <br />
              초록과 예술을 더해보세요.
            </h2>
            <div className="closing-actions">
              <BookingCta
                bookingUrl={bookingUrl}
                onMissing={onMissingBooking}
                className="btn primary btn-xl"
              >
                <Icon name="calendar" />
                <span>네이버 예약</span>
              </BookingCta>
              <a href={telHref} className="btn white btn-xl">
                <Icon name="link" />
                <span>전화 문의</span>
              </a>
            </div>
          </div>

          <div className="wrap foot">
            <div className="foot-top">
              <div>
                <p className="foot-brand">{brandEn}</p>
                <p>
                  {settings.brand_name} · {settings.address}
                </p>
                <p>
                  평일 {weekdayHours} · 주말 {weekendHours} · {settings.closed_day}
                </p>
                <p>{phoneText}</p>
              </div>
              <nav className="foot-links" aria-label="바로 가기">
                <a href="#highlight">지금 진행 중</a>
                <a href="#space">공간</a>
                <a href="#explore">브런치 · 드로잉</a>
                <a href="#events">전시 &amp; 이벤트</a>
                <a href="#group">단체 체험</a>
                <a href="#visit">오시는 길</a>
                <a href="#faq">자주 묻는 질문</a>
                <Link href="/admin">관리자</Link>
              </nav>
            </div>
            <p className="foot-note">
              메종디아트카페 · 실제 매장·메뉴·드로잉·전시 사진을 반영한 홈페이지입니다. 메뉴·가격·전시·
              이벤트·예약 정보는 관리자 화면에서 수정할 수 있습니다.
            </p>
          </div>
        </footer>
      </main>

      {/* ── Sticky bottom CTA bar ──────────────────────────────── */}
      <nav className="cta-bar" aria-label="빠른 예약 · 단체 문의">
        <div className="cta-bar-in">
          <a href={telHref} className="btn soft">
            <Icon name="user" />
            <span>단체 문의</span>
          </a>
          <BookingCta
            bookingUrl={bookingUrl}
            onMissing={onMissingBooking}
            className="btn primary"
          >
            <Icon name="calendar" />
            <span>네이버 예약</span>
          </BookingCta>
        </div>
      </nav>

      {toast && (
        <div className="toast-pill toast-pop" role="status" aria-live="polite">
          {toast}
        </div>
      )}
    </>
  );
}
