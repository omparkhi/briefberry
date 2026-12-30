import React, { useEffect, useState } from 'react';
import {
  Activity,
  Bookmark,
  Building2,
  CalendarClock,
  ChevronDown,
  Compass,
  CreditCard,
  Globe2,
  Home,
  Kanban,
  Menu,
  MessageSquare,
  PanelLeftClose,
  PanelLeftOpen,
  PenLine,
  Plug,
  Search,
  Settings,
  Sparkles,
  Target,
  Users,
  Workflow,
  X,
} from 'lucide-react';
import { useGrowth } from '../../context/GrowthContext';
import type { NavId } from '../../data/growthData';
import { BrandMark } from '../brand/BrandMark';

const GROUPS: {
  id: string;
  label: string;
  items: { id: NavId; label: string; Icon: React.ComponentType<{ className?: string }> }[];
}[] = [
  {
    id: 'home',
    label: 'Home',
    items: [{ id: 'overview', label: 'Growth Overview', Icon: Home }],
  },
  {
    id: 'find',
    label: 'Find',
    items: [
      { id: 'explorer', label: 'Opportunity Explorer', Icon: Compass },
      { id: 'markets', label: 'Market Intelligence', Icon: Globe2 },
      { id: 'saved', label: 'Saved Prospects', Icon: Bookmark },
      { id: 'icps', label: 'Ideal Customer Profiles', Icon: Target },
    ],
  },
  {
    id: 'engage',
    label: 'Engage',
    items: [
      { id: 'outreach', label: 'Outreach Studio', Icon: PenLine },
      { id: 'automation', label: 'AI Automation', Icon: Workflow },
      { id: 'conversations', label: 'Conversations', Icon: MessageSquare },
    ],
  },
  {
    id: 'grow',
    label: 'Grow',
    items: [
      { id: 'pipeline', label: 'Opportunity Pipeline', Icon: Kanban },
      { id: 'meetings', label: 'Meetings & Follow-ups', Icon: CalendarClock },
      { id: 'analytics', label: 'Growth Analytics', Icon: Activity },
    ],
  },
  {
    id: 'workspace',
    label: 'Workspace',
    items: [
      { id: 'business-profile', label: 'Business Profile', Icon: Building2 },
      { id: 'integrations', label: 'Integrations', Icon: Plug },
      { id: 'team', label: 'Team & Permissions', Icon: Users },
      { id: 'billing', label: 'Billing & Usage', Icon: CreditCard },
      { id: 'settings', label: 'Settings', Icon: Settings },
    ],
  },
];

const LABEL_MAP: Record<NavId, string> = {
  overview: 'Growth Overview',
  explorer: 'Opportunity Explorer',
  markets: 'Market Intelligence',
  saved: 'Saved Prospects',
  icps: 'Ideal Customer Profiles',
  outreach: 'Outreach Studio',
  automation: 'AI Automation',
  conversations: 'Conversations',
  pipeline: 'Opportunity Pipeline',
  meetings: 'Meetings & Follow-ups',
  analytics: 'Growth Analytics',
  'business-profile': 'Business Profile',
  integrations: 'Integrations',
  team: 'Team & Permissions',
  billing: 'Billing & Usage',
  settings: 'Settings',
  onboarding: 'Setup Strategy',
};

export function AppShell({ children }: { children: React.ReactNode }) {
  const { state, page, setPage, setWorkspace, setBarryOpen, setSearchOpen } = useGrowth();
  const [rail, setRail] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [wsOpen, setWsOpen] = useState(false);
  const [openGroups, setOpenGroups] = useState<Record<string, boolean>>({
    home: true,
    find: true,
    engage: true,
    grow: true,
    workspace: false,
  });

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSearchOpen(true);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [setSearchOpen]);

  const unread = state.threads.filter((t) => t.unread && !t.optedOut).length;
  const pendingDrafts = state.drafts.filter((d) => d.status === 'Pending Approval').length;

  const go = (id: NavId) => {
    setPage(id);
    const parent = GROUPS.find((g) => g.items.some((i) => i.id === id));
    if (parent) {
      setOpenGroups((p) => ({ ...p, [parent.id]: true }));
    }
    setMobileOpen(false);
  };

  const sidebarContent = (isMobile: boolean) => {
    const compact = rail && !isMobile;
    return (
      <div className="flex h-full flex-col bg-warm">
        <div className="flex h-[58px] shrink-0 items-center justify-between border-b border-border px-4">
          <button type="button" onClick={() => go('overview')} className="cursor-pointer">
            <BrandMark compact={compact} />
          </button>
          {isMobile ? (
            <button type="button" onClick={() => setMobileOpen(false)} aria-label="Close menu" className="cursor-pointer p-1 text-muted hover:text-navy">
              <X className="h-4 w-4" />
            </button>
          ) : (
            <button
              type="button"
              onClick={() => setRail((v) => !v)}
              title={compact ? 'Expand sidebar' : 'Collapse rail'}
              aria-label={compact ? 'Expand sidebar' : 'Collapse rail'}
              className="cursor-pointer rounded-md p-1.5 text-muted hover:bg-canvas hover:text-navy"
            >
              {compact ? <PanelLeftOpen className="h-4 w-4" /> : <PanelLeftClose className="h-4 w-4" />}
            </button>
          )}
        </div>

        {/* Workspace Switcher */}
        {!compact && (
          <div className="relative border-b border-border px-3 py-3">
            <button
              type="button"
              onClick={() => setWsOpen((v) => !v)}
              className="flex w-full cursor-pointer items-center justify-between rounded-md border border-border bg-white px-3 py-2 text-left text-[13px] transition-colors hover:border-border-strong"
            >
              <div className="min-w-0">
                <div className="text-[10.5px] font-medium text-muted">Active workspace</div>
                <div className="truncate font-medium text-navy">{state.workspace}</div>
              </div>
              <ChevronDown className="h-3.5 w-3.5 shrink-0 text-muted" />
            </button>
            {wsOpen && (
              <div className="absolute left-3 right-3 top-[calc(100%-4px)] z-30 rounded-md border border-border bg-white p-1 shadow-lg">
                {state.workspaces.map((w) => (
                  <button
                    key={w}
                    type="button"
                    onClick={() => {
                      setWorkspace(w);
                      setWsOpen(false);
                    }}
                    className={`block w-full cursor-pointer rounded px-2.5 py-1.5 text-left text-[12.5px] ${
                      w === state.workspace ? 'bg-cobalt-wash font-semibold text-cobalt' : 'text-navy hover:bg-canvas'
                    }`}
                  >
                    {w}
                  </button>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Nav Groups */}
        <nav className="flex-1 space-y-3 overflow-y-auto px-2.5 py-3.5" aria-label="Primary">
          {GROUPS.map((g) => {
            const open = compact || g.id === 'home' || Boolean(openGroups[g.id]);
            return (
              <div key={g.id}>
                {!compact && g.id !== 'home' && (
                  <button
                    type="button"
                    onClick={() => setOpenGroups((p) => ({ ...p, [g.id]: !p[g.id] }))}
                    className="mb-1 flex w-full cursor-pointer items-center justify-between px-2.5 py-1 text-[10.5px] font-semibold uppercase tracking-[0.07em] text-muted hover:text-navy"
                  >
                    <span>{g.label}</span>
                    <ChevronDown className={`h-3 w-3 transition-transform ${open ? '' : '-rotate-90'}`} />
                  </button>
                )}
                {open && (
                  <ul className="space-y-0.5">
                    {g.items.map((item) => {
                      const active = page === item.id;
                      const Icon = item.Icon;
                      const badge =
                        item.id === 'conversations' && unread > 0
                          ? unread
                          : item.id === 'outreach' && pendingDrafts > 0
                            ? pendingDrafts
                            : null;
                      return (
                        <li key={item.id}>
                          <button
                            type="button"
                            onClick={() => go(item.id)}
                            title={compact ? item.label : undefined}
                            className={`flex w-full cursor-pointer items-center gap-2.5 rounded-md px-2.5 py-2 text-left text-[13px] transition-colors ${
                              active
                                ? 'bg-cobalt-wash font-medium text-cobalt'
                                : 'text-navy/80 hover:bg-canvas hover:text-navy'
                            } ${compact ? 'justify-center' : ''}`}
                          >
                            <Icon className={`h-4 w-4 shrink-0 ${active ? 'text-cobalt' : 'text-muted'}`} />
                            {!compact && <span className="flex-1 truncate">{item.label}</span>}
                            {!compact && badge && (
                              <span className="rounded-full bg-navy px-1.5 py-0.5 text-[10px] font-semibold text-lime tabular-nums">
                                {badge}
                              </span>
                            )}
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </div>
            );
          })}
        </nav>

        {/* Bottom Account & Onboarding */}
        <div className="border-t border-border p-3">
          {!compact && (
            <button
              type="button"
              onClick={() => go('onboarding')}
              className="mb-2 w-full cursor-pointer rounded-md border border-border bg-white px-3 py-1.5 text-left text-[12px] font-medium text-navy hover:border-cobalt hover:text-cobalt"
            >
              Revisit strategy setup
            </button>
          )}
          <div className={`flex items-center gap-2.5 ${compact ? 'justify-center' : 'px-1'}`}>
            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-navy text-[11px] font-semibold text-lime">
              {state.userName.charAt(0)}
            </span>
            {!compact && (
              <div className="min-w-0">
                <div className="truncate text-[12.5px] font-medium text-navy">{state.userName}</div>
                <div className="truncate text-[11px] text-muted">Owner · Demo Workspace</div>
              </div>
            )}
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="flex min-h-screen bg-canvas text-navy">
      {/* Desktop Sidebar */}
      <aside className={`hidden shrink-0 border-r border-border transition-[width] duration-200 lg:block ${rail ? 'w-[68px]' : 'w-[244px]'}`}>
        <div className="sticky top-0 h-screen">{sidebarContent(false)}</div>
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div className="fixed inset-0 bg-navy/30" onClick={() => setMobileOpen(false)} />
          <div className="relative z-10 h-full w-[264px] border-r border-border bg-warm shadow-2xl">
            {sidebarContent(true)}
          </div>
        </div>
      )}

      {/* Main Column */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-20 flex h-[58px] items-center justify-between gap-3 border-b border-border bg-warm/95 px-4 backdrop-blur-sm sm:px-7">
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="Open menu"
              className="cursor-pointer rounded-md p-1.5 text-navy hover:bg-canvas lg:hidden"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="flex items-center gap-2 text-[13px]">
              <span className="hidden text-muted sm:inline">Growth Command Centre</span>
              <span className="hidden text-border-strong sm:inline">/</span>
              <span className="truncate font-medium text-navy">{LABEL_MAP[page]}</span>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <span className="hidden rounded-full border border-border bg-white px-2.5 py-0.5 text-[11px] font-medium text-muted md:inline-flex">
              Illustrative Demo Data
            </span>
            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              className="inline-flex cursor-pointer items-center gap-2 rounded-md border border-border bg-white px-2.5 py-1.5 text-[12.5px] text-muted transition-colors hover:border-border-strong hover:text-navy"
            >
              <Search className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Search</span>
              <kbd className="hidden rounded bg-canvas px-1.5 py-0.5 text-[10px] font-medium text-muted md:inline">⌘K</kbd>
            </button>
            <button
              type="button"
              onClick={() => setBarryOpen(true)}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-md bg-navy px-3 py-1.5 text-[12.5px] font-medium text-warm transition-colors hover:bg-navy-soft"
            >
              <Sparkles className="h-3.5 w-3.5 text-lime" />
              <span>Ask Barry</span>
            </button>
          </div>
        </header>

        <main className="mx-auto w-full max-w-[1320px] flex-1 px-4 py-4 sm:px-7 sm:py-5">
          <div key={page} className="animate-view">
            {children}
          </div>
        </main>
      </div>
    </div>
  );
}
