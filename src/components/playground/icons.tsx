/**
 * 「AI 상상 놀이터」 인라인 SVG 아이콘 — 외부 아이콘 라이브러리 없이 직접 작은 선 아이콘.
 * 모두 장식용(aria-hidden)이며, 버튼에는 보이는 글자나 aria-label 을 따로 붙입니다.
 */
import type { ReactNode, SVGProps } from 'react';

type IconProps = { size?: number; className?: string; filled?: boolean };

function Svg({ size = 16, className, children, filled, ...rest }: IconProps & SVGProps<SVGSVGElement> & { children: ReactNode }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill={filled ? 'currentColor' : 'none'}
      stroke="currentColor"
      strokeWidth={filled ? 1.6 : 2}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
      className={className}
      {...rest}
    >
      {children}
    </svg>
  );
}

export function HeartIcon({ filled = false, ...p }: IconProps) {
  return (
    <Svg {...p} filled={filled}>
      <path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1.1-1.1a5.5 5.5 0 0 0-7.8 7.8l1.1 1.1L12 21.3l7.8-7.8 1.1-1.1a5.5 5.5 0 0 0-.1-7.8Z" />
    </Svg>
  );
}

export function ShareIcon(p: IconProps) {
  return (
    <Svg {...p}>
      <path d="M7 17 17 7" />
      <path d="M8 7h9v9" />
    </Svg>
  );
}

export function ClipboardIcon(p: IconProps) {
  return (
    <Svg {...p}>
      <rect x="6" y="4" width="12" height="17" rx="2.5" />
      <path d="M9 4.5V3.8A1.3 1.3 0 0 1 10.3 2.5h3.4A1.3 1.3 0 0 1 15 3.8v.7" />
      <path d="M9.2 11h5.6M9.2 15h5.6" />
    </Svg>
  );
}

export function EyeIcon(p: IconProps) {
  return (
    <Svg {...p}>
      <path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12Z" />
      <circle cx="12" cy="12" r="3" />
    </Svg>
  );
}

export function ClockIcon(p: IconProps) {
  return (
    <Svg {...p}>
      <circle cx="12" cy="12" r="8.5" />
      <path d="M12 7.5V12l3 2" />
    </Svg>
  );
}

export function SearchIcon(p: IconProps) {
  return (
    <Svg {...p}>
      <circle cx="11" cy="11" r="6.5" />
      <path d="m16 16 4.2 4.2" />
    </Svg>
  );
}

export function CloseIcon(p: IconProps) {
  return (
    <Svg {...p}>
      <path d="M6 6l12 12M18 6 6 18" />
    </Svg>
  );
}

export function ChevronDownIcon(p: IconProps) {
  return (
    <Svg {...p}>
      <path d="m6 9 6 6 6-6" />
    </Svg>
  );
}

export function StarIcon({ filled = true, ...p }: IconProps) {
  return (
    <Svg {...p} filled={filled}>
      <path d="m12 3.2 2.7 5.6 6.1.9-4.4 4.3 1 6.1-5.4-2.9-5.4 2.9 1-6.1L3.2 9.7l6.1-.9L12 3.2Z" />
    </Svg>
  );
}

export function FlameIcon(p: IconProps) {
  return (
    <Svg {...p}>
      <path d="M12 21c3.9 0 6.5-2.6 6.5-6.2 0-2.4-1.3-4.3-2.9-5.9-.5 1.3-1.3 2.1-2.2 2.6.3-2.7-.8-5.8-3.7-8.5.1 2.7-1 4.6-2.5 6.6-1.2 1.6-1.8 3.2-1.8 5.2C5.4 18.4 8 21 12 21Z" />
    </Svg>
  );
}

export function SparklesIcon(p: IconProps) {
  return (
    <Svg {...p}>
      <path d="M12 3.5 13.6 8l4.4 1.6L13.6 11 12 15.5 10.4 11 6 9.6 10.4 8 12 3.5Z" />
      <path d="M18.5 14.5l.8 2 2 .8-2 .8-.8 2-.8-2-2-.8 2-.8.8-2Z" />
    </Svg>
  );
}

export function PlayIcon(p: IconProps) {
  return (
    <Svg {...p}>
      <rect x="3.5" y="5" width="17" height="14" rx="3" />
      <path d="m10.3 9.2 4.4 2.8-4.4 2.8V9.2Z" fill="currentColor" stroke="none" />
    </Svg>
  );
}

export function CoinsIcon(p: IconProps) {
  return (
    <Svg {...p}>
      <ellipse cx="12" cy="6.3" rx="6.5" ry="2.8" />
      <path d="M5.5 6.3v5.4c0 1.5 2.9 2.8 6.5 2.8s6.5-1.3 6.5-2.8V6.3" />
      <path d="M5.5 11.7v5.4c0 1.5 2.9 2.8 6.5 2.8s6.5-1.3 6.5-2.8v-5.4" />
    </Svg>
  );
}

export function BoltIcon(p: IconProps) {
  return (
    <Svg {...p}>
      <path d="M13 2.8 5.5 13.4h5.4L10.3 21l7.7-10.8h-5.5L13 2.8Z" />
    </Svg>
  );
}

export function GridIcon(p: IconProps) {
  return (
    <Svg {...p}>
      <rect x="4" y="4" width="6.5" height="6.5" rx="1.6" />
      <rect x="13.5" y="4" width="6.5" height="6.5" rx="1.6" />
      <rect x="4" y="13.5" width="6.5" height="6.5" rx="1.6" />
      <rect x="13.5" y="13.5" width="6.5" height="6.5" rx="1.6" />
    </Svg>
  );
}

export function ArrowRightIcon(p: IconProps) {
  return (
    <Svg {...p}>
      <path d="M4.5 12h14" />
      <path d="m13 6.5 5.5 5.5-5.5 5.5" />
    </Svg>
  );
}

export function ArrowUpRightIcon(p: IconProps) {
  return (
    <Svg {...p}>
      <path d="M7 17 17 7" />
      <path d="M8.5 7H17v8.5" />
    </Svg>
  );
}

/** 놀이터 심볼 — 브랜드 마크 (그라데이션 타일 안에 별·점) */
export function PlaygroundMark({ size = 36 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 40 40" aria-hidden="true" focusable="false">
      <defs>
        <linearGradient id="pgMarkBg" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#a855f7" />
          <stop offset="0.55" stopColor="#7c3aed" />
          <stop offset="1" stopColor="#db2777" />
        </linearGradient>
      </defs>
      <rect x="1" y="1" width="38" height="38" rx="11" fill="url(#pgMarkBg)" />
      <path
        d="M20 7.6l2.9 6.1 6.7 1-4.8 4.7 1.1 6.7-5.9-3.2-5.9 3.2 1.1-6.7-4.8-4.7 6.7-1L20 7.6Z"
        fill="#fff"
        fillOpacity="0.96"
      />
      <circle cx="30.5" cy="10" r="2.3" fill="#fde68a" />
      <circle cx="9.5" cy="30.5" r="1.8" fill="#f9a8d4" />
    </svg>
  );
}

const CATEGORY_GLYPH: Record<string, (p: IconProps) => JSX.Element> = {
  sparkles: SparklesIcon,
  play: PlayIcon,
  coins: CoinsIcon,
  bolt: BoltIcon,
  all: GridIcon,
};

export function CategoryGlyph({ name, size = 15 }: { name: string; size?: number }) {
  const G = CATEGORY_GLYPH[name] ?? GridIcon;
  return <G size={size} />;
}
