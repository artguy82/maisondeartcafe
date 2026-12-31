'use client';

import { useEffect } from 'react';
import { AD_CONFIG, isFeedAdsReady } from '@/data/ads';
import s from './hub.module.css';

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
 * 인피드 광고 슬롯 — AD_CONFIG.enabled = false 이면 null 을 반환한다.
 * 부모(GuideHub)는 isFeedAdsReady() 일 때만 이 컴포넌트를 감싸는 <li> 를 그리므로,
 * 꺼져 있을 때는 빈 칸조차 남지 않는다.
 */
export default function AdSlot() {
  useEffect(() => {
    if (!isFeedAdsReady()) return;
    const client = AD_CONFIG.client as string;
    ensureAdsenseScript(client);
    try {
      const w = window as AdWindow;
      w.adsbygoogle = w.adsbygoogle || [];
      w.adsbygoogle.push({});
    } catch {
      /* 광고 스크립트가 막힌 환경(광고 차단기 등)에서는 조용히 넘어감 */
    }
  }, []);

  if (!isFeedAdsReady()) return null;

  return (
    <aside className={s.adSlot} aria-label="광고">
      <span className={s.adLabel}>광고</span>
      <ins
        className="adsbygoogle"
        style={{ display: 'block' }}
        data-ad-client={AD_CONFIG.client}
        data-ad-slot={AD_CONFIG.feedSlot}
        data-ad-format={AD_CONFIG.feedLayoutKey ? 'fluid' : 'auto'}
        {...(AD_CONFIG.feedLayoutKey ? { 'data-ad-layout-key': AD_CONFIG.feedLayoutKey } : {})}
      />
    </aside>
  );
}
