/** Small coloured pictures, so each loan can be told apart at a glance. Decorative: the loan's name is always beside them. */
const GOLD_BAR = "M5 0h14l5 14H0z";
const GOLD_SHINE = "M5 0h14l1.5 4h-17z";

const PICTURES = {
  safe: (
    <>
      <rect width="64" height="64" rx="15" fill="#e9eefc" />
      <path d="M17 48h7v5h-7zM40 48h7v5h-7z" fill="#14213a" />
      <rect x="12" y="13" width="40" height="36" rx="5" fill="#2348c7" />
      <rect x="17" y="18" width="30" height="26" rx="3" fill="#7f9bec" />
      <circle cx="32" cy="31" r="8.5" fill="#fff" />
      <path d="M32 25v12M26 31h12" stroke="#2348c7" strokeWidth="2.2" strokeLinecap="round" />
      <circle cx="32" cy="31" r="2.8" fill="#2348c7" />
    </>
  ),
  growth: (
    <>
      <rect width="64" height="64" rx="15" fill="#e3f6ec" />
      <rect x="12" y="38" width="9" height="13" rx="2" fill="#86d3a8" />
      <rect x="25" y="31" width="9" height="20" rx="2" fill="#3fae74" />
      <rect x="38" y="23" width="9" height="28" rx="2" fill="#12804a" />
      <path d="m12 29 12-8 8 3 18-12M42.5 11.5h8l-1.5 8" fill="none" stroke="#14213a" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
    </>
  ),
  gold: (
    <>
      <rect width="64" height="64" rx="15" fill="#fff4d6" />
      {[[20, 17], [8, 34], [32, 34]].map(([x, y]) => (
        <g key={`${x} ${y}`} transform={`translate(${x} ${y})`} stroke="#a86a00" strokeWidth="1.4" strokeLinejoin="round">
          <path d={GOLD_BAR} fill="#fbc02d" />
          <path d={GOLD_SHINE} fill="#ffe082" />
        </g>
      ))}
    </>
  ),
  person: (
    <>
      <rect width="64" height="64" rx="15" fill="#efe9fc" />
      <circle cx="27" cy="22" r="9" fill="#6d4fc9" />
      <path d="M10 51c0-11 7-17 17-17s17 6 17 17z" fill="#6d4fc9" />
      <circle cx="45" cy="42" r="11" fill="#fbc02d" stroke="#fff" strokeWidth="2.5" />
      <path d="M41 36.5h8M41 40h8M41 36.5h2.5c5 0 5 7 0 7H41l6 5" fill="none" stroke="#7a4b00" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
    </>
  ),
};
export type LoanIconName = keyof typeof PICTURES;

export const LoanIcon = ({ name }: { name: LoanIconName }) => (
  <svg viewBox="0 0 64 64" aria-hidden className="size-14 shrink-0 sm:size-16">{PICTURES[name]}</svg>
);
