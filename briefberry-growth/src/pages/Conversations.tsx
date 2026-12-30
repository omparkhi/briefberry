import { useState } from 'react';
import { PanelRightClose, PanelRightOpen, Send, ShieldOff } from 'lucide-react';
import { useGrowth } from '../context/GrowthContext';

export function Conversations() {
  const { state, sendInboxReply, optOutThread } = useGrowth();
  const [filter, setFilter] = useState('All');
  const [selectedId, setSelectedId] = useState(state.threads[0]?.id || '');
  const [intelOpen, setIntelOpen] = useState(true);
  const [draft, setDraft] = useState('');

  const filtered = state.threads.filter((t) => (filter === 'All' ? true : t.category === filter));
  const thread = filtered.find((t) => t.id === selectedId) || filtered[0] || state.threads[0];

  const handleSend = () => {
    if (!thread || !draft.trim() || thread.optedOut) return;
    sendInboxReply(thread.id, draft);
    setDraft('');
  };

  return (
    <div className="space-y-4">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-[26px] font-semibold text-navy">Conversations</h1>
          <p className="text-[13.5px] text-muted">Focused messaging area with an expandable intelligence panel.</p>
        </div>
        <div className="flex flex-wrap gap-1.5">
          {['All', 'Interested', 'Follow-up', 'Meetings', 'Opt-out'].map((c) => (
            <button
              key={c}
              type="button"
              onClick={() => setFilter(c)}
              className={`cursor-pointer rounded-md px-2.5 py-1 text-[12px] font-medium ${
                filter === c ? 'bg-navy text-lime' : 'border border-border bg-white text-muted hover:text-navy'
              }`}
            >
              {c}
            </button>
          ))}
        </div>
      </header>

      <div className="flex min-h-[540px] flex-col overflow-hidden rounded-xl border border-border bg-white lg:flex-row">
        {/* Compact thread list */}
        <aside className="w-full shrink-0 border-b border-border bg-warm lg:w-[260px] lg:border-b-0 lg:border-r">
          <ul className="divide-y divide-border">
            {filtered.map((t) => (
              <li key={t.id}>
                <button
                  type="button"
                  onClick={() => setSelectedId(t.id)}
                  className={`w-full cursor-pointer px-4 py-3.5 text-left transition-colors ${
                    t.id === thread?.id ? 'bg-white border-l-2 border-cobalt' : 'hover:bg-white/60'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-[13.5px] font-medium text-navy">{t.contact}</span>
                    {t.unread && !t.optedOut && <span className="h-2 w-2 rounded-full bg-cobalt" />}
                  </div>
                  <div className="text-[12px] text-muted">{t.company} · {t.updated}</div>
                  <span className={`mt-1 inline-block text-[11px] font-medium ${t.optedOut ? 'text-danger' : 'text-cobalt'}`}>
                    {t.optedOut ? 'Opted out' : t.category}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </aside>

        {/* Expandable main message area */}
        {thread && (
          <section className="flex min-w-0 flex-1 flex-col">
            <div className="flex items-center justify-between border-b border-border px-5 py-3.5">
              <div>
                <div className="font-display text-[15px] font-semibold text-navy">{thread.contact}</div>
                <div className="text-[12px] text-muted">{thread.role} · {thread.company}</div>
              </div>
              <div className="flex items-center gap-2">
                {!thread.optedOut && (
                  <button
                    type="button"
                    onClick={() => optOutThread(thread.id)}
                    className="inline-flex cursor-pointer items-center gap-1 rounded-md border border-danger/30 px-2.5 py-1 text-[11.5px] font-medium text-danger hover:bg-danger-wash"
                  >
                    <ShieldOff className="h-3.5 w-3.5" />
                    Opt out
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setIntelOpen((v) => !v)}
                  title="Toggle intelligence panel"
                  className="cursor-pointer rounded-md border border-border p-1.5 text-muted hover:text-navy"
                >
                  {intelOpen ? <PanelRightClose className="h-4 w-4" /> : <PanelRightOpen className="h-4 w-4" />}
                </button>
              </div>
            </div>

            <div className="flex-1 space-y-3 overflow-y-auto p-5">
              {thread.messages.map((m, idx) => (
                <div key={idx} className={`flex flex-col ${m.sender === 'you' ? 'items-end' : 'items-start'}`}>
                  <div
                    className={`max-w-[80%] rounded-lg px-4 py-2.5 text-[13.5px] leading-relaxed ${
                      m.sender === 'you' ? 'bg-navy text-warm' : 'bg-canvas text-navy'
                    }`}
                  >
                    {m.text}
                  </div>
                  <span className="mt-1 text-[11px] text-muted">{m.time}</span>
                </div>
              ))}
            </div>

            <div className="border-t border-border bg-warm p-3.5">
              {thread.optedOut ? (
                <div className="text-center text-[12.5px] font-medium text-danger">
                  Contact opted out — future outreach is blocked immediately.
                </div>
              ) : (
                <div className="flex gap-2">
                  <input
                    value={draft}
                    onChange={(e) => setDraft(e.target.value)}
                    placeholder="Write a reply (simulated draft)…"
                    className="flex-1 rounded-md border border-border bg-white px-3 py-2 text-[13px] outline-none focus:border-cobalt"
                  />
                  <button
                    type="button"
                    onClick={handleSend}
                    className="inline-flex cursor-pointer items-center gap-1.5 rounded-md bg-navy px-4 py-2 text-[12.5px] font-medium text-lime"
                  >
                    <Send className="h-3.5 w-3.5" />
                    Send (Sim)
                  </button>
                </div>
              )}
            </div>
          </section>
        )}

        {/* Collapsible contextual intelligence drawer */}
        {intelOpen && thread && (
          <aside className="w-full shrink-0 space-y-4 border-t border-border bg-warm p-5 lg:w-[270px] lg:border-l lg:border-t-0">
            <div>
              <div className="text-[11px] font-semibold uppercase tracking-[0.06em] text-muted">Summary</div>
              <p className="mt-1.5 text-[12.5px] leading-relaxed text-navy">{thread.summary}</p>
            </div>
            <div className="border-t border-border pt-4">
              <div className="text-[11px] font-semibold uppercase tracking-[0.06em] text-muted">Suggested response (Draft)</div>
              <p className="mt-1.5 rounded-md border border-border bg-white p-3 text-[12px] leading-relaxed text-navy">
                {thread.suggestedReply}
              </p>
              {!thread.optedOut && (
                <button
                  type="button"
                  onClick={() => setDraft(thread.suggestedReply)}
                  className="mt-2 cursor-pointer text-[12px] font-semibold text-cobalt hover:underline"
                >
                  Load into composer →
                </button>
              )}
            </div>
          </aside>
        )}
      </div>
    </div>
  );
}
