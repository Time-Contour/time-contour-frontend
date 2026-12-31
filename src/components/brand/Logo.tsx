export function BrandMark({ light = false }: { light?: boolean }) {
  return (
    <svg
      className="brand-mark"
      width="35"
      height="46"
      viewBox="0 0 35 46"
      fill="none"
      aria-hidden="true"
    >
      <path d="M2 17 17 6v28L9 40 2 33Z" fill={light ? '#9fd48b' : '#13704d'} />
      <path d="M18 1 34 13 18 25Z" fill="#b8e28b" />
      <path d="m19 27 14 11-14 7Z" fill={light ? '#b8e28b' : '#166c47'} />
      <path d="M17 6v28L9 40V13Z" fill={light ? '#6eae77' : '#07543a'} />
    </svg>
  )
}

export function Logo({ light = false }: { light?: boolean }) {
  return (
    <span className={`brand ${light ? 'brand-light' : ''}`}>
      <BrandMark light={light} />
      <span>Контур сроков</span>
    </span>
  )
}
