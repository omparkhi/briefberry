import { useState } from 'react';
import { Check, Eye, PenLine, ShieldCheck } from 'lucide-react';
import { useGrowth } from '../context/GrowthContext';

export function OutreachStudio() {
  const { state, updateDraft, approveDraft } = useGrowth();
  const [selectedId, setSelectedId] = useState(state.drafts[0]?.id || '');
  const [preview, setPreview] = useState(false);

  const draft = state.drafts.find((d) => d.id === selectedId) || state.drafts[0];
  if (!draft) return null;

  return (
    <div className="space-y-5">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-[26px] font-semibold text-navy">Outreach Studio</h1>
          <p className="mt-1 text-[13.5px] text-muted">
            Document-first message editor with cited research and mandatory human approval before send.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setPreview((v) => !v)}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-md border border-border bg-white px-3 py-1.5 text-[12.5px] font-medium text-navy hover:border-border-strong"
          >
            {preview ? <PenLine className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
            {preview ? 'Edit draft' : 'Preview'}
          </button>
          <button
            type="button"
            onClick={() => approveDraft(draft.id)}
            disabled={draft.status === 'Approved'}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-md bg-navy px-3.5 py-1.5 text-[12.5px] font-medium text-lime hover:bg-navy-soft disabled:opacity-50"
          >
            <Check className="h-3.5 w-3.5" />
            {draft.status === 'Approved' ? 'Approved (Sim)' : 'Approve draft'}
          </button>
        </div>
      </header>

      {/* Three-part editor workspace */}
      <div className="grid min-h-[520px] overflow-hidden rounded-xl border border-border bg-white lg:grid-cols-12">
        {/* Audience panel */}
        <aside className="border-b border-border bg-warm lg:col-span-3 lg:border-b-0 lg:border-r">
          <div className="border-b border-border px-4 py-3 text-[11px] font-semibold uppercase tracking-[0.06em] text-muted">
            Audience ({state.drafts.length})
          </div>
          <ul className="divide-y divide-border">
            {state.drafts.map((d) => (
              <li key={d.id}>
                <button
                  type="button"
                  onClick={() => setSelectedId(d.id)}
                  className={`w-full cursor-pointer px-4 py-3.5 text-left transition-colors ${
                    d.id === draft.id ? 'bg-white border-l-2 border-cobalt' : 'hover:bg-white/60'
                  }`}
                >
                  <div className="text-[13.5px] font-medium text-navy">{d.company}</div>
                  <div className="text-[12px] text-muted">{d.recipient}</div>
                  <span
                    className={`mt-1.5 inline-block text-[11px] font-semibold ${
                      d.status === 'Approved' ? 'text-success' : 'text-warning'
                    }`}
                  >
                    {d.status}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </aside>

        {/* Message document editor */}
        <section className="flex flex-col p-6 lg:col-span-6">
          <div className="mb-4 flex flex-wrap items-center gap-3 border-b border-border pb-3 text-[12px]">
            <span className="text-muted">Tone:</span>
            {(['Consultative', 'Direct', 'Executive'] as const).map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => updateDraft(draft.id, { tone: t })}
                className={`cursor-pointer rounded px-2 py-0.5 font-medium ${
                  draft.tone === t ? 'bg-cobalt-wash text-cobalt' : 'text-muted hover:text-navy'
                }`}
              >
                {t}
              </button>
            ))}
            <span className="ml-auto text-muted">{draft.objective}</span>
          </div>

          {preview ? (
            <div className="flex-1 space-y-4 rounded-lg border border-border bg-warm p-5">
              <div className="text-[12px] text-muted">To: <strong className="text-navy">{draft.recipient}</strong></div>
              <div className="font-display text-[17px] font-semibold text-navy">{draft.subject}</div>
              <div className="whitespace-pre-line text-[14px] leading-relaxed text-navy">{draft.body}</div>
            </div>
          ) : (
            <div className="flex flex-1 flex-col gap-3">
              <input
                value={draft.subject}
                onChange={(e) => updateDraft(draft.id, { subject: e.target.value })}
                aria-label="Subject"
                className="border-b border-border bg-transparent pb-2 font-display text-[18px] font-semibold text-navy outline-none focus:border-cobalt"
              />
              <textarea
                value={draft.body}
                onChange={(e) => updateDraft(draft.id, { body: e.target.value })}
                aria-label="Email body"
                className="min-h-[300px] flex-1 resize-none bg-transparent text-[14px] leading-relaxed text-navy outline-none"
              />
            </div>
          )}
        </section>

        {/* Intelligence panel */}
        <aside className="space-y-5 border-t border-border bg-warm p-5 lg:col-span-3 lg:border-l lg:border-t-0">
          <div>
            <div className="text-[11px] font-semibold uppercase tracking-[0.06em] text-muted">Draft quality</div>
            <div className="mt-1.5 flex items-baseline gap-2">
              <span className="font-display text-[26px] font-semibold text-navy tabular-nums">{draft.qualityScore}</span>
              <span className="text-[12px] text-muted">/ 100</span>
            </div>
            <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-border">
              <div className="h-full rounded-full bg-success" style={{ width: `${draft.qualityScore}%` }} />
            </div>
          </div>

          <div className="border-t border-border pt-4">
            <div className="text-[11px] font-semibold uppercase tracking-[0.06em] text-muted">Cited evidence</div>
            <ul className="mt-2 space-y-2 text-[12.5px] text-navy">
              {draft.citations.map((c) => (
                <li key={c} className="border-l-2 border-lime pl-2.5">{c}</li>
              ))}
            </ul>
          </div>

          <div className="border-t border-border pt-4 text-[12px] text-muted">
            <div className="flex items-center gap-1.5 font-medium text-navy">
              <ShieldCheck className="h-4 w-4 text-success" />
              Approval gate active
            </div>
            <p className="mt-1 leading-relaxed">
              Approving simulates dispatch readiness only. Live sending requires an authorized OAuth mailbox (Phase B).
            </p>
          </div>
        </aside>
      </div>
    </div>
  );
}
