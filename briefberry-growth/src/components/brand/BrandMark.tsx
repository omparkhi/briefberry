export function BrandMark({ compact = false }: { compact?: boolean }) {
  return (
    <span className="inline-flex items-center gap-2.5 select-none whitespace-nowrap">
      <svg width="26" height="26" viewBox="0 0 28 28" fill="none" aria-hidden="true">
        <rect width="28" height="28" rx="8" fill="#10233F" />
        <path d="M9 8V20" stroke="#FCFCFA" strokeWidth="2.4" strokeLinecap="round" />
        <path d="M9 13.5H15.2C17.4 13.5 19 14.9 19 16.75C19 18.6 17.4 20 15.2 20H9" stroke="#FCFCFA" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
        <circle cx="19.5" cy="9.5" r="2.75" fill="#C8F04A" />
      </svg>
      {!compact && (
        <span className="font-display text-[17px] font-semibold tracking-[-0.03em] text-navy">
          BriefBerry
        </span>
      )}
    </span>
  );
}
