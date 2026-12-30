import { useEffect, useRef, useState } from "react";
import {
  Check,
  ChevronDown,
  LogOut,
  PanelLeftClose,
  PanelLeftOpen,
  Plus,
} from "lucide-react";
import briefberryLogo from "../../assets/briefberry-logo.png";
import briefberryIcon from "../../assets/briefberry-icon.png";
import {
  NAV_GROUPS,
  UTILITY_ITEMS,
  isItemVisibleForRole,
} from "../../lib/workspaceModules.js";

const EASE = "duration-300 [transition-timing-function:cubic-bezier(0.22,1,0.36,1)]";

export function WorkspaceSidebar({
  organizations,
  activeOrgId,
  onSelectOrg,
  onToggleCreateOrg,
  activeTab,
  showOnboarding,
  onNavigateTab,
  canReadInvites,
  canReadAudit,
  canManageBilling,
  user,
  onLogout,
}) {
  const [sidebarOverride, setSidebarOverride] = useState(null);
  const [narrow, setNarrow] = useState(() => window.matchMedia("(max-width: 767px)").matches);
  const collapsed = sidebarOverride ?? (showOnboarding && narrow);

  const [expandedGroups, setExpandedGroups] = useState(() =>
    Object.fromEntries(NAV_GROUPS.map((group) => [group.id, Boolean(group.defaultExpanded)]))
  );

  const [wsMenuOpen, setWsMenuOpen] = useState(false);
  const wsMenuRef = useRef(null);

  useEffect(() => {
    const media = window.matchMedia("(max-width: 767px)");
    const update = () => setNarrow(media.matches);
    media.addEventListener("change", update);
    return () => media.removeEventListener("change", update);
  }, []);

  useEffect(() => {
    if (!wsMenuOpen) return undefined;
    const handleClickOutside = (event) => {
      if (wsMenuRef.current && !wsMenuRef.current.contains(event.target)) {
        setWsMenuOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [wsMenuOpen]);

  const activeOrg = organizations.find((o) => o.id === activeOrgId) || organizations[0] || null;
  const roleAccess = { canReadInvites, canReadAudit, canManageBilling };
  const displayName = user?.name || user?.email || "Account";

  const toggleGroup = (groupId) => {
    setExpandedGroups((prev) => ({ ...prev, [groupId]: !prev[groupId] }));
  };

  return (
    <aside
      className={`sticky top-0 flex h-screen shrink-0 flex-col border-r border-default bg-surface font-body will-change-[width] transition-[width] ${EASE} ${
        collapsed ? "w-[74px]" : "w-[252px]"
      }`}
    >
      {/* Brand Header */}
      <div className="flex h-[60px] shrink-0 items-center justify-between overflow-hidden border-b border-default px-3.5">
        <button
          type="button"
          onClick={() => onNavigateTab("dashboard", "/dashboard")}
          aria-label="Go to Briefberry Dashboard"
          className="relative h-7 min-w-0 flex-1 cursor-pointer text-left focus-visible:outline-none"
        >
          <img
            src={briefberryLogo}
            alt="briefberry."
            className={`absolute left-0 top-1/2 h-[23px] w-auto -translate-y-1/2 object-contain transition-[opacity,transform] ${EASE} ${
              collapsed
                ? "pointer-events-none -translate-x-2 scale-90 opacity-0"
                : "translate-x-0 scale-100 opacity-100"
            }`}
          />
          <img
            src={briefberryIcon}
            alt="b"
            className={`absolute left-0 top-1/2 h-[25px] w-[25px] -translate-y-1/2 object-contain transition-[opacity,transform] ${EASE} ${
              collapsed
                ? "translate-x-0 scale-100 opacity-100"
                : "pointer-events-none scale-75 opacity-0"
            }`}
          />
        </button>

        <button
          type="button"
          onClick={() => {
            setSidebarOverride(!collapsed);
            setWsMenuOpen(false);
          }}
          title={collapsed ? "Expand sidebar" : "Collapse sidebar"}
          aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
          className="flex h-7 w-7 shrink-0 cursor-pointer items-center justify-center rounded-lg text-muted transition-colors hover:bg-brand-soft hover:text-brand focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/30"
        >
          {collapsed ? (
            <PanelLeftOpen className="h-4 w-4" aria-hidden="true" />
          ) : (
            <PanelLeftClose className="h-4 w-4" aria-hidden="true" />
          )}
        </button>
      </div>

      {/* Scrollable Navigation Body */}
      <div className="flex flex-1 flex-col overflow-y-auto overflow-x-clip px-3 py-3.5">
        {/* Workspace Switcher — keeps button[aria-haspopup="listbox"] contract intact */}
        <div
          className={`grid transition-[grid-template-rows,opacity,margin] ${EASE} ${
            collapsed ? "mb-0 grid-rows-[0fr] opacity-0" : "mb-3.5 grid-rows-[1fr] opacity-100"
          }`}
        >
          <div className={wsMenuOpen ? "overflow-visible" : "overflow-hidden"}>
            <div className="relative" ref={wsMenuRef}>
              <button
                type="button"
                tabIndex={collapsed ? -1 : 0}
                onClick={() => setWsMenuOpen((v) => !v)}
                aria-haspopup="listbox"
                aria-expanded={wsMenuOpen}
                className="flex w-full cursor-pointer items-center justify-between gap-2 whitespace-nowrap rounded-xl border border-default bg-surface px-3 py-2 text-left transition-colors hover:border-strong focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/25"
              >
                <div className="min-w-0">
                  <div className="text-[11px] font-medium text-muted">Workspace</div>
                  <div className="truncate text-[13.5px] font-medium text-heading">
                    {activeOrg ? activeOrg.name : "Select workspace"}
                  </div>
                </div>
                <ChevronDown
                  className={`h-4 w-4 shrink-0 text-muted transition-transform duration-200 ${
                    wsMenuOpen ? "rotate-180" : ""
                  }`}
                  aria-hidden="true"
                />
              </button>

              {wsMenuOpen && (
                <div
                  role="listbox"
                  className="absolute left-0 right-0 top-[calc(100%+6px)] z-40 rounded-xl border border-default bg-surface p-1.5 shadow-[0_12px_32px_rgba(32,27,48,0.12)]"
                >
                  {organizations.map((org) => {
                    const selected = org.id === activeOrgId;
                    return (
                      <button
                        key={org.id}
                        type="button"
                        role="option"
                        aria-selected={selected}
                        onClick={() => {
                          onSelectOrg(org.id);
                          setWsMenuOpen(false);
                        }}
                        className={`flex w-full cursor-pointer items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-left text-[13px] transition-colors ${
                          selected
                            ? "bg-brand-soft font-semibold text-brand"
                            : "font-medium text-primary hover:bg-[#faf9fe]"
                        }`}
                      >
                        <div className="min-w-0">
                          <div className="truncate">{org.name}</div>
                          <div className="text-[11px] font-normal text-muted">{org.role}</div>
                        </div>
                        {selected && <Check className="h-3.5 w-3.5 shrink-0 text-brand" aria-hidden="true" />}
                      </button>
                    );
                  })}

                  <div className="my-1.5 border-t border-default" />

                  <button
                    type="button"
                    onClick={() => {
                      setWsMenuOpen(false);
                      onToggleCreateOrg();
                    }}
                    className="flex w-full cursor-pointer items-center gap-2 rounded-lg px-2.5 py-2 text-left text-[13px] font-medium text-brand transition-colors hover:bg-brand-soft"
                  >
                    <Plus className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span>New workspace</span>
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Grouped Navigation with Expandable Sections */}
        <nav className="space-y-2.5" aria-label="Workspace navigation">
          {NAV_GROUPS.map((group, groupIdx) => {
            const visibleItems = group.items.filter((item) =>
              isItemVisibleForRole(item, roleAccess)
            );
            if (visibleItems.length === 0) return null;

            const hasActiveChild = visibleItems.some((item) => item.id === activeTab);
            const isExpanded = collapsed || Boolean(expandedGroups[group.id]) || hasActiveChild;

            return (
              <div key={group.id}>
                {groupIdx > 0 && collapsed && (
                  <div className="mx-2 my-2 border-t border-default" />
                )}

                {!collapsed && group.id !== "overview" && (
                  <button
                    type="button"
                    onClick={() => toggleGroup(group.id)}
                    aria-expanded={isExpanded}
                    className="mb-1 flex w-full cursor-pointer items-center justify-between px-3 py-1 text-left font-heading text-[11px] font-medium uppercase tracking-[0.06em] text-muted transition-colors hover:text-heading"
                  >
                    <span className="truncate">{group.label}</span>
                    <ChevronDown
                      className={`h-3.5 w-3.5 shrink-0 transition-transform duration-200 ${
                        isExpanded ? "rotate-0" : "-rotate-90"
                      }`}
                      aria-hidden="true"
                    />
                  </button>
                )}

                <div
                  className={`grid transition-[grid-template-rows,opacity] duration-200 ${
                    isExpanded ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0"
                  }`}
                >
                  <div className="space-y-0.5 overflow-hidden">
                    {visibleItems.map((item) => {
                      const isActive = !showOnboarding && activeTab === item.id;
                      const Icon = item.Icon;
                      return (
                        <button
                          key={item.id}
                          type="button"
                          title={collapsed ? `${item.label}${item.available ? "" : ` (${item.phase})`}` : undefined}
                          aria-label={item.label}
                          aria-current={isActive ? "page" : undefined}
                          onClick={() => onNavigateTab(item.id, item.path)}
                          className={`flex w-full cursor-pointer items-center overflow-hidden rounded-[10px] py-2 pl-[14px] pr-2.5 text-left text-[13px] transition-colors ${
                            isActive
                              ? "bg-brand-soft font-medium text-brand-strong"
                              : "font-normal text-secondary hover:bg-[#faf9fe] hover:text-heading"
                          }`}
                        >
                          <Icon
                            className={`h-[17px] w-[17px] shrink-0 ${
                              isActive ? "text-brand" : "text-muted"
                            }`}
                            aria-hidden="true"
                          />
                          <span
                            className={`ml-2.5 flex-1 truncate transition-opacity duration-200 ${
                              collapsed ? "pointer-events-none opacity-0" : "opacity-100"
                            }`}
                          >
                            {item.label}
                          </span>
                          {!collapsed && !item.available && (
                            <span className="ml-1.5 shrink-0 rounded-full bg-[#f4f3f7] px-1.5 py-0.5 text-[10px] font-medium text-muted">
                              Soon
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            );
          })}
        </nav>

        {/* Bottom Utility Links */}
        <div className="mt-auto space-y-0.5 border-t border-default pt-3">
          {UTILITY_ITEMS.map((item) => {
            const isActive = !showOnboarding && activeTab === item.id;
            const Icon = item.Icon;
            return (
              <button
                key={item.id}
                type="button"
                title={collapsed ? item.label : undefined}
                aria-label={item.label}
                onClick={() => onNavigateTab(item.id, item.path)}
                className={`flex w-full cursor-pointer items-center overflow-hidden rounded-[10px] py-2 pl-[14px] pr-2.5 text-left text-[13px] transition-colors ${
                  isActive
                    ? "bg-brand-soft font-medium text-brand-strong"
                    : "font-normal text-secondary hover:bg-[#faf9fe] hover:text-heading"
                }`}
              >
                <Icon
                  className={`h-[17px] w-[17px] shrink-0 ${isActive ? "text-brand" : "text-muted"}`}
                  aria-hidden="true"
                />
                <span
                  className={`ml-2.5 truncate transition-opacity duration-200 ${
                    collapsed ? "pointer-events-none opacity-0" : "opacity-100"
                  }`}
                >
                  {item.label === "Account Profile" ? displayName : item.label}
                </span>
              </button>
            );
          })}

          <button
            type="button"
            title={collapsed ? "Sign out" : undefined}
            aria-label="Sign out"
            onClick={onLogout}
            className="flex w-full cursor-pointer items-center overflow-hidden rounded-[10px] py-2 pl-[14px] pr-2.5 text-left text-[13px] font-normal text-secondary transition-colors hover:bg-[#faf9fe] hover:text-heading"
          >
            <LogOut className="h-[17px] w-[17px] shrink-0 text-muted" aria-hidden="true" />
            <span
              className={`ml-2.5 whitespace-nowrap transition-opacity duration-200 ${
                collapsed ? "pointer-events-none opacity-0" : "opacity-100"
              }`}
            >
              Sign out
            </span>
          </button>
        </div>
      </div>
    </aside>
  );
}

export default WorkspaceSidebar;
