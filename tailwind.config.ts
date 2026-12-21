import type { Config } from 'tailwindcss';

/** CSS 변수(RGB triplet)를 Tailwind 색상 토큰으로 연결 — 다크 모드는 globals.css에서 자동 전환됩니다. */
const rgb = (name: string) => `rgb(var(--${name}) / <alpha-value>)`;

const config: Config = {
  content: [
    './src/app/**/*.{ts,tsx}',
    './src/components/**/*.{ts,tsx}',
    './src/lib/**/*.{ts,tsx}',
  ],
  darkMode: 'media',
  theme: {
    extend: {
      colors: {
        canvas: rgb('canvas'),
        surface: rgb('surface'),
        surface2: rgb('surface-2'),
        fill: rgb('fill'),
        fillStrong: rgb('fill-strong'),
        ink: rgb('ink'),
        ink2: rgb('ink-2'),
        muted: rgb('muted'),
        faint: rgb('faint'),
        line: 'var(--line)',
        lineStrong: rgb('line-strong'),
        accent: {
          DEFAULT: rgb('accent'),
          press: rgb('accent-press'),
          text: rgb('accent-text'),
          soft: rgb('accent-soft'),
          soft2: rgb('accent-soft-2'),
        },
        /** V3 Pickle-inspired tokens — 크림 배경과 통창 풍경의 초록 */
        cream: rgb('cream-rgb'),
        green: {
          DEFAULT: rgb('green-rgb'),
          soft: rgb('green-soft-rgb'),
          bright: rgb('green-bright-rgb'),
        },
        danger: {
          DEFAULT: rgb('danger'),
          fill: rgb('danger-fill'),
          soft: rgb('danger-soft'),
        },
        ok: {
          DEFAULT: rgb('ok'),
          soft: rgb('ok-soft'),
        },
        seg: {
          DEFAULT: rgb('seg-bg'),
          active: rgb('seg-active-bg'),
          ink: rgb('seg-active-ink'),
        },
      },
      fontFamily: {
        sans: [
          '"Pretendard Variable"',
          'Pretendard',
          'system-ui',
          '-apple-system',
          'BlinkMacSystemFont',
          '"Segoe UI"',
          'Roboto',
          '"Apple SD Gothic Neo"',
          '"Noto Sans KR"',
          'sans-serif',
        ],
        display: ['Hahmlet', '"Pretendard Variable"', 'Pretendard', 'serif'],
      },
      borderRadius: {
        field: '14px',
        btn: '16px',
        card: '20px',
        'card-lg': '24px',
        'card-xl': '28px',
        '4xl': '32px',
      },
      boxShadow: {
        xs: 'var(--shadow-xs)',
        sm: 'var(--shadow-sm)',
        lg: 'var(--shadow-lg)',
      },
      backgroundImage: {
        hero: 'var(--hero-bg)',
        banner: 'var(--banner-bg)',
      },
    },
  },
  plugins: [],
};

export default config;
