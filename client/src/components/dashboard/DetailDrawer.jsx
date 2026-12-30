import { useEffect } from "react";
import { X } from "lucide-react";

export function DetailDrawer({ open, title, subtitle = null, onClose, children, footer = null }) {
  useEffect(() => {
    if (!open) return undefined;
    const onKeyDown = (event) => {
      if (event.key === "Escape") onClose?.();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end"
      role="dialog"
      aria-modal="true"
      aria-label={title}
    >
      <div
        className="fixed inset-0 bg-ink/25 backdrop-blur-[1px] transition-opacity"
        onClick={onClose}
        aria-hidden="true"
      />
      <aside className="relative z-10 flex h-full w-full max-w-[460px] flex-col border-l border-default bg-surface shadow-[0_24px_60px_rgba(32,27,48,0.18)]">
        <header className="flex shrink-0 items-start justify-between gap-3 border-b border-default px-5 py-4">
          <div className="min-w-0">
            <h2 className="truncate font-heading text-[17px] font-medium text-heading">{title}</h2>
            {subtitle && <p className="mt-0.5 text-[12.5px] text-muted">{subtitle}</p>}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close panel"
            className="flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-lg text-muted transition-colors hover:bg-[#faf9fe] hover:text-heading"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </header>

        <div className="flex-1 overflow-y-auto px-5 py-4">{children}</div>

        {footer && (
          <footer className="flex shrink-0 flex-wrap items-center justify-end gap-2 border-t border-default bg-[#faf9fe] px-5 py-3.5">
            {footer}
          </footer>
        )}
      </aside>
    </div>
  );
}

export default DetailDrawer;
