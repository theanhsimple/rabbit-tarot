/**
 * Two people by a window at night, two cups of tea, warm lamp light.
 * Drawn from behind so no faces are shown. Pure SVG, no external assets.
 */
export function HeroIllustration({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 600 520"
      role="img"
      aria-labelledby="hero-illustration-title"
      className={className}
    >
      <title id="hero-illustration-title">
        Hai người ngồi cạnh nhau bên cửa sổ, hai tách trà và ánh đèn ấm
      </title>
      <defs>
        <linearGradient id="lg-night" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#5F7287" />
          <stop offset="1" stopColor="#B7C5D3" />
        </linearGradient>
        <radialGradient id="lg-lamp" cx="0.82" cy="0.18" r="0.75">
          <stop offset="0" stopColor="#F6D9B8" stopOpacity="0.95" />
          <stop offset="0.55" stopColor="#F3E5DA" stopOpacity="0.55" />
          <stop offset="1" stopColor="#F8F6F1" stopOpacity="0" />
        </radialGradient>
      </defs>

      {/* room wall + warm light */}
      <rect width="600" height="520" fill="#F3E5DA" />
      <rect width="600" height="520" fill="url(#lg-lamp)" />

      {/* window */}
      <g>
        <rect x="118" y="46" width="364" height="300" rx="6" fill="#FFFFFF" />
        <rect x="132" y="60" width="336" height="272" rx="3" fill="url(#lg-night)" />
        {/* moon + stars */}
        <circle cx="392" cy="118" r="22" fill="#F8F1E4" />
        <circle cx="401" cy="112" r="20" fill="#7A8DA1" opacity="0.55" />
        {[
          [176, 96, 1.6],
          [226, 140, 1.2],
          [300, 88, 1.4],
          [448, 176, 1.2],
          [338, 160, 1],
          [190, 186, 1],
        ].map(([x, y, r]) => (
          <circle key={`${x}-${y}`} cx={x} cy={y} r={r} fill="#FFFFFF" opacity="0.85" />
        ))}
        {/* distant hills */}
        <path d="M132 280 C 200 240, 250 262, 300 246 S 410 226, 468 258 L 468 332 L 132 332 Z" fill="#8FA3B6" opacity="0.7" />
        <path d="M132 304 C 210 280, 270 300, 340 286 S 430 290, 468 300 L 468 332 L 132 332 Z" fill="#A9B7A1" opacity="0.55" />
        {/* mullions */}
        <rect x="296" y="60" width="8" height="272" fill="#FFFFFF" />
        <rect x="132" y="192" width="336" height="7" fill="#FFFFFF" />
        {/* curtain */}
        <path d="M118 40 C 150 120, 120 250, 146 350 L 96 350 L 96 40 Z" fill="#DDAE91" opacity="0.85" />
        <path d="M482 40 C 452 140, 478 250, 456 350 L 504 350 L 504 40 Z" fill="#DDAE91" opacity="0.85" />
      </g>

      {/* sill / table */}
      <rect x="70" y="346" width="460" height="16" rx="3" fill="#FFFFFF" />
      <rect x="86" y="362" width="428" height="10" fill="#E9DACD" />

      {/* plant */}
      <g>
        <path d="M120 346 L 126 318 L 150 318 L 156 346 Z" fill="#C9A089" />
        <path d="M138 318 C 128 290, 112 286, 104 270 C 124 274, 136 290, 138 318 Z" fill="#A9B7A1" />
        <path d="M138 318 C 146 284, 164 278, 172 262 C 170 286, 150 298, 138 318 Z" fill="#94A68C" />
        <path d="M138 318 C 136 296, 140 280, 138 258 C 146 280, 144 300, 138 318 Z" fill="#A9B7A1" />
      </g>

      {/* two cups with steam */}
      <g>
        <path d="M262 324 h40 v14 a14 14 0 0 1 -14 14 h-12 a14 14 0 0 1 -14 -14 Z" fill="#FFFFFF" stroke="#DDAE91" strokeWidth="2" />
        <path d="M302 330 a7 7 0 0 1 0 14" fill="none" stroke="#DDAE91" strokeWidth="2" />
        <path d="M316 324 h40 v14 a14 14 0 0 1 -14 14 h-12 a14 14 0 0 1 -14 -14 Z" fill="#FFFFFF" stroke="#B7C5D3" strokeWidth="2" />
        <path d="M356 330 a7 7 0 0 1 0 14" fill="none" stroke="#B7C5D3" strokeWidth="2" />
        <path d="M276 316 c -6 -10, 6 -14, 0 -26 M288 316 c -6 -10, 6 -14, 0 -26" fill="none" stroke="#FFFFFF" strokeWidth="2" strokeLinecap="round" opacity="0.9" />
        <path d="M330 316 c -6 -10, 6 -14, 0 -26 M342 316 c -6 -10, 6 -14, 0 -26" fill="none" stroke="#FFFFFF" strokeWidth="2" strokeLinecap="round" opacity="0.9" />
      </g>

      {/* two people seen from behind */}
      <g>
        {/* left: shorter hair, warm sweater */}
        <path d="M150 520 C 150 448, 176 412, 222 404 C 268 412, 292 448, 292 520 Z" fill="#B07A58" />
        <path d="M200 406 h44 v-18 h-44 Z" fill="#E7C9B2" />
        <ellipse cx="222" cy="364" rx="34" ry="38" fill="#3E3A35" />
        <path d="M190 360 C 192 330, 252 326, 256 362 C 246 346, 204 344, 190 360 Z" fill="#2F2C28" />
        {/* right: longer hair, blue cardigan, leaning in */}
        <path d="M312 520 C 312 452, 336 416, 380 408 C 426 416, 452 452, 452 520 Z" fill="#637F99" />
        <path d="M358 410 h44 v-18 h-44 Z" fill="#E7C9B2" />
        <path d="M344 372 C 340 322, 420 318, 416 372 C 422 410, 418 440, 404 452 L 356 452 C 344 438, 340 410, 344 372 Z" fill="#4A3B33" />
        {/* a hand resting between them */}
        <path d="M280 470 C 296 462, 314 462, 328 470" fill="none" stroke="#E7C9B2" strokeWidth="10" strokeLinecap="round" />
      </g>
    </svg>
  );
}
