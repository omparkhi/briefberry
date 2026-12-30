import { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowRight, Search, X } from 'lucide-react';
import { useGrowth } from '../../context/GrowthContext';
import type { NavId } from '../../data/growthData';

const PAGES: { id: NavId; label: string; group: string }[] = [
  { id: 'overview', label: 'Growth Overview', group: 'Home' },
  { id: 'explorer', label: 'Opportunity Explorer', group: 'Find' },
  { id: 'markets', label: 'Market Intelligence', group: 'Find' },
  { id: 'saved', label: 'Saved Prospects', group: 'Find' },
  { id: 'icps', label: 'Ideal Customer Profiles', group: 'Find' },
  { id: 'outreach', label: 'Outreach Studio', group: 'Engage' },
  { id: 'automation', label: 'AI Automation', group: 'Engage' },
  { id: 'conversations', label: 'Conversations', group: 'Engage' },
  { id: 'pipeline', label: 'Opportunity Pipeline', group: 'Grow' },
  { id: 'meetings', label: 'Meetings & Follow-ups', group: 'Grow' },
  { id: 'analytics', label: 'Growth Analytics', group: 'Grow' },
  { id: 'business-profile', label: 'Business Profile', group: 'Workspace' },
  { id: 'integrations', label: 'Integrations', group: 'Workspace' },
  { id: 'team', label: 'Team & Permissions', group: 'Workspace' },
  { id: 'billing', label: 'Billing & Usage', group: 'Workspace' },
  { id: 'settings', label: 'Settings', group: 'Workspace' },
  { id: 'onboarding', label: 'Onboarding Strategy', group: 'Workspace' },
];

export function CommandSearch() {
  const { state, searchOpen, setSearchOpen, setPage, setSelectedOppId } = useGrowth();
  const [q, setQ] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!searchOpen) return;
    const t = window.setTimeout(() => inputRef.current?.focus(), 30);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setSearchOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => {
      window.clearTimeout(t);
      window.removeEventListener('keydown', onKey);
    };
  }, [searchOpen, setSearchOpen]);

  const hits = useMemo(() => {
    const low = q.trim().toLowerCase();
    const opps = state.opportunities
      .filter((o) => !o.excluded && (!low || `${o.company} ${o.country} ${o.industry} ${o.decisionMaker}`.toLowerCase().includes(low)))
      .slice(0, 4)
      .map((o) => ({
        id: o.id,
        title: o.company,
        sub: `${o.industry} · ${o.country} · Match ${o.matchScore}%`,
        tag: 'Opportunity',
        go: () => { setSelectedOppId(o.id); setSearchOpen(false); },
      }));

    const pgs = PAGES
      .filter((p) => !low || `${p.label} ${p.group}`.toLowerCase().includes(low))
      .slice(0, 6)
      .map((p) => ({
        id: p.id,
        title: p.label,
        sub: p.group,
        tag: 'Page',
        go: () => { setPage(p.id); setSearchOpen(false); },
      }));
    return [...opps, ...pgs];
  }, [q, state.opportunities, setPage, setSelectedOppId, setSearchOpen]);

  if (!searchOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center px-4 pt-[12vh]" role="dialog" aria-modal="true" aria-label="Search workspace">
      <div className="fixed inset-0 bg-navy/25 backdrop-blur-[1px]" onClick={() => setSearchOpen(false)} />
      <div className="relative z-10 w-full max-w-[540px] overflow-hidden rounded-xl border border-border bg-white shadow-2xl">
        <div className="flex items-center gap-2.5 border-b border-border px-4 py-3">
          <Search className="h-4 w-4 text-muted" />
          <input
            ref={inputRef}
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Jump to opportunity, country, or page…"
            className="flex-1 bg-transparent text-[14px] text-navy outline-none placeholder:text-muted"
          />
          <button type="button" onClick={() => setSearchOpen(false)} className="cursor-pointer p-1 text-muted hover:text-navy" aria-label="Close">
            <X className="h-4 w-4" />
          </button>
        </div>
        <ul className="max-h-[340px] overflow-y-auto p-1.5">
          {hits.map((h) => (
            <li key={h.id}>
              <button
                type="button"
                onClick={h.go}
                className="flex w-full cursor-pointer items-center justify-between gap-3 rounded-lg px-3 py-2.5 text-left hover:bg-canvas"
              >
                <div>
                  <div className="text-[13.5px] font-medium text-navy">{h.title}</div>
                  <div className="text-[12px] text-muted">{h.sub}</div>
                </div>
                <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-muted">
                  {h.tag}
                  <ArrowRight className="h-3 w-3" />
                </span>
              </button>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
