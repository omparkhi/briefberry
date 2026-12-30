export function EmptyState({ Icon, title, description, action = null, compact = false }) {
  return (
    <div
      className={`flex flex-col items-center justify-center rounded-[12px] border border-dashed border-default bg-[#faf9fe] text-center ${
        compact ? "px-4 py-6" : "px-6 py-10"
      }`}
    >
      {Icon && (
        <span className="mb-3 flex h-10 w-10 items-center justify-center rounded-control bg-brand-soft text-brand">
          <Icon className="h-5 w-5" aria-hidden="true" />
        </span>
      )}
      <h3 className="font-heading text-[14.5px] font-medium text-heading">{title}</h3>
      {description && (
        <p className="mt-1 max-w-md text-[12.5px] leading-relaxed text-muted">{description}</p>
      )}
      {action && <div className="mt-4 flex flex-wrap items-center justify-center gap-2">{action}</div>}
    </div>
  );
}

export function LoadingSkeleton({ rows = 3, className = "" }) {
  return (
    <div className={`animate-pulse space-y-2.5 ${className}`} aria-busy="true" aria-label="Loading">
      {Array.from({ length: rows }).map((_, idx) => (
        <div
          key={idx}
          className="h-4 rounded-md bg-[#efeaff]"
          style={{ width: `${idx === rows - 1 ? 68 : 100}%` }}
        />
      ))}
    </div>
  );
}

export default EmptyState;
