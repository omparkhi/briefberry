import { useEffect, useRef, useState } from "react";
import {
  Bell,
  ChevronDown,
  HelpCircle,
  LogOut,
  Search,
  Settings,
  Sparkles,
  UserCircle,
} from "lucide-react";
import { getNavItemById } from "../../lib/workspaceModules.js";

export function WorkspaceTopbar({
  activeTab,
  showOnboarding,
  user,
  organization,
  onOpenSearch,
  onOpenBarry,
  onNavigateTab,
  onLogout,
}) {
  const [notifOpen, setNotifOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const notifRef = useRef(null);
  const profileRef = useRef(null);

  useEffect(() => {
    if (!notifOpen && !profileOpen) return undefined;
    const onMouseDown = (event) => {
      if (notifRef.current && !notifRef.current.contains(event.target)) {
        setNotifOpen(false);
      }
      if (profileRef.current && !profileRef.current.contains(event.target)) {
        setProfileOpen(false);
      }
    };
    document.addEventListener("mousedown", onMouseDown);
    return () => document.removeEventListener("mousedown", onMouseDown);
  }, [notifOpen, profileOpen]);

  const pageTitle = showOnboarding
    ? "Onboarding"
    : getNavItemById(activeTab)?.label || "Dashboard";
  const displayName = user?.name || user?.email || "Account";
  const initial = displayName.trim().charAt(0).toUpperCase();

  return (
    <header className="sticky top-0 z-20 flex h-[60px] shrink-0 items-center justify-between gap-3 border-b border-default bg-surface px-4 font-body sm:px-6">
      {/* Breadcrumb */}
      <div className="flex min-w-0 items-center gap-2 text-[13.5px]">
        <span className="hidden text-muted sm:inline">Briefberry</span>
        <span className="hidden text-muted/60 sm:inline">/</span>
        <span className="truncate font-medium text-heading">{pageTitle}</span>
        {organization?.name && (
          <span className="hidden truncate rounded-full border border-default bg-[#faf9fe] px-2.5 py-0.5 text-[11.5px] font-medium text-secondary lg:inline-flex">
            {organization.name}
          </span>
        )}
      </div>

      {/* Right Controls */}
      <div className="flex shrink-0 items-center gap-2 sm:gap-2.5">
        <button
          type="button"
          onClick={onOpenSearch}
          aria-label="Global search"
          className="hidden cursor-pointer items-center gap-2 rounded-[10px] border border-default bg-[#faf9fe] px-3 py-1.5 text-[12.5px] text-muted transition-colors hover:border-strong hover:text-heading md:flex md:w-[220px]"
        >
          <Search className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span className="flex-1 truncate text-left">Search workspace</span>
          <kbd className="rounded border border-default bg-surface px-1.5 py-0.5 font-body text-[10px] font-medium text-muted">
            ⌘K
          </kbd>
        </button>

        <button
          type="button"
          onClick={onOpenSearch}
          aria-label="Search"
          className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg text-secondary hover:bg-[#faf9fe] hover:text-heading md:hidden"
        >
          <Search className="h-4 w-4" aria-hidden="true" />
        </button>

        {/* Credits / Usage honest indicator */}
        <button
          type="button"
          onClick={() => onNavigateTab("billing", "/billing")}
          title="Credits & usage tracking launches in Phase C (M14)"
          className="hidden cursor-pointer items-center gap-1.5 rounded-full border border-default bg-[#faf9fe] px-2.5 py-1 text-[11.5px] font-medium text-secondary transition-colors hover:border-strong xl:inline-flex"
        >
          <span className="text-muted">Credits:</span>
          <span className="tabular-nums text-heading">—</span>
        </button>

        {/* Ask Barry button */}
        <button
          type="button"
          onClick={onOpenBarry}
          className="inline-flex cursor-pointer items-center gap-1.5 rounded-[10px] bg-brand px-3 py-1.5 text-[12.5px] font-medium text-on-brand transition-colors hover:bg-brand-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/30"
        >
          <Sparkles className="h-3.5 w-3.5 text-accent" aria-hidden="true" />
          <span className="hidden sm:inline">Ask Barry</span>
        </button>

        {/* Notifications */}
        <div className="relative" ref={notifRef}>
          <button
            type="button"
            onClick={() => {
              setNotifOpen((v) => !v);
              setProfileOpen(false);
            }}
            aria-label="Notifications"
            aria-expanded={notifOpen}
            className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg text-secondary transition-colors hover:bg-[#faf9fe] hover:text-heading"
          >
            <Bell className="h-4 w-4" aria-hidden="true" />
          </button>

          {notifOpen && (
            <div className="absolute right-0 top-[calc(100%+8px)] z-40 w-[290px] rounded-[12px] border border-default bg-surface p-4 shadow-[0_14px_36px_rgba(32,27,48,0.12)]">
              <div className="text-[13px] font-medium text-heading">Notifications</div>
              <p className="mt-2 text-[12.5px] leading-relaxed text-muted">
                No notifications yet. Reply alerts, enrichment completions, and approval requests
                will appear here once those workflows launch.
              </p>
            </div>
          )}
        </div>

        {/* Help */}
        <button
          type="button"
          onClick={() => onNavigateTab("help", "/help")}
          aria-label="Help and support"
          className="hidden h-8 w-8 cursor-pointer items-center justify-center rounded-lg text-secondary transition-colors hover:bg-[#faf9fe] hover:text-heading sm:flex"
        >
          <HelpCircle className="h-4 w-4" aria-hidden="true" />
        </button>

        {/* User profile dropdown */}
        <div className="relative" ref={profileRef}>
          <button
            type="button"
            onClick={() => {
              setProfileOpen((v) => !v);
              setNotifOpen(false);
            }}
            aria-expanded={profileOpen}
            aria-label="User menu"
            className="flex cursor-pointer items-center gap-2 rounded-full py-0.5 pl-0.5 pr-1.5 transition-colors hover:bg-[#faf9fe]"
          >
            <span
              aria-hidden="true"
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-default bg-brand-soft font-heading text-[12.5px] font-semibold text-brand"
            >
              {initial}
            </span>
            <ChevronDown className="hidden h-3.5 w-3.5 text-muted sm:inline" aria-hidden="true" />
          </button>

          {profileOpen && (
            <div className="absolute right-0 top-[calc(100%+8px)] z-40 w-[220px] rounded-[12px] border border-default bg-surface p-1.5 shadow-[0_14px_36px_rgba(32,27,48,0.12)]">
              <div className="border-b border-default px-3 py-2">
                <div className="truncate text-[13px] font-medium text-heading">{displayName}</div>
                {user?.email && (
                  <div className="truncate text-[11.5px] text-muted">{user.email}</div>
                )}
              </div>
              <button
                type="button"
                onClick={() => {
                  setProfileOpen(false);
                  onNavigateTab("profile", "/profile");
                }}
                className="mt-1 flex w-full cursor-pointer items-center gap-2 rounded-lg px-3 py-2 text-left text-[13px] text-secondary hover:bg-[#faf9fe] hover:text-heading"
              >
                <UserCircle className="h-4 w-4 text-muted" aria-hidden="true" />
                Account Profile
              </button>
              <button
                type="button"
                onClick={() => {
                  setProfileOpen(false);
                  onNavigateTab("settings", "/settings");
                }}
                className="flex w-full cursor-pointer items-center gap-2 rounded-lg px-3 py-2 text-left text-[13px] text-secondary hover:bg-[#faf9fe] hover:text-heading"
              >
                <Settings className="h-4 w-4 text-muted" aria-hidden="true" />
                Workspace Settings
              </button>
              <div className="my-1 border-t border-default" />
              <button
                type="button"
                onClick={() => {
                  setProfileOpen(false);
                  onLogout?.();
                }}
                className="flex w-full cursor-pointer items-center gap-2 rounded-lg px-3 py-2 text-left text-[13px] text-[#9c1f2e] hover:bg-[#fdecef]"
              >
                <LogOut className="h-4 w-4" aria-hidden="true" />
                Sign out
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}

export default WorkspaceTopbar;
