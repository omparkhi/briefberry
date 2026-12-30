import { useEffect, useMemo, useRef, useState } from "react";
import { ArrowRight, Search, Target, X } from "lucide-react";
import { ALL_NAV_ITEMS, isItemVisibleForRole } from "../../lib/workspaceModules.js";
import { StatusBadge } from "./StatusBadge.jsx";

export function GlobalSearchModal({
  open,
  onClose,
  icps = [],
  profile = null,
  roleAccess,
  onNavigateTab,
}) {
  const [query, setQuery] = useState("");
  const inputRef = useRef(null);

  useEffect(() => {
    if (!open) return undefined;
    const timer = setTimeout(() => inputRef.current?.focus(), 40);
    const onKeyDown = (event) => {
      if (event.key === "Escape") onClose?.();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => {
      clearTimeout(timer);
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [open, onClose]);

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    const pages = ALL_NAV_ITEMS.filter((item) => isItemVisibleForRole(item, roleAccess))
      .filter((item) => !q || `${item.label} ${item.summary || ""} ${item.milestone || ""}`.toLowerCase().includes(q))
      .slice(0, 8)
      .map((item) => ({
        id: `nav-${item.id}`,
        kind: item.available ? "Page" : item.phase,
        title: item.label,
        subtitle: item.summary,
        Icon: item.Icon,
        onSelect: () => {
          onNavigateTab(item.id, item.path);
          onClose();
        },
      }));

    const icpMatches = (Array.isArray(icps) ? icps : [])
      .filter((icp) => !q || `${icp.name} ${icp.description || ""}`.toLowerCase().includes(q))
      .slice(0, 5)
      .map((icp) => ({
        id: `icp-${icp.id}`,
        kind: icp.status || "ICP",
        title: icp.name,
        subtitle: icp.description || `Ideal Customer Profile · v${icp.currentVersion ?? 1}`,
        Icon: Target,
        onSelect: () => {
          onNavigateTab("icps", "/icps");
          onClose();
        },
      }));

    const profileMatches =
      profile?.companyName && (!q || `${profile.companyName} business profile`.toLowerCase().includes(q))
        ? [
            {
              id: "bp-main",
              kind: profile.status || "Profile",
              title: profile.companyName,
              subtitle: `Business Profile · v${profile.version ?? 1}`,
              Icon: Search,
              onSelect: () => {
                onNavigateTab("business-profile", "/business-profile");
                onClose();
              },
            },
          ]
        : [];

    return [...profileMatches, ...icpMatches, ...pages];
  }, [query, icps, profile, roleAccess, onNavigateTab, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center px-4 pt-[12vh]"
      role="dialog"
      aria-modal="true"
      aria-label="Global workspace search"
    >
      <div className="fixed inset-0 bg-ink/30 backdrop-blur-[1px]" onClick={onClose} aria-hidden="true" />
      <div className="relative z-10 w-full max-w-[560px] overflow-hidden rounded-[16px] border border-default bg-surface shadow-[0_24px_60px_rgba(32,27,48,0.2)]">
        <div className="flex items-center gap-2.5 border-b border-default px-4 py-3">
          <Search className="h-4 w-4 shrink-0 text-muted" aria-hidden="true" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search authorized pages, ICPs, or business profile…"
            className="w-full border-0 bg-transparent text-[14px] text-heading outline-none placeholder:text-muted"
          />
          <button
            type="button"
            onClick={onClose}
            aria-label="Close search"
            className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-md text-muted hover:bg-[#faf9fe] hover:text-heading"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <div className="max-h-[360px] overflow-y-auto p-2">
          {results.length === 0 ? (
            <div className="px-4 py-8 text-center text-[13px] text-muted">
              No authorized workspace matches for &ldquo;{query}&rdquo;.
            </div>
          ) : (
            <ul className="space-y-0.5">
              {results.map((item) => {
                const Icon = item.Icon;
                return (
                  <li key={item.id}>
                    <button
                      type="button"
                      onClick={item.onSelect}
                      className="flex w-full cursor-pointer items-center justify-between gap-3 rounded-[10px] px-3 py-2.5 text-left transition-colors hover:bg-brand-soft"
                    >
                      <div className="flex min-w-0 items-center gap-3">
                        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#faf9fe] text-brand">
                          <Icon className="h-4 w-4" aria-hidden="true" />
                        </span>
                        <div className="min-w-0">
                          <div className="truncate text-[13.5px] font-medium text-heading">
                            {item.title}
                          </div>
                          {item.subtitle && (
                            <div className="truncate text-[12px] text-muted">{item.subtitle}</div>
                          )}
                        </div>
                      </div>
                      <div className="flex shrink-0 items-center gap-2">
                        <StatusBadge
                          variant={
                            item.kind === "Page" || item.kind === "APPROVED" || item.kind === "ACTIVE"
                              ? "brand"
                              : "neutral"
                          }
                        >
                          {item.kind}
                        </StatusBadge>
                        <ArrowRight className="h-3.5 w-3.5 text-muted" aria-hidden="true" />
                      </div>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        <div className="flex items-center justify-between border-t border-default bg-[#faf9fe] px-4 py-2 text-[11.5px] text-muted">
          <span>Only results authorized for your active workspace are shown.</span>
          <span>ESC to close</span>
        </div>
      </div>
    </div>
  );
}

export default GlobalSearchModal;
