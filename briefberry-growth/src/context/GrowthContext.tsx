import React, { createContext, useContext, useEffect, useState } from 'react';
import {
  INITIAL_STATE,
  type GrowthState,
  type NavId,
  type OpportunityStage,
} from '../data/growthData';

const STORAGE_KEY = 'briefberry_growth_command_v1';

interface GrowthContextValue {
  state: GrowthState;
  page: NavId;
  setPage: (p: NavId) => void;
  countryFilter: string;
  setCountryFilter: (c: string) => void;
  selectedOppId: string | null;
  setSelectedOppId: (id: string | null) => void;
  barryOpen: boolean;
  setBarryOpen: (v: boolean) => void;
  searchOpen: boolean;
  setSearchOpen: (v: boolean) => void;
  toast: string | null;
  notify: (msg: string) => void;
  setWorkspace: (name: string) => void;
  toggleSaveOpp: (id: string) => void;
  toggleResearchOpp: (id: string) => void;
  excludeOpp: (id: string) => void;
  addOppToPipeline: (id: string) => void;
  moveDeal: (dealId: string, stage: OpportunityStage) => void;
  addDealNote: (dealId: string, note: string) => void;
  completeAction: (id: string) => void;
  dismissAction: (id: string) => void;
  updateDraft: (id: string, patch: Partial<GrowthState['drafts'][number]>) => void;
  approveDraft: (id: string) => void;
  sendInboxReply: (threadId: string, text: string) => void;
  optOutThread: (threadId: string) => void;
  toggleAutomationPause: () => void;
  triggerEmergencyStop: () => void;
  resetEmergencyStop: () => void;
  setAutomationMode: (m: 'manual' | 'assisted') => void;
  updateBusinessInfo: (patch: Partial<GrowthState['businessInfo']>, done?: boolean) => void;
  addExcludedDomain: (domain: string) => void;
  removeExcludedDomain: (domain: string) => void;
  inviteMember: (email: string, role: GrowthState['team'][number]['role']) => void;
  toggleIntegration: (id: string) => void;
  resetDemo: () => void;
}

const GrowthContext = createContext<GrowthContextValue | null>(null);

function loadState(): GrowthState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return INITIAL_STATE;
    const parsed = JSON.parse(raw) as Partial<GrowthState>;
    return { ...INITIAL_STATE, ...parsed };
  } catch {
    return INITIAL_STATE;
  }
}

export function GrowthProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<GrowthState>(loadState);
  const [page, setPage] = useState<NavId>('overview');
  const [countryFilter, setCountryFilter] = useState('All');
  const [selectedOppId, setSelectedOppId] = useState<string | null>(null);
  const [barryOpen, setBarryOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore storage quota issues
    }
  }, [state]);

  const notify = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast((curr) => (curr === msg ? null : curr)), 2600);
  };

  const logActivity = (text: string, actor: string, tag: string) => ({
    id: `act-${Date.now()}`,
    text,
    actor,
    time: 'Just now',
    tag,
  });

  const value: GrowthContextValue = {
    state,
    page,
    setPage,
    countryFilter,
    setCountryFilter,
    selectedOppId,
    setSelectedOppId,
    barryOpen,
    setBarryOpen,
    searchOpen,
    setSearchOpen,
    toast,
    notify,
    setWorkspace: (workspace) => {
      setState((s) => ({ ...s, workspace }));
      notify(`Switched workspace to ${workspace}`);
    },
    toggleSaveOpp: (id) => {
      setState((s) => {
        const target = s.opportunities.find((o) => o.id === id);
        if (!target) return s;
        notify(target.saved ? `Removed ${target.company} from saved` : `Saved ${target.company}`);
        return {
          ...s,
          opportunities: s.opportunities.map((o) => (o.id === id ? { ...o, saved: !o.saved } : o)),
        };
      });
    },
    toggleResearchOpp: (id) => {
      setState((s) => {
        const target = s.opportunities.find((o) => o.id === id);
        if (!target) return s;
        notify(`Research summary queued for ${target.company} (Demo)`);
        return {
          ...s,
          opportunities: s.opportunities.map((o) => (o.id === id ? { ...o, researched: true } : o)),
          activity: [logActivity(`Research completed for ${target.company}`, 'Growth Engine', 'Research'), ...s.activity],
        };
      });
    },
    excludeOpp: (id) => {
      setState((s) => {
        const target = s.opportunities.find((o) => o.id === id);
        if (!target) return s;
        notify(`${target.company} excluded from discovery`);
        return {
          ...s,
          opportunities: s.opportunities.map((o) => (o.id === id ? { ...o, excluded: true } : o)),
          excludedDomains: s.excludedDomains.includes(target.domain)
            ? s.excludedDomains
            : [...s.excludedDomains, target.domain],
        };
      });
      setSelectedOppId(null);
    },
    addOppToPipeline: (id) => {
      setState((s) => {
        const opp = s.opportunities.find((o) => o.id === id);
        if (!opp) return s;
        if (s.deals.some((d) => d.opportunityId === id)) {
          notify(`${opp.company} is already in your pipeline`);
          return s;
        }
        notify(`Added ${opp.company} to Opportunity Pipeline`);
        return {
          ...s,
          deals: [
            {
              id: `dl-${Date.now()}`,
              opportunityId: opp.id,
              company: opp.company,
              owner: s.userName,
              value: opp.estValue,
              confirmedRevenue: 0,
              stage: 'Qualified',
              lastActivity: 'Just now',
              nextAction: opp.nextAction,
              notes: [`Added from Explorer (Match ${opp.matchScore}%).`],
              history: ['Identified → Qualified'],
            },
            ...s.deals,
          ],
          activity: [logActivity(`Added ${opp.company} to pipeline`, s.userName, 'Pipeline'), ...s.activity],
        };
      });
    },
    moveDeal: (dealId, stage) => {
      setState((s) => {
        const deal = s.deals.find((d) => d.id === dealId);
        if (!deal || deal.stage === stage) return s;
        notify(`${deal.company} → ${stage}`);
        return {
          ...s,
          deals: s.deals.map((d) =>
            d.id === dealId
              ? {
                  ...d,
                  stage,
                  confirmedRevenue: stage === 'Won' ? d.value : d.confirmedRevenue,
                  lastActivity: 'Just now',
                  history: [...d.history, `${d.stage} → ${stage}`],
                }
              : d
          ),
          activity: [logActivity(`Moved ${deal.company} to ${stage}`, s.userName, 'Pipeline'), ...s.activity],
        };
      });
    },
    addDealNote: (dealId, note) => {
      if (!note.trim()) return;
      setState((s) => ({
        ...s,
        deals: s.deals.map((d) =>
          d.id === dealId ? { ...d, notes: [note.trim(), ...d.notes], lastActivity: 'Just now' } : d
        ),
      }));
      notify('Note saved');
    },
    completeAction: (id) => {
      setState((s) => ({
        ...s,
        actions: s.actions.map((a) => (a.id === id ? { ...a, done: true } : a)),
      }));
      notify('Action marked complete');
    },
    dismissAction: (id) => {
      setState((s) => ({
        ...s,
        actions: s.actions.map((a) => (a.id === id ? { ...a, dismissed: true } : a)),
      }));
    },
    updateDraft: (id, patch) => {
      setState((s) => ({
        ...s,
        drafts: s.drafts.map((d) => (d.id === id ? { ...d, ...patch } : d)),
      }));
    },
    approveDraft: (id) => {
      setState((s) => {
        const d = s.drafts.find((x) => x.id === id);
        if (!d) return s;
        notify(`Draft for ${d.company} approved (Simulated — not sent)`);
        return {
          ...s,
          drafts: s.drafts.map((x) => (x.id === id ? { ...x, status: 'Approved' } : x)),
          activity: [logActivity(`Approved outreach draft for ${d.company}`, s.userName, 'Approval'), ...s.activity],
        };
      });
    },
    sendInboxReply: (threadId, text) => {
      if (!text.trim()) return;
      setState((s) => {
        const t = s.threads.find((x) => x.id === threadId);
        if (!t || t.optedOut) return s;
        notify('Reply queued as simulated message');
        return {
          ...s,
          threads: s.threads.map((x) =>
            x.id === threadId
              ? {
                  ...x,
                  unread: false,
                  updated: 'Just now',
                  messages: [...x.messages, { sender: 'you', text: text.trim(), time: 'Just now' }],
                }
              : x
          ),
          activity: [logActivity(`Replied to ${t.contact} (${t.company})`, s.userName, 'Reply'), ...s.activity],
        };
      });
    },
    optOutThread: (threadId) => {
      setState((s) => {
        const t = s.threads.find((x) => x.id === threadId);
        if (!t) return s;
        notify(`${t.company} added to opt-out suppression`);
        return {
          ...s,
          threads: s.threads.map((x) =>
            x.id === threadId ? { ...x, optedOut: true, category: 'Opt-out', unread: false } : x
          ),
          activity: [logActivity(`Suppressed future outreach for ${t.contact}`, 'Safety Rule', 'Opt-out'), ...s.activity],
        };
      });
    },
    toggleAutomationPause: () => {
      setState((s) => {
        notify(s.automationPaused ? 'Automation resumed (Demo)' : 'Automation paused');
        return { ...s, automationPaused: !s.automationPaused };
      });
    },
    triggerEmergencyStop: () => {
      setState((s) => ({
        ...s,
        emergencyStopped: true,
        automationPaused: true,
        activity: [logActivity('Emergency Stop activated — all workflows halted', s.userName, 'Safety'), ...s.activity],
      }));
      notify('Emergency Stop active — all automation halted');
    },
    resetEmergencyStop: () => {
      setState((s) => ({ ...s, emergencyStopped: false, automationPaused: false }));
      notify('Emergency Stop cleared');
    },
    setAutomationMode: (automationMode) => {
      setState((s) => ({ ...s, automationMode }));
      notify(`Operating mode: ${automationMode === 'assisted' ? 'AI Assisted' : 'Manual'}`);
    },
    updateBusinessInfo: (patch, done) => {
      setState((s) => ({
        ...s,
        businessInfo: { ...s.businessInfo, ...patch },
        onboardingDone: done ?? s.onboardingDone,
      }));
      if (done) notify('Your growth workspace is ready.');
    },
    addExcludedDomain: (domain) => {
      const clean = domain.trim().toLowerCase();
      if (!clean) return;
      setState((s) => ({
        ...s,
        excludedDomains: s.excludedDomains.includes(clean)
          ? s.excludedDomains
          : [...s.excludedDomains, clean],
      }));
      notify(`Excluded ${clean}`);
    },
    removeExcludedDomain: (domain) => {
      setState((s) => ({
        ...s,
        excludedDomains: s.excludedDomains.filter((d) => d !== domain),
      }));
    },
    inviteMember: (email, role) => {
      if (!email.trim()) return;
      setState((s) => ({
        ...s,
        team: [
          ...s.team,
          { id: `tm-${Date.now()}`, name: email.split('@')[0], email: email.trim(), role, status: 'Invited' },
        ],
      }));
      notify(`Invited ${email} (Demo)`);
    },
    toggleIntegration: (id) => {
      setState((s) => ({
        ...s,
        integrations: s.integrations.map((it) =>
          it.id === id && it.status !== 'Planned'
            ? { ...it, status: it.status === 'Connected (Demo)' ? 'Available (Demo)' : 'Connected (Demo)' }
            : it
        ),
      }));
      notify('Integration status updated (Demo)');
    },
    resetDemo: () => {
      localStorage.removeItem(STORAGE_KEY);
      setState(INITIAL_STATE);
      setPage('overview');
      notify('Demo workspace reset to defaults');
    },
  };

  return <GrowthContext.Provider value={value}>{children}</GrowthContext.Provider>;
}

export function useGrowth() {
  const ctx = useContext(GrowthContext);
  if (!ctx) throw new Error('useGrowth must be used inside GrowthProvider');
  return ctx;
}
