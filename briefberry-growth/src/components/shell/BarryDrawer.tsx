import { useEffect, useRef, useState } from 'react';
import { ArrowRight, Send, X } from 'lucide-react';
import { useGrowth } from '../../context/GrowthContext';
import { formatMoney, type NavId } from '../../data/growthData';

interface Msg {
  id: string;
  who: 'barry' | 'user';
  text: string;
  link?: { label: string; page: NavId };
}

const PROMPTS = [
  'Which prospects should I prioritize today?',
  'Summarize my pipeline',
  'Which markets are performing well?',
  'Show conversations requiring attention',
  'Prepare an outreach message',
];

export function BarryDrawer() {
  const { state, barryOpen, setBarryOpen, setPage, setSelectedOppId } = useGrowth();
  const [input, setInput] = useState('');
  const [messages, setMessages] = useState<Msg[]>([
    {
      id: 'b0',
      who: 'barry',
      text: `Ready, ${state.userName}. I can prioritize opportunities, summarize pipeline value, inspect market momentum, or draft outreach grounded in this workspace's demo data.`,
    },
  ]);
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!barryOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setBarryOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [barryOpen, setBarryOpen]);

  useEffect(() => {
    if (barryOpen) endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, barryOpen]);

  if (!barryOpen) return null;

  const respond = (q: string): Msg => {
    const low = q.toLowerCase();
    const active = state.opportunities.filter((o) => !o.excluded);
    const top = [...active].sort((a, b) => b.matchScore - a.matchScore).slice(0, 2);
    const openDeals = state.deals.filter((d) => d.stage !== 'Won' && d.stage !== 'Lost');
    const wonRev = state.deals.filter((d) => d.stage === 'Won').reduce((s, d) => s + d.confirmedRevenue, 0);
    const openVal = openDeals.reduce((s, d) => s + d.value, 0);
    const pendingDrafts = state.drafts.filter((d) => d.status === 'Pending Approval').length;
    const unreadThreads = state.threads.filter((t) => t.unread && !t.optedOut);

    if (low.includes('priorit') || low.includes('prospect') || low.includes('good match')) {
      return {
        id: `b-${Date.now()}`,
        who: 'barry',
        text: `Top matches right now:\n• ${top[0]?.company} (${top[0]?.country}, ${top[0]?.matchScore}% match) — ${top[0]?.signal}\n• ${top[1]?.company} (${top[1]?.country}, ${top[1]?.matchScore}% match) — ${top[1]?.signal}`,
        link: { label: 'Open Opportunity Explorer', page: 'explorer' },
      };
    }
    if (low.includes('pipeline') || low.includes('revenue')) {
      return {
        id: `b-${Date.now()}`,
        who: 'barry',
        text: `Open estimated pipeline: ${formatMoney(openVal)} across ${openDeals.length} active deals.\nConfirmed won revenue: ${formatMoney(wonRev)} (kept separate from estimates).\nLargest deal: Bavaria Toolworks ($96k, Proposal).`,
        link: { label: 'Open Pipeline', page: 'pipeline' },
      };
    }
    if (low.includes('market') || low.includes('country')) {
      return {
        id: `b-${Date.now()}`,
        who: 'barry',
        text: `Germany (64% qualification rate, $160k est.) and India (61%, +31% trend) are currently leading conversion momentum across your target markets.`,
        link: { label: 'Open Market Intelligence', page: 'markets' },
      };
    }
    if (low.includes('conversation') || low.includes('reply') || low.includes('attention')) {
      return {
        id: `b-${Date.now()}`,
        who: 'barry',
        text: unreadThreads.length
          ? `${unreadThreads.length} unread thread(s) need response — lead item: ${unreadThreads[0].contact} (${unreadThreads[0].company}): "${unreadThreads[0].summary}"`
          : `No unread conversations right now. ${pendingDrafts} draft(s) still await human review in Outreach Studio.`,
        link: { label: 'Open Conversations', page: 'conversations' },
      };
    }
    if (low.includes('draft') || low.includes('outreach') || low.includes('message')) {
      return {
        id: `b-${Date.now()}`,
        who: 'barry',
        text: `${pendingDrafts} outreach draft(s) are prepared and halted at Human Review. Open Outreach Studio to edit tone, check cited signals, and approve before any send.`,
        link: { label: 'Open Outreach Studio', page: 'outreach' },
      };
    }
    return {
      id: `b-${Date.now()}`,
      who: 'barry',
      text: `Grounded on demo workspace "${state.workspace}": ${active.length} active opportunities, ${pendingDrafts} draft(s) awaiting approval, and ${formatMoney(openVal)} open pipeline. Try asking about priorities, markets, pipeline, or drafts.`,
      link: { label: 'Return to Overview', page: 'overview' },
    };
  };

  const send = (text: string) => {
    const clean = text.trim();
    if (!clean) return;
    setMessages((m) => [...m, { id: `u-${Date.now()}`, who: 'user', text: clean }, respond(clean)]);
    setInput('');
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end" role="dialog" aria-modal="true" aria-label="Ask Barry command centre">
      <div className="fixed inset-0 bg-navy/20 backdrop-blur-[1px]" onClick={() => setBarryOpen(false)} />
      <aside className="relative z-10 flex h-full w-full max-w-[420px] flex-col border-l border-border bg-warm shadow-2xl">
        <header className="flex items-center justify-between border-b border-border px-5 py-4">
          <div className="flex items-center gap-2.5">
            <img
              src="/assets/barry-avatar.png"
              alt="Barry"
              className="h-8 w-8 rounded-full border border-border object-cover"
              onError={(e) => { (e.currentTarget as HTMLImageElement).style.display = 'none'; }}
            />
            <div>
              <h2 className="font-display text-[15px] font-semibold text-navy leading-tight">Ask Barry</h2>
              <p className="text-[11.5px] text-muted">Contextual intelligence · Demo mode</p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setBarryOpen(false)}
            aria-label="Close Barry"
            className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-md text-muted hover:bg-canvas hover:text-navy"
          >
            <X className="h-4 w-4" />
          </button>
        </header>

        <div className="flex-1 space-y-3 overflow-y-auto px-5 py-4">
          {messages.map((m) => (
            <div key={m.id} className={`flex flex-col ${m.who === 'user' ? 'items-end' : 'items-start'}`}>
              <div
                className={`max-w-[90%] whitespace-pre-line rounded-lg px-3.5 py-2.5 text-[13px] leading-relaxed ${
                  m.who === 'user'
                    ? 'bg-navy text-warm'
                    : 'border border-border bg-white text-navy'
                }`}
              >
                {m.text}
                {m.link && (
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedOppId(null);
                      setPage(m.link!.page);
                      setBarryOpen(false);
                    }}
                    className="mt-2.5 flex cursor-pointer items-center gap-1 border-t border-border pt-2 text-[12px] font-semibold text-cobalt hover:underline"
                  >
                    {m.link.label}
                    <ArrowRight className="h-3 w-3" />
                  </button>
                )}
              </div>
            </div>
          ))}
          <div className="pt-2">
            <div className="mb-2 text-[11px] font-medium text-muted">Suggested prompts</div>
            <div className="flex flex-wrap gap-1.5">
              {PROMPTS.map((p) => (
                <button
                  key={p}
                  type="button"
                  onClick={() => send(p)}
                  className="cursor-pointer rounded-md border border-border bg-white px-2.5 py-1.5 text-left text-[12px] text-navy transition-colors hover:border-cobalt hover:text-cobalt"
                >
                  {p}
                </button>
              ))}
            </div>
          </div>
          <div ref={endRef} />
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            send(input);
          }}
          className="flex items-center gap-2 border-t border-border bg-white p-3.5"
        >
          <input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Ask about priorities, pipeline, markets…"
            className="flex-1 rounded-md border border-border bg-canvas px-3 py-2 text-[13px] text-navy outline-none focus:border-cobalt"
          />
          <button
            type="submit"
            disabled={!input.trim()}
            aria-label="Send"
            className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-md bg-navy text-lime transition-colors hover:bg-navy-soft disabled:opacity-40"
          >
            <Send className="h-4 w-4" />
          </button>
        </form>
      </aside>
    </div>
  );
}
