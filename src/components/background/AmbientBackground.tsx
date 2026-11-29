export function AmbientBackground() {
  return (
    <div className="ambient-background" aria-hidden="true">
      <svg
        className="ambient-wave ambient-wave-top"
        viewBox="0 0 1600 600"
        preserveAspectRatio="none"
      >
        <defs>
          <linearGradient id="wave-fill" x1="0" y1="1" x2="1" y2="0">
            <stop stopColor="currentColor" stopOpacity="0" />
            <stop offset=".7" stopColor="currentColor" stopOpacity=".13" />
            <stop offset="1" stopColor="currentColor" stopOpacity=".03" />
          </linearGradient>
          <linearGradient id="wave-edge">
            <stop stopColor="currentColor" stopOpacity="0" />
            <stop offset=".65" stopColor="currentColor" stopOpacity=".7" />
            <stop offset="1" stopColor="currentColor" stopOpacity="0" />
          </linearGradient>
        </defs>
        <path
          d="M0 530 C430 600 720 80 1100 165 S1450 370 1650 120 L1650 600 L0 600Z"
          fill="url(#wave-fill)"
        />
        <path
          d="M0 530 C430 600 720 80 1100 165 S1450 370 1650 120"
          fill="none"
          stroke="url(#wave-edge)"
        />
        <path d="M270 600 C700 510 1000 90 1580 10" fill="none" stroke="url(#wave-edge)" />
      </svg>
      <svg
        className="ambient-wave ambient-wave-bottom"
        viewBox="0 0 1600 600"
        preserveAspectRatio="none"
      >
        <path
          d="M-100 80 C240 680 570 260 900 420 S1260 230 1700 340 L1700 650 L-100 650Z"
          fill="url(#wave-fill)"
        />
        <path
          d="M-100 80 C240 680 570 260 900 420 S1260 230 1700 340"
          fill="none"
          stroke="url(#wave-edge)"
        />
      </svg>
    </div>
  )
}
