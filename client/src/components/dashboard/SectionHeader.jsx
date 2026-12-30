export function SectionHeader({ title, description, action = null, badge = null }) {
  return (
    <div className="flex flex-wrap items-start justify-between gap-3">
      <div className="min-w-0">
        <div className="flex flex-wrap items-center gap-2">
          <h2 className="font-heading text-[16px] font-medium tracking-[-0.015em] text-heading">
            {title}
          </h2>
          {badge}
        </div>
        {description && (
          <p className="mt-0.5 text-[13px] leading-snug text-muted">{description}</p>
        )}
      </div>
      {action && <div className="flex shrink-0 flex-wrap items-center gap-2">{action}</div>}
    </div>
  );
}

export default SectionHeader;
