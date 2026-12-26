export function BrandMark({ size = 32, className = '' }: { size?: number; className?: string }) {
  return (
    <svg
      aria-hidden="true"
      className={`brand-mark ${className}`.trim()}
      width={size}
      height={size}
      viewBox="0 0 32 32"
      fill="none"
    >
      <rect
        x="0.5"
        y="0.5"
        width="31"
        height="31"
        rx="8.5"
        fill="var(--logo-bg, #18211d)"
        stroke="var(--logo-border, transparent)"
        strokeWidth="1"
      />
      <rect x="7" y="7.5" width="18" height="3.6" rx="1.8" fill="#f4f7f3" />
      <rect x="7" y="13.8" width="6.8" height="3.6" rx="1.8" fill="#62b1ca" />
      <circle cx="8.8" cy="21.9" r="1.8" fill="#62b1ca" fillOpacity="0.55" />
      <path
        d="M14.6 20.1 17.5 23 23.4 15.2"
        fill="none"
        stroke="#6db88a"
        strokeWidth="3.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function BrandLogo({ compact = false }: { compact?: boolean }) {
  return (
    <span className="brand-lockup">
      <BrandMark size={compact ? 26 : 30} />
      <span className="brand-wordmark">TaskFlow</span>
    </span>
  );
}
