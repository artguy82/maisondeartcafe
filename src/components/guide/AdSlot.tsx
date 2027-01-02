'use client';

import { useEffect } from 'react';
import { AD_CONFIG, isSlotReady, slotUnit, type AdSlotKey } from '@/data/ads';
import s from '@/components/playground/playground.module.css';

type AdWindow = Window & { adsbygoogle?: unknown[] };

/** 애드센스 스크립트를 한 번만 불러온다 */
function ensureAdsenseScript(client: string) {
  const id = 'maisondeart-adsense-js';
  if (document.getElementById(id)) return;
  const script = document.createElement('script');
  script.id = id;
  script.async = true;
  script.crossOrigin = 'anonymous';
  script.src = `https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${encodeURIComponent(client)}`;
  document.head.appendChild(script);
}

/**
 * 광고 슬롯 — AD_CONFIG.enabled = false 이면 null 을 반환한다.
 * 꺼져 있을 때는 빈 칸·라벨·여백 없이 DOM 에 아무것도 남지 않는다.
 * 켜졌을 때만 "광고" 라벨과 <ins class="adsbygoogle"> 를 그리고, CLS 방지용 최소 높이를 잡는다.
 */
export default function AdSlot({ slot = 'inFeed' }: { slot?: AdSlotKey }) {
  const ready = isSlotReady(slot);
  const unit = slotUnit(slot);

  useEffect(() => {
    if (!ready) return;
    const client = AD_CONFIG.client as string;
    ensureAdsenseScript(client);
    try {
      const w = window as AdWindow;
      w.adsbygoogle = w.adsbygoogle || [];
      w.adsbygoogle.push({});
    } catch {
      /* 광고 스크립트가 막힌 환경(광고 차단기 등)에서는 조용히 넘어감 */
    }
  }, [ready]);

  if (!ready) return null;

  return (
    <aside
      className={s.adSlot}
      aria-label="광고"
      data-ad-slot-key={slot}
      style={{ minHeight: slot === 'top' ? 100 : 250 }}
    >
      <span className={s.adLabel}>광고</span>
      <ins
        className="adsbygoogle"
        style={{ display: 'block' }}
        data-ad-client={AD_CONFIG.client}
        data-ad-slot={unit}
        data-ad-format={slot === 'inFeed' && AD_CONFIG.feedLayoutKey ? 'fluid' : 'auto'}
        {...(slot === 'inFeed' && AD_CONFIG.feedLayoutKey
          ? { 'data-ad-layout-key': AD_CONFIG.feedLayoutKey }
          : {})}
      />
    </aside>
  );
}
