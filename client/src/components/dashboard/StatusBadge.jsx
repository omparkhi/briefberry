const VARIANT_CLASSES = {
  success: "bg-[#e8f8f0] text-[#12693e]",
  brand: "bg-brand-soft text-brand-strong",
  info: "bg-[#e6f0ff] text-[#1b4f9c]",
  warning: "bg-[#fff6e5] text-[#9a6300]",
  danger: "bg-[#fdecef] text-[#9c1f2e]",
  neutral: "bg-[#f4f3f7] text-muted",
  lime: "bg-accent text-on-accent",
};

export function StatusBadge({ children, variant = "neutral", className = "" }) {
  const tone = VARIANT_CLASSES[variant] || VARIANT_CLASSES.neutral;
  return (
    <span
      className={`inline-flex items-center gap-1 whitespace-nowrap rounded-full px-2.5 py-0.5 text-badge font-semibold ${tone} ${className}`}
    >
      {children}
    </span>
  );
}

export default StatusBadge;
