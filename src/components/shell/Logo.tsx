// Logo mark: three stacked boards, as in a pallet of building boards.
export function LogoMark({ className = "h-8 w-8" }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" className={className} aria-hidden>
      <rect width="32" height="32" rx="7" fill="#047857" />
      <rect x="7" y="19" width="18" height="4" rx="1" fill="#ffffff" />
      <rect x="9" y="13.5" width="16" height="4" rx="1" fill="#ffffff" fillOpacity="0.8" />
      <rect x="11" y="8" width="14" height="4" rx="1" fill="#ffffff" fillOpacity="0.55" />
    </svg>
  );
}
