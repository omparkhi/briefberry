import { Bell, Search } from "lucide-react";

const TAB_TITLES = {
  "business-profile": "Business profile",
  icps: "ICPs",
  settings: "Workspace settings",
  members: "Members & roles",
  invitations: "Invitations",
  audit: "Audit log",
  onboarding: "Onboarding",
};

export function WorkspaceTopbar({ activeTab, showOnboarding, user }) {
  const pageTitle = showOnboarding
    ? "Onboarding"
    : TAB_TITLES[activeTab] || "Business profile";
  const displayName = user?.name || user?.email || "Account";
  const initial = displayName.trim().charAt(0).toUpperCase();

  return (
    <header className="sticky top-0 z-20 flex h-[60px] shrink-0 items-center justify-between gap-4 border-b border-default bg-surface px-6 font-body">
      {/* Breadcrumb */}
      <div className="flex min-w-0 items-center gap-2 text-[14px]">
        <span className="text-muted">Briefberry</span>
        <span className="text-muted/60">/</span>
        <span className="truncate font-semibold text-heading">{pageTitle}</span>
      </div>

      {/* Right controls */}
      <div className="flex shrink-0 items-center gap-3">
        <div className="hidden items-center gap-2 border border-default bg-[#faf9fe] px-3 py-1.5 text-[13px] text-muted sm:flex sm:w-[220px]">
          <Search className="h-3.5 w-3.5 shrink-0 text-muted" aria-hidden="true" />
          <span className="flex-1 truncate">Search workspace</span>
          <kbd className="border border-default bg-surface px-1.5 py-0.5 font-body text-[10.5px] font-medium text-muted">
            ⌘K
          </kbd>
        </div>

        <button
          type="button"
          aria-label="Notifications"
          className="relative flex h-8 w-8 cursor-pointer items-center justify-center border border-transparent text-secondary transition-colors hover:border-default hover:bg-[#faf9fe] hover:text-heading"
        >
          <Bell className="h-4 w-4" aria-hidden="true" />
        </button>

        <div className="flex items-center gap-2.5 pl-1">
          <span
            aria-hidden="true"
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-default bg-brand-soft font-heading text-[12.5px] font-semibold text-brand"
          >
            {initial}
          </span>
          <span className="hidden max-w-[160px] truncate text-[13.5px] font-medium text-heading md:inline">
            {displayName}
          </span>
        </div>
      </div>
    </header>
  );
}

export default WorkspaceTopbar;
