import { useEffect, useRef, useState } from "react";
import {
  Building2,
  Check,
  ChevronDown,
  FileText,
  LogOut,
  Mail,
  PanelLeftClose,
  PanelLeftOpen,
  Plus,
  Settings,
  Target,
  Users,
} from "lucide-react";
import briefberryLogo from "../../assets/briefberry-logo.png";
import briefberryIcon from "../../assets/briefberry-icon.png";

const NAV_GROUPS = [
  {
    label: "Acquisition",
    items: [
      { id: "icps", path: "/icps", label: "ICPs", Icon: Target },
    ],
  },
  {
    label: "Workspace",
    items: [
      { id: "business-profile", path: "/business-profile", label: "Business profile", Icon: Building2 },
      { id: "settings", path: "/settings", label: "Workspace settings", Icon: Settings },
      { id: "members", path: "/members", label: "Members & roles", Icon: Users },
      { id: "invitations", path: "/invitations", label: "Invitations", Icon: Mail, requiresInvites: true },
      { id: "audit", path: "/audit", label: "Audit log", Icon: FileText, requiresAudit: true },
    ],
  },
];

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
  onLogout,
}) {
  const [sidebarOverride, setSidebarOverride] = useState(null);
  const [narrow, setNarrow] = useState(() => window.matchMedia("(max-width: 767px)").matches);
  const collapsed = sidebarOverride ?? (showOnboarding && narrow);

  useEffect(() => {
    const media = window.matchMedia("(max-width: 767px)");
    const update = () => setNarrow(media.matches);
    media.addEventListener("change", update);
    return () => media.removeEventListener("change", update);
  }, []);
  const [wsMenuOpen, setWsMenuOpen] = useState(false);
  const wsMenuRef = useRef(null);

  const activeOrg = organizations.find((o) => o.id === activeOrgId) || organizations[0] || null;

  useEffect(() => {
    if (!wsMenuOpen) return;
    const handleClickOutside = (event) => {
      if (wsMenuRef.current && !wsMenuRef.current.contains(event.target)) {
        setWsMenuOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [wsMenuOpen]);

  return (
    <aside
      className={`flex min-h-screen shrink-0 flex-col border-r border-default bg-white font-body will-change-[width] transition-[width] ${EASE} ${
        collapsed ? "w-[74px]" : "w-[248px]"
      }`}
    >
      {/* Brand Header Row — icons stay steady; logos crossfade cleanly without reflow */}
      <div className="flex h-[60px] shrink-0 items-center justify-between overflow-hidden border-b border-default px-3.5">
        <div className="relative h-7 min-w-0 flex-1">
          <img
            src={briefberryLogo}
            alt="briefberry."
            className={`absolute left-0 top-1/2 h-[24px] w-auto -translate-y-1/2 object-contain transition-[opacity,transform] ${EASE} ${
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
        </div>

        <button
          type="button"
          onClick={() => {
            setSidebarOverride(!collapsed);
            setWsMenuOpen(false);
          }}
          title={collapsed ? "Expand sidebar" : "Collapse sidebar"}
          aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
          className="flex h-7 w-7 shrink-0 cursor-pointer items-center justify-center rounded-lg text-muted transition-colors hover:bg-[#f6f4ff] hover:text-brand focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/30"
        >
          {collapsed ? (
            <PanelLeftOpen className="h-4 w-4" aria-hidden="true" />
          ) : (
            <PanelLeftClose className="h-4 w-4" aria-hidden="true" />
          )}
        </button>
      </div>

      {/* Body */}
      <div className="flex flex-1 flex-col overflow-x-clip px-3 py-4">
        {/* Smoothly collapsing Workspace Dropdown (never unmounts so height + opacity animate smoothly) */}
        <div
          className={`grid transition-[grid-template-rows,opacity,margin] ${EASE} ${
            collapsed ? "mb-0 grid-rows-[0fr] opacity-0" : "mb-4 grid-rows-[1fr] opacity-100"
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
                className="flex w-full cursor-pointer items-center justify-between gap-2 whitespace-nowrap rounded-xl border border-default bg-white px-3 py-2.5 text-left transition-colors hover:border-strong focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/25"
              >
                <div className="min-w-0">
                  <div className="text-[11px] font-medium text-muted">Workspace</div>
                  <div className="truncate text-[13.5px] font-semibold text-heading">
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
                  className="absolute left-0 right-0 top-[calc(100%+6px)] z-40 rounded-xl border border-default bg-white p-1.5 shadow-[0_12px_32px_rgba(32,27,48,0.10)]"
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

        {/* Grouped Navigation — icons anchored at fixed left offset so they never jump */}
        <nav className="space-y-4" aria-label="Workspace navigation">
          {NAV_GROUPS.map((group, groupIdx) => {
            const visibleItems = group.items.filter((item) => {
              if (item.requiresInvites && !canReadInvites) return false;
              if (item.requiresAudit && !canReadAudit) return false;
              return true;
            });
            if (visibleItems.length === 0) return null;

            return (
              <div key={group.label}>
                {groupIdx > 0 && (
                  <div
                    className={`mx-2 border-t border-default transition-[opacity,margin] ${EASE} ${
                      collapsed ? "mb-3 opacity-100" : "mb-0 opacity-0"
                    }`}
                  />
                )}
                <div
                  className={`grid transition-[grid-template-rows,opacity,margin] ${EASE} ${
                    collapsed ? "mb-0 grid-rows-[0fr] opacity-0" : "mb-1.5 grid-rows-[1fr] opacity-100"
                  }`}
                >
                  <div className="overflow-hidden whitespace-nowrap px-3 font-heading text-[11px] font-semibold uppercase tracking-[0.06em] text-muted">
                    {group.label}
                  </div>
                </div>

                <div className="space-y-1">
                  {visibleItems.map((item) => {
                    const isActive = !showOnboarding && activeTab === item.id;
                    const Icon = item.Icon;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        title={collapsed ? item.label : undefined}
                        aria-label={item.label}
                        onClick={() => onNavigateTab(item.id, item.path)}
                        className={`flex w-full cursor-pointer items-center overflow-hidden rounded-xl py-2.5 pl-[15px] pr-3 text-left text-[13.5px] transition-colors ${
                          isActive
                            ? "bg-brand-soft font-semibold text-brand"
                            : "font-medium text-secondary hover:bg-[#faf9fe] hover:text-heading"
                        }`}
                      >
                        <Icon
                          className={`h-[18px] w-[18px] shrink-0 ${isActive ? "text-brand" : "text-muted"}`}
                          aria-hidden="true"
                        />
                        <span
                          className={`ml-2.5 whitespace-nowrap transition-[opacity,transform] ${EASE} ${
                            collapsed
                              ? "pointer-events-none -translate-x-1 opacity-0"
                              : "translate-x-0 opacity-100"
                          }`}
                        >
                          {item.label}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </nav>

        {/* Bottom Utility — fixed left offset */}
        <div className="mt-auto border-t border-default pt-3">
          <button
            type="button"
            title={collapsed ? "Sign out" : undefined}
            aria-label="Sign out"
            onClick={onLogout}
            className="flex w-full cursor-pointer items-center overflow-hidden rounded-xl py-2.5 pl-[15px] pr-3 text-left text-[13.5px] font-medium text-secondary transition-colors hover:bg-[#faf9fe] hover:text-heading"
          >
            <LogOut className="h-[18px] w-[18px] shrink-0 text-muted" aria-hidden="true" />
            <span
              className={`ml-2.5 whitespace-nowrap transition-[opacity,transform] ${EASE} ${
                collapsed
                  ? "pointer-events-none -translate-x-1 opacity-0"
                  : "translate-x-0 opacity-100"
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
