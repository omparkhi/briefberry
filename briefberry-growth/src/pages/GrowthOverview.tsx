import { useState } from 'react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { ArrowRight, Check, X } from 'lucide-react';
import { useGrowth } from '../context/GrowthContext';
import { MARKET_DATA, MOMENTUM_SERIES, formatMoney } from '../data/growthData';

type MomentumMetric = 'discovery' | 'engagement' | 'meetings' | 'pipeline';
type LowerTab = 'actions' | 'journey' | 'markets' | 'activity';

export function GrowthOverview() {
  const {
    state,
    setPage,
    setSelectedOppId,
    setCountryFilter,
    completeAction,
    dismissAction,
  } = useGrowth();

  const [bucket, setBucket] = useState<'attention' | 'recommended' | 'upcoming'>('attention');
  const [metric, setMetric] = useState<MomentumMetric>('pipeline');
  const [lowerTab, setLowerTab] = useState<LowerTab>('actions');

  const activeOpps = state.opportunities.filter((o) => !o.excluded);
  const spotlight = [...activeOpps].sort((a, b) => b.matchScore - a.matchScore).slice(0, 3);
  const openDeals = state.deals.filter((d) => d.stage !== 'Won' && d.stage !== 'Lost');
  const openPipeline = openDeals.reduce((s, d) => s + d.value, 0);
  const activeConvs = state.threads.filter((t) => !t.optedOut).length;
  const scheduledMeetings = state.meetings.filter((m) => m.status !== 'Completed').length;
  const pendingDrafts = state.drafts.filter((d) => d.status === 'Pending Approval').length;
  const pendingActionCount = state.actions.filter((a) => !a.dismissed && !a.done).length;
  const visibleActions = state.actions.filter((a) => !a.dismissed && !a.done && a.bucket === bucket);

  const hour = new Date().getHours();
  const greet = hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening';

  const journey = [
    { step: 'Discover', count: activeOpps.length + 36, rate: '100%', note: 'Target matches' },
    { step: 'Understand', count: activeOpps.filter((o) => o.researched).length + 14, rate: '43%', note: 'Researched & scored' },
    { step: 'Engage', count: activeConvs + 5, rate: '44%', note: 'Active sequences' },
    { step: 'Convert', count: openDeals.length, rate: '63%', note: 'Open deals' },
  ];

  const metricMeta: Record<MomentumMetric, { label: string; short: string; color: string }> = {
    discovery: { label: 'Discovery', short: 'Discovery', color: '#1747B1' },
    engagement: { label: 'Replies', short: 'Engagement', color: '#16865C' },
    meetings: { label: 'Meetings', short: 'Meetings', color: '#10233F' },
    pipeline: { label: 'Pipeline ($k)', short: 'Pipeline', color: '#1747B1' },
  };

  return (
    <div className="space-y-4">
      {/* Compact Editorial Growth Briefing Banner */}
      <section className="rounded-xl bg-navy px-5 py-4 text-warm sm:px-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="min-w-0 flex-1">
            <div className="inline-flex items-center gap-2 text-[11.5px] font-medium text-lime">
              <span className="h-1.5 w-1.5 rounded-full bg-lime" />
              Daily Growth Briefing · {state.workspace}
            </div>
            <h1 className="mt-1 font-display text-[23px] font-semibold leading-tight tracking-[-0.025em]">
              {greet}, {state.userName}.
            </h1>
            <p className="mt-0.5 truncate text-[13px] text-warm/75">
              {state.growthObjective}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-5 border-t border-white/12 pt-3 lg:border-l lg:border-t-0 lg:pl-5 lg:pt-0">
            <div className="text-[12px]">
              <div className="text-warm/60">Pending</div>
              <div className="font-semibold tabular-nums">{pendingDrafts} draft{pendingDrafts === 1 ? '' : 's'}</div>
            </div>
            <div className="text-[12px]">
              <div className="text-warm/60">Top match</div>
              <div className="font-medium text-lime">
                {spotlight[0]?.company} ({spotlight[0]?.matchScore}%)
              </div>
            </div>
            <button
              type="button"
              onClick={() => setPage('explorer')}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-md bg-lime px-3.5 py-2 text-[12.5px] font-semibold text-navy transition-opacity hover:opacity-90"
            >
              Explore Opportunities
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </section>

      {/* Compact Horizontal Growth Snapshot Strip */}
      <section className="overflow-x-auto rounded-lg border border-border bg-warm">
        <div className="grid min-w-[640px] grid-cols-5 divide-x divide-border">
          {[
            { label: 'New Opportunities', val: String(activeOpps.length), sub: '4 regions' },
            { label: 'Qualified Prospects', val: String(activeOpps.filter((o) => o.matchScore >= 85).length), sub: '85%+ fit' },
            { label: 'Active Conversations', val: String(activeConvs), sub: `${state.threads.filter((t) => t.unread).length} unread` },
            { label: 'Meetings Scheduled', val: String(scheduledMeetings), sub: 'Demo calendar' },
            { label: 'Est. Pipeline Value', val: formatMoney(openPipeline), sub: 'Open estimates' },
          ].map((item) => (
            <div key={item.label} className="px-4 py-3">
              <div className="text-[11.5px] font-medium text-muted">{item.label}</div>
              <div className="mt-0.5 flex items-baseline gap-2">
                <span className="font-display text-[22px] font-semibold tracking-[-0.025em] text-navy tabular-nums">
                  {item.val}
                </span>
                <span className="text-[11px] text-muted">{item.sub}</span>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Main Above-the-Fold Split: Spotlight (7) + Growth Momentum Chart (5) */}
      <div className="grid gap-4 lg:grid-cols-12">
        {/* Opportunity Spotlight */}
        <section className="flex flex-col rounded-lg border border-border bg-white lg:col-span-7">
          <div className="flex items-center justify-between border-b border-border px-4 py-3">
            <div>
              <h2 className="font-display text-[16px] font-semibold text-navy">Opportunity spotlight</h2>
              <p className="text-[11.5px] text-muted">Highest-conviction matches from recent buying signals.</p>
            </div>
            <button
              type="button"
              onClick={() => setPage('explorer')}
              className="cursor-pointer text-[12px] font-medium text-cobalt hover:underline"
            >
              View all →
            </button>
          </div>

          <div className="divide-y divide-border">
            {spotlight.map((opp, idx) => (
              <article
                key={opp.id}
                className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 transition-colors hover:bg-warm"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-muted">
                    <span className="font-semibold text-navy tabular-nums">0{idx + 1}</span>
                    <span>·</span>
                    <span>{opp.industry}</span>
                    <span>·</span>
                    <span>{opp.country}</span>
                    <span>·</span>
                    <span className="font-semibold text-cobalt tabular-nums">{opp.matchScore}% match</span>
                  </div>
                  <div className="mt-0.5 flex flex-wrap items-baseline gap-2">
                    <h3 className="font-display text-[15px] font-semibold text-navy">{opp.company}</h3>
                    <span className="text-[11.5px] font-medium text-success">Est. {formatMoney(opp.estValue)}</span>
                  </div>
                  <p className="truncate text-[12px] text-muted">{opp.signal}</p>
                </div>

                <button
                  type="button"
                  onClick={() => setSelectedOppId(opp.id)}
                  className="inline-flex shrink-0 cursor-pointer items-center gap-1 rounded-md border border-border-strong bg-white px-2.5 py-1.5 text-[12px] font-medium text-navy transition-colors hover:border-navy hover:bg-navy hover:text-warm"
                >
                  Explore
                  <ArrowRight className="h-3 w-3" />
                </button>
              </article>
            ))}
          </div>
        </section>

        {/* Growth Momentum Chart */}
        <section className="flex flex-col rounded-lg border border-border bg-white p-4 lg:col-span-5">
          <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="font-display text-[16px] font-semibold text-navy">Growth momentum</h2>
              <p className="text-[11.5px] text-muted">6-week illustrative trend</p>
            </div>
            <div className="flex gap-1">
              {(Object.keys(metricMeta) as MomentumMetric[]).map((k) => (
                <button
                  key={k}
                  type="button"
                  onClick={() => setMetric(k)}
                  className={`cursor-pointer rounded px-2 py-0.5 text-[11px] font-medium transition-colors ${
                    metric === k ? 'bg-navy text-lime' : 'bg-canvas text-muted hover:text-navy'
                  }`}
                >
                  {metricMeta[k].short}
                </button>
              ))}
            </div>
          </div>

          <div className="h-[192px] w-full flex-1">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={MOMENTUM_SERIES}>
                <defs>
                  <linearGradient id="gmFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor={metricMeta[metric].color} stopOpacity={0.18} />
                    <stop offset="100%" stopColor={metricMeta[metric].color} stopOpacity={0.01} />
                  </linearGradient>
                </defs>
                <CartesianGrid stroke="#E4E8EF" vertical={false} />
                <XAxis dataKey="label" tick={{ fill: '#68758A', fontSize: 11 }} axisLine={false} tickLine={false} />
                <YAxis width={30} tick={{ fill: '#68758A', fontSize: 11 }} axisLine={false} tickLine={false} />
                <Tooltip
                  contentStyle={{ background: '#10233F', border: 'none', borderRadius: 8, color: '#FCFCFA', fontSize: 12 }}
                  itemStyle={{ color: '#C8F04A' }}
                />
                <Area
                  type="monotone"
                  dataKey={metric}
                  name={metricMeta[metric].label}
                  stroke={metricMeta[metric].color}
                  strokeWidth={2.2}
                  fill="url(#gmFill)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </section>
      </div>

      {/* Tabbed Operational Workspace (eliminates vertical stacking / endless scrolling) */}
      <section className="rounded-lg border border-border bg-white">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border px-4">
          <div className="flex overflow-x-auto" role="tablist">
            {([
              ['actions', `Today’s Actions (${pendingActionCount})`],
              ['journey', 'Growth Journey'],
              ['markets', 'Market Pulse'],
              ['activity', 'Recent Activity'],
            ] as const).map(([id, label]) => (
              <button
                key={id}
                type="button"
                role="tab"
                aria-selected={lowerTab === id}
                onClick={() => setLowerTab(id)}
                className={`cursor-pointer whitespace-nowrap border-b-2 px-3.5 py-3 text-[13px] font-medium transition-colors ${
                  lowerTab === id
                    ? 'border-cobalt text-navy'
                    : 'border-transparent text-muted hover:text-navy'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          {lowerTab === 'actions' && (
            <div className="flex gap-1 py-2">
              {([
                ['attention', 'Attention'],
                ['recommended', 'Recommended'],
                ['upcoming', 'Upcoming'],
              ] as const).map(([id, label]) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => setBucket(id)}
                  className={`cursor-pointer rounded-full px-2.5 py-0.5 text-[11.5px] font-medium transition-colors ${
                    bucket === id ? 'bg-cobalt-wash text-cobalt' : 'text-muted hover:bg-canvas'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          )}

          {lowerTab === 'markets' && (
            <button
              type="button"
              onClick={() => setPage('markets')}
              className="cursor-pointer py-2 text-[12px] font-medium text-cobalt hover:underline"
            >
              Full market view →
            </button>
          )}
        </div>

        <div className="p-4">
          {lowerTab === 'actions' && (
            <ul className="divide-y divide-border">
              {visibleActions.length === 0 ? (
                <li className="py-5 text-center text-[13px] text-muted">Nothing left in this queue.</li>
              ) : (
                visibleActions.map((a) => (
                  <li key={a.id} className="flex flex-wrap items-center justify-between gap-3 py-2.5">
                    <div className="min-w-0 flex-1">
                      <div className="text-[13.5px] font-medium text-navy">{a.title}</div>
                      <div className="truncate text-[12px] text-muted">{a.context}</div>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => setPage(a.targetPage)}
                        className="cursor-pointer rounded-md border border-border bg-warm px-2.5 py-1 text-[12px] font-medium text-cobalt hover:border-cobalt"
                      >
                        {a.actionLabel}
                      </button>
                      <button
                        type="button"
                        onClick={() => completeAction(a.id)}
                        title="Complete"
                        aria-label="Mark complete"
                        className="cursor-pointer rounded p-1 text-success hover:bg-success-wash"
                      >
                        <Check className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => dismissAction(a.id)}
                        title="Dismiss"
                        aria-label="Dismiss"
                        className="cursor-pointer rounded p-1 text-muted hover:bg-canvas hover:text-navy"
                      >
                        <X className="h-4 w-4" />
                      </button>
                    </div>
                  </li>
                ))
              )}
            </ul>
          )}

          {lowerTab === 'journey' && (
            <div className="space-y-3">
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                {journey.map((stage, idx) => (
                  <div key={stage.step} className="border-t-2 border-navy bg-warm px-4 py-3">
                    <div className="flex items-center justify-between text-[11px] font-medium text-muted">
                      <span>0{idx + 1}</span>
                      <span className="font-semibold text-success tabular-nums">{stage.rate}</span>
                    </div>
                    <div className="mt-1 font-display text-[15px] font-semibold text-navy">{stage.step}</div>
                    <div className="flex items-baseline gap-2">
                      <span className="font-display text-[22px] font-semibold text-cobalt tabular-nums">{stage.count}</span>
                      <span className="text-[11.5px] text-muted">{stage.note}</span>
                    </div>
                  </div>
                ))}
              </div>
              <p className="text-[12px] text-muted">
                <span className="font-medium text-warning">Current bottleneck:</span> 2 researched opportunities are paused at email verification or Human Review before outreach.
              </p>
            </div>
          )}

          {lowerTab === 'markets' && (
            <ul className="grid gap-x-6 gap-y-3 sm:grid-cols-2">
              {MARKET_DATA.map((m) => (
                <li key={m.code}>
                  <button
                    type="button"
                    onClick={() => {
                      setCountryFilter(m.country);
                      setPage('explorer');
                    }}
                    className="group w-full cursor-pointer text-left"
                  >
                    <div className="flex items-center justify-between text-[13px]">
                      <span className="font-medium text-navy group-hover:text-cobalt">
                        <span className="mr-2 font-mono text-[11px] text-muted">{m.code}</span>
                        {m.country}
                      </span>
                      <span className="tabular-nums text-muted">
                        {m.opps} opps · <span className="font-medium text-success">{m.trend}</span>
                      </span>
                    </div>
                    <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-border">
                      <div
                        className="h-full rounded-full bg-navy transition-colors group-hover:bg-cobalt"
                        style={{ width: `${Math.round((m.opps / 20) * 100)}%` }}
                      />
                    </div>
                  </button>
                </li>
              ))}
            </ul>
          )}

          {lowerTab === 'activity' && (
            <ol className="space-y-2.5 border-l border-border pl-4">
              {state.activity.slice(0, 6).map((act) => (
                <li key={act.id} className="relative flex flex-wrap items-baseline justify-between gap-2 text-[12.5px]">
                  <span className="absolute -left-[20.5px] top-1.5 h-2 w-2 rounded-full bg-cobalt ring-4 ring-white" />
                  <span>
                    <span className="font-medium text-navy">{act.actor}</span>{' '}
                    <span className="text-muted">— {act.text}</span>
                  </span>
                  <span className="text-[11px] text-muted tabular-nums">{act.time}</span>
                </li>
              ))}
            </ol>
          )}
        </div>
      </section>
    </div>
  );
}
