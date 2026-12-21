/**
 * 히어로 일러스트 — 넓은 파노라마 창 너머로 펼쳐진 하늘·바다 풍경과
 * 커피, 크루아상, 이젤 위 캔버스가 놓인 카페 테이블 (플랫 벡터, 인라인 SVG).
 * 색은 globals.css의 --art-* 변수(.a-* 클래스)로 다크 모드에서도 자동 전환됩니다.
 */
export function HeroArt() {
  return (
    <svg
      className="hero-art absolute inset-0 block h-full w-full"
      viewBox="0 0 640 520"
      preserveAspectRatio="xMidYMid slice"
      role="img"
      aria-label="넓은 창 너머 하늘과 바다 풍경을 바라보며 커피와 크루아상, 이젤에 걸린 캔버스가 놓인 카페 테이블."
    >
      <defs>
        <clipPath id="mdaWindowClip">
          <rect x="40" y="36" width="560" height="310" rx="24" />
        </clipPath>
      </defs>

      {/* interior wall */}
      <rect x="0" y="0" width="640" height="520" className="a-wall" />

      {/* view through the panoramic window */}
      <g clipPath="url(#mdaWindowClip)">
        <rect x="40" y="36" width="560" height="310" className="a-sky" />
        <rect x="40" y="190" width="560" height="160" className="a-sky2" />
        <circle cx="486" cy="118" r="52" className="a-sun" opacity="0.22" />
        <circle cx="486" cy="118" r="32" className="a-sun" />
        <g className="a-cloud">
          <rect x="104" y="88" width="104" height="24" rx="12" />
          <rect x="130" y="72" width="54" height="24" rx="12" />
          <rect x="398" y="60" width="82" height="20" rx="10" />
          <rect x="424" y="48" width="42" height="20" rx="10" />
        </g>
        <path
          d="M292 132 q 9 -9 18 0 q 9 -9 18 0"
          fill="none"
          stroke="#FFFFFF"
          strokeWidth="4"
          strokeLinecap="round"
        />
        <path
          d="M40 252 C 110 216 178 234 242 248 C 306 262 362 226 430 242 C 490 256 550 240 600 248 L600 300 L40 300 Z"
          className="a-hill"
        />
        <path
          d="M40 278 C 116 254 186 268 254 280 C 324 292 390 268 458 280 C 514 288 562 280 600 284 L600 302 L40 302 Z"
          className="a-hill2"
        />
        <rect x="40" y="294" width="560" height="52" className="a-sea" />
        <g fill="none" className="a-wave" strokeWidth="4" strokeLinecap="round">
          <line x1="424" y1="308" x2="528" y2="308" />
          <line x1="456" y1="320" x2="562" y2="320" />
          <line x1="440" y1="332" x2="504" y2="332" />
        </g>
        <path d="M180 300 L180 272 L202 300 Z" fill="#FFFFFF" />
        <rect x="170" y="300" width="42" height="8" rx="4" className="a-frame" />
      </g>

      {/* window frame */}
      <rect
        x="40"
        y="36"
        width="560"
        height="310"
        rx="24"
        fill="none"
        className="a-frame-s"
        strokeWidth="14"
      />
      <rect x="220" y="36" width="12" height="310" className="a-frame" />
      <rect x="407" y="36" width="12" height="310" className="a-frame" />

      {/* café table */}
      <rect x="20" y="400" width="600" height="150" rx="30" className="a-table" />
      <rect x="20" y="400" width="600" height="8" rx="4" className="a-edge" />

      {/* coffee cup */}
      <ellipse cx="152" cy="406" rx="46" ry="9" className="a-edge" opacity="0.8" />
      <path
        d="M182 366 C 200 366 200 390 182 390"
        fill="none"
        stroke="#FFFFFF"
        strokeWidth="8"
        strokeLinecap="round"
      />
      <rect x="122" y="356" width="62" height="46" rx="16" fill="#FFFFFF" />
      <rect x="122" y="374" width="62" height="9" className="a-paint" />
      <ellipse cx="153" cy="356" rx="31" ry="8" className="a-coffee" />

      {/* croissant on a plate */}
      <ellipse cx="312" cy="410" rx="66" ry="11" className="a-plate" />
      <path
        d="M270 402 C 264 378 290 356 318 360 C 346 364 364 382 358 404 C 346 394 332 388 312 387 C 292 386 280 392 270 402 Z"
        className="a-croissant"
      />
      <path
        d="M292 374 C 300 366 312 364 320 372"
        fill="none"
        className="a-croissant-s"
        strokeWidth="4"
        strokeLinecap="round"
      />
      <path
        d="M316 378 C 326 370 338 372 344 382"
        fill="none"
        className="a-croissant-s"
        strokeWidth="4"
        strokeLinecap="round"
      />

      {/* easel & canvas */}
      <g className="a-frame-s" strokeWidth="7" strokeLinecap="round">
        <line x1="486" y1="268" x2="452" y2="408" />
        <line x1="486" y1="268" x2="520" y2="408" />
        <line x1="486" y1="300" x2="486" y2="408" />
      </g>
      <rect
        x="430"
        y="248"
        width="112"
        height="92"
        rx="10"
        fill="#FFFFFF"
        className="a-frame-s"
        strokeWidth="6"
      />
      <circle cx="498" cy="272" r="12" className="a-paint" />
      <path
        d="M438 324 C 454 310 470 316 482 322 C 494 328 510 314 534 318 L534 326 L438 326 Z"
        className="a-hill2"
      />
      <rect x="438" y="326" width="96" height="6" className="a-paint" />
      <rect x="420" y="342" width="132" height="9" rx="4.5" className="a-frame" />
      <circle cx="432" cy="396" r="5" className="a-paint" />
      <circle cx="448" cy="400" r="5" className="a-coral" />
      <circle cx="464" cy="396" r="5" className="a-croissant" />
    </svg>
  );
}
