/** The face of the AI expert. Always shown beside its name, so screen readers skip it. */
export const Robot = ({ className = "size-9" }: { className?: string }) => (
  <svg viewBox="0 0 40 40" aria-hidden className={`shrink-0 ${className}`}>
    <circle cx="20" cy="20" r="20" className="fill-brand-soft" />
    <path d="M20 10V6" strokeWidth="2" className="stroke-brand" />
    <circle cx="20" cy="5.5" r="2.5" className="fill-warning" />
    <rect x="7.5" y="10" width="25" height="21" rx="9" className="fill-brand" />
    <rect x="10.5" y="13" width="19" height="15" rx="6.5" fill="white" />
    <circle cx="16" cy="19" r="1.9" className="fill-ink" />
    <circle cx="24" cy="19" r="1.9" className="fill-ink" />
    <path d="M16.5 23q3.5 3 7 0" strokeWidth="1.7" strokeLinecap="round" fill="none" className="stroke-ink" />
  </svg>
);
