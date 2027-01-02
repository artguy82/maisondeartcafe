'use client';

import { useRef, useState } from 'react';
import { copyText } from '@/lib/clipboard';
import s from './playground.module.css';

/** 상세 본문의 복사 블록 — 코드·프롬프트를 클립보드로 복사 */
export default function CopyBlock({ label, text }: { label?: string; text: string }) {
  const [done, setDone] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const onCopy = async () => {
    const ok = await copyText(text);
    if (!ok) return;
    setDone(true);
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => setDone(false), 1800);
  };

  return (
    <div className={s.copyBlock}>
      {label && <p className={s.copyLabel}>{label}</p>}
      <pre className={s.copyPre}>
        <code>{text}</code>
      </pre>
      <button
        type="button"
        className={s.copyBtn}
        onClick={onCopy}
        aria-label={`${label ?? '본문'} 복사`}
      >
        {done ? '복사됨' : '복사'}
      </button>
    </div>
  );
}
