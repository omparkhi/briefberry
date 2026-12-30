import { useEffect } from 'react';
import { Bookmark, CheckCircle2, Mail, Plus, Search, ShieldOff, X } from 'lucide-react';
import { useGrowth } from '../../context/GrowthContext';
import { formatMoney } from '../../data/growthData';

export function OpportunityDrawer() {
  const {
    state,
    selectedOppId,
    setSelectedOppId,
    toggleSaveOpp,
    toggleResearchOpp,
    excludeOpp,
    addOppToPipeline,
    setPage,
  } = useGrowth();

  const opp = state.opportunities.find((o) => o.id === selectedOppId);

  useEffect(() => {
    if (!opp) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setSelectedOppId(null);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [opp, setSelectedOppId]);

  if (!opp) return null;

  return (
    <div className="fixed inset-0 z-50 flex justify-end" role="dialog" aria-modal="true" aria-label={opp.company}>
      <div className="fixed inset-0 bg-navy/20 backdrop-blur-[1px]" onClick={() => setSelectedOppId(null)} />
      <aside className="relative z-10 flex h-full w-full max-w-[480px] flex-col border-l border-border bg-warm shadow-2xl">
        <header className="border-b border-border px-6 py-5">
          <div className="flex items-start justify-between gap-3">
            <div>
              <div className="text-[11.5px] font-medium text-muted">{opp.industry} · {opp.city}, {opp.country}</div>
              <h2 className="mt-1 font-display text-[22px] font-semibold text-navy">{opp.company}</h2>
              <a href={`https://${opp.domain}`} target="_blank" rel="noreferrer" className="text-[12.5px] text-cobalt hover:underline">
                {opp.domain}
              </a>
            </div>
            <button type="button" onClick={() => setSelectedOppId(null)} aria-label="Close" className="cursor-pointer rounded-md p-1.5 text-muted hover:bg-canvas hover:text-navy">
              <X className="h-4 w-4" />
            </button>
          </div>
          <div className="mt-4 flex flex-wrap items-center gap-4 border-t border-border pt-3.5 text-[12.5px]">
            <div>
              <span className="text-muted">Match</span>
              <span className="ml-1.5 font-semibold text-navy tabular-nums">{opp.matchScore}%</span>
            </div>
            <div className="h-3.5 w-px bg-border" />
            <div>
              <span className="text-muted">Est. value</span>
              <span className="ml-1.5 font-semibold text-navy tabular-nums">{formatMoney(opp.estValue)}</span>
            </div>
            <div className="h-3.5 w-px bg-border" />
            <div>
              <span className="text-muted">Email</span>
              <span className={`ml-1.5 font-medium ${opp.emailStatus === 'Verified' ? 'text-success' : 'text-warning'}`}>
                {opp.emailStatus}
              </span>
            </div>
          </div>
        </header>

        <div className="flex-1 space-y-6 overflow-y-auto px-6 py-5 text-[13.5px]">
          <section>
            <h3 className="text-[11.5px] font-semibold uppercase tracking-[0.06em] text-muted">Overview</h3>
            <p className="mt-1.5 leading-relaxed text-navy">{opp.description}</p>
            <p className="mt-1 text-[12.5px] text-muted">Team size: {opp.size} employees</p>
          </section>

          <section className="border-l-2 border-lime pl-4">
            <h3 className="text-[11.5px] font-semibold uppercase tracking-[0.06em] text-muted">Why recommended</h3>
            <p className="mt-1 leading-relaxed text-navy">{opp.matchReason}</p>
          </section>

          <section className="border-t border-border pt-4">
            <h3 className="text-[11.5px] font-semibold uppercase tracking-[0.06em] text-muted">Recent buying signal</h3>
            <p className="mt-1.5 font-medium text-navy">{opp.signal}</p>
            <p className="mt-1 text-[12px] text-muted">{opp.signalSource} · Detected {opp.signalDate}</p>
          </section>

          <section className="border-t border-border pt-4">
            <h3 className="text-[11.5px] font-semibold uppercase tracking-[0.06em] text-muted">Key contact</h3>
            <div className="mt-2 flex items-center justify-between">
              <div>
                <div className="font-medium text-navy">{opp.decisionMaker}</div>
                <div className="text-[12.5px] text-muted">{opp.role}</div>
              </div>
              <span className={`inline-flex items-center gap-1 text-[12px] font-medium ${opp.emailStatus === 'Verified' ? 'text-success' : 'text-warning'}`}>
                <CheckCircle2 className="h-3.5 w-3.5" />
                {opp.emailStatus}
              </span>
            </div>
          </section>

          <section className="border-t border-border pt-4">
            <h3 className="text-[11.5px] font-semibold uppercase tracking-[0.06em] text-muted">Identified requirements</h3>
            <ul className="mt-2 space-y-1.5 text-[13px] text-navy">
              {opp.requirements.map((r) => (
                <li key={r} className="flex items-start gap-2">
                  <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-cobalt" />
                  {r}
                </li>
              ))}
            </ul>
          </section>
        </div>

        <footer className="flex flex-wrap items-center gap-2 border-t border-border bg-white px-6 py-4">
          <button
            type="button"
            onClick={() => {
              addOppToPipeline(opp.id);
              setSelectedOppId(null);
            }}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-md bg-navy px-3.5 py-2 text-[12.5px] font-medium text-warm hover:bg-navy-soft"
          >
            <Plus className="h-3.5 w-3.5 text-lime" />
            Add to Pipeline
          </button>
          <button
            type="button"
            onClick={() => {
              setSelectedOppId(null);
              setPage('outreach');
            }}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-md border border-border bg-white px-3 py-2 text-[12.5px] font-medium text-navy hover:border-border-strong"
          >
            <Mail className="h-3.5 w-3.5" />
            Prepare outreach
          </button>
          <button
            type="button"
            onClick={() => toggleSaveOpp(opp.id)}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-md border border-border bg-white px-3 py-2 text-[12.5px] font-medium text-navy hover:border-border-strong"
          >
            <Bookmark className={`h-3.5 w-3.5 ${opp.saved ? 'fill-cobalt text-cobalt' : ''}`} />
            {opp.saved ? 'Saved' : 'Save'}
          </button>
          <button
            type="button"
            onClick={() => toggleResearchOpp(opp.id)}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-md border border-border bg-white px-3 py-2 text-[12.5px] font-medium text-navy hover:border-border-strong"
          >
            <Search className="h-3.5 w-3.5" />
            Research
          </button>
          <button
            type="button"
            onClick={() => excludeOpp(opp.id)}
            className="ml-auto inline-flex cursor-pointer items-center gap-1 text-[12px] font-medium text-danger hover:underline"
          >
            <ShieldOff className="h-3.5 w-3.5" />
            Exclude
          </button>
        </footer>
      </aside>
    </div>
  );
}
