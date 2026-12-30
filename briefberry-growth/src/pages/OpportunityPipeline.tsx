import { useState } from 'react';
import { X } from 'lucide-react';
import { useGrowth } from '../context/GrowthContext';
import { formatMoney, type DealRecord, type OpportunityStage } from '../data/growthData';

const STAGES: OpportunityStage[] = ['Identified', 'Qualified', 'Engaged', 'Interested', 'Meeting', 'Proposal', 'Won', 'Lost'];

export function OpportunityPipeline() {
  const { state, moveDeal, addDealNote } = useGrowth();
  const [view, setView] = useState<'board' | 'list' | 'forecast'>('board');
  const [dragId, setDragId] = useState<string | null>(null);
  const [activeDealId, setActiveDealId] = useState<string | null>(null);
  const [note, setNote] = useState('');

  const openDeals = state.deals.filter((d) => d.stage !== 'Won' && d.stage !== 'Lost');
  const estTotal = openDeals.reduce((s, d) => s + d.value, 0);
  const wonTotal = state.deals.filter((d) => d.stage === 'Won').reduce((s, d) => s + d.confirmedRevenue, 0);
  const activeDeal: DealRecord | undefined = state.deals.find((d) => d.id === activeDealId);

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-[26px] font-semibold text-navy">Opportunity Pipeline</h1>
          <div className="mt-1 flex flex-wrap gap-4 text-[13px]">
            <span className="text-muted">Estimated open: <strong className="text-navy tabular-nums">{formatMoney(estTotal)}</strong></span>
            <span className="text-muted">Confirmed won: <strong className="text-success tabular-nums">{formatMoney(wonTotal)}</strong></span>
          </div>
        </div>
        <div className="inline-flex rounded-md border border-border bg-white p-0.5 text-[12px]">
          {(['board', 'list', 'forecast'] as const).map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => setView(m)}
              className={`cursor-pointer rounded px-3 py-1 font-medium capitalize ${view === m ? 'bg-navy text-lime' : 'text-muted'}`}
            >
              {m}
            </button>
          ))}
        </div>
      </header>

      {view === 'board' && (
        <div className="flex gap-3 overflow-x-auto pb-3">
          {STAGES.map((stage) => {
            const items = state.deals.filter((d) => d.stage === stage);
            const sum = items.reduce((s, d) => s + d.value, 0);
            return (
              <div
                key={stage}
                onDragOver={(e) => e.preventDefault()}
                onDrop={() => {
                  if (dragId) moveDeal(dragId, stage);
                  setDragId(null);
                }}
                className="flex min-h-[360px] w-[220px] shrink-0 flex-col gap-2.5 border-t-2 border-navy/15 bg-warm p-3"
              >
                <div className="flex items-center justify-between text-[12px]">
                  <span className="font-semibold text-navy">{stage}</span>
                  <span className="text-muted tabular-nums">{formatMoney(sum)}</span>
                </div>
                {items.map((d) => (
                  <button
                    key={d.id}
                    type="button"
                    draggable
                    onDragStart={() => setDragId(d.id)}
                    onClick={() => setActiveDealId(d.id)}
                    className="cursor-grab rounded-md border border-border bg-white p-3 text-left transition-colors hover:border-cobalt active:cursor-grabbing"
                  >
                    <div className="font-medium text-navy text-[13.5px]">{d.company}</div>
                    <div className="mt-1 font-semibold text-cobalt tabular-nums text-[13px]">{formatMoney(d.value)}</div>
                    <div className="mt-1 text-[11px] text-muted">{d.owner} · {d.lastActivity}</div>
                  </button>
                ))}
              </div>
            );
          })}
        </div>
      )}

      {view === 'list' && (
        <div className="overflow-x-auto rounded-lg border border-border bg-white">
          <table className="w-full border-collapse text-left text-[13px]">
            <thead>
              <tr className="border-b border-border bg-warm text-[11px] uppercase tracking-[0.06em] text-muted">
                <th className="px-4 py-3">Company</th>
                <th className="px-4 py-3">Stage</th>
                <th className="px-4 py-3">Owner</th>
                <th className="px-4 py-3">Est. Value</th>
                <th className="px-4 py-3">Next Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {state.deals.map((d) => (
                <tr key={d.id} onClick={() => setActiveDealId(d.id)} className="cursor-pointer hover:bg-warm">
                  <td className="px-4 py-3 font-medium text-navy">{d.company}</td>
                  <td className="px-4 py-3">{d.stage}</td>
                  <td className="px-4 py-3 text-muted">{d.owner}</td>
                  <td className="px-4 py-3 font-semibold tabular-nums">{formatMoney(d.value)}</td>
                  <td className="px-4 py-3 text-muted">{d.nextAction}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {view === 'forecast' && (
        <div className="space-y-4 rounded-xl border border-border bg-white p-6">
          <h2 className="font-display text-[17px] font-semibold text-navy">Stage-weighted forecast (Illustrative)</h2>
          {STAGES.filter((s) => s !== 'Lost').map((st) => {
            const val = state.deals.filter((d) => d.stage === st).reduce((s, d) => s + d.value, 0);
            const pct = estTotal + wonTotal ? Math.round((val / (estTotal + wonTotal)) * 100) : 0;
            return (
              <div key={st}>
                <div className="mb-1 flex justify-between text-[13px]">
                  <span className="font-medium text-navy">{st}</span>
                  <span className="tabular-nums text-muted">{formatMoney(val)} ({pct}%)</span>
                </div>
                <div className="h-2.5 w-full overflow-hidden rounded-full bg-canvas">
                  <div className={`h-full rounded-full ${st === 'Won' ? 'bg-success' : 'bg-cobalt'}`} style={{ width: `${pct}%` }} />
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Opportunity Detail Modal */}
      {activeDeal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4" role="dialog" aria-modal="true">
          <div className="fixed inset-0 bg-navy/25" onClick={() => setActiveDealId(null)} />
          <div className="relative z-10 w-full max-w-[500px] rounded-xl border border-border bg-warm p-6 shadow-2xl">
            <div className="flex items-start justify-between">
              <div>
                <h2 className="font-display text-[20px] font-semibold text-navy">{activeDeal.company}</h2>
                <p className="text-[12.5px] text-muted">
                  Owner: {activeDeal.owner} · Est. {formatMoney(activeDeal.value)}
                </p>
              </div>
              <button type="button" onClick={() => setActiveDealId(null)} className="cursor-pointer p-1 text-muted hover:text-navy">
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-4">
              <label className="text-[11.5px] font-semibold uppercase tracking-[0.06em] text-muted">Move stage</label>
              <select
                value={activeDeal.stage}
                onChange={(e) => moveDeal(activeDeal.id, e.target.value as OpportunityStage)}
                className="mt-1 block w-full rounded-md border border-border bg-white px-3 py-2 text-[13px]"
              >
                {STAGES.map((s) => <option key={s}>{s}</option>)}
              </select>
            </div>

            <div className="mt-4">
              <div className="text-[11.5px] font-semibold uppercase tracking-[0.06em] text-muted">Notes</div>
              <ul className="mt-1.5 space-y-1 text-[13px] text-navy">
                {activeDeal.notes.map((n, i) => <li key={i}>• {n}</li>)}
              </ul>
              <div className="mt-2 flex gap-2">
                <input value={note} onChange={(e) => setNote(e.target.value)} placeholder="Add a note…" className="flex-1 rounded-md border border-border bg-white px-3 py-1.5 text-[13px]" />
                <button
                  type="button"
                  onClick={() => {
                    addDealNote(activeDeal.id, note);
                    setNote('');
                  }}
                  className="cursor-pointer rounded-md bg-navy px-3 py-1.5 text-[12px] font-medium text-lime"
                >
                  Save
                </button>
              </div>
            </div>

            <div className="mt-4 border-t border-border pt-3 text-[11.5px] text-muted">
              Stage history: {activeDeal.history.join(' · ')}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
