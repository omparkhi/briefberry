import { useState } from 'react';
import { Bar, BarChart, CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { MARKET_DATA, MOMENTUM_SERIES, formatMoney } from '../data/growthData';
import { useGrowth } from '../context/GrowthContext';

export function GrowthAnalytics() {
  const { state } = useGrowth();
  const [tab, setTab] = useState<'acquisition' | 'engagement' | 'conversion' | 'responsible'>('acquisition');

  const openVal = state.deals.filter((d) => d.stage !== 'Won' && d.stage !== 'Lost').reduce((s, d) => s + d.value, 0);
  const wonVal = state.deals.filter((d) => d.stage === 'Won').reduce((s, d) => s + d.confirmedRevenue, 0);

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-[26px] font-semibold text-navy">Growth Analytics</h1>
          <p className="mt-1 text-[13.5px] text-muted">Outcome-focused metrics — clearly labeled illustrative demo data.</p>
        </div>
        <div className="flex flex-wrap gap-1.5 border-b border-border pb-1">
          {([
            ['acquisition', 'Acquisition'],
            ['engagement', 'Engagement'],
            ['conversion', 'Conversion'],
            ['responsible', 'Responsible AI'],
          ] as const).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => setTab(id)}
              className={`cursor-pointer border-b-2 px-3 py-1.5 text-[13px] font-medium transition-colors ${
                tab === id ? 'border-cobalt text-navy' : 'border-transparent text-muted hover:text-navy'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </header>

      {tab === 'acquisition' && (
        <div className="grid gap-6 lg:grid-cols-12">
          <div className="rounded-xl border border-border bg-white p-5 lg:col-span-7">
            <h2 className="font-display text-[16px] font-semibold text-navy">Opportunities by market</h2>
            <div className="mt-4 h-[250px]">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={MARKET_DATA}>
                  <CartesianGrid stroke="#E4E8EF" vertical={false} />
                  <XAxis dataKey="code" tick={{ fill: '#68758A', fontSize: 12 }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fill: '#68758A', fontSize: 12 }} axisLine={false} tickLine={false} />
                  <Tooltip contentStyle={{ background: '#10233F', border: 'none', borderRadius: 8, color: '#FCFCFA', fontSize: 12 }} />
                  <Bar dataKey="opps" name="Discovered" fill="#1747B1" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="qualified" name="Qualified" fill="#C8F04A" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
          <div className="rounded-xl border border-border bg-warm p-5 lg:col-span-5">
            <h2 className="font-display text-[16px] font-semibold text-navy">Market comparison</h2>
            <table className="mt-3 w-full text-left text-[12.5px]">
              <thead>
                <tr className="border-b border-border text-muted">
                  <th className="py-2">Country</th>
                  <th className="py-2">Qual. Rate</th>
                  <th className="py-2 text-right">Est. Value</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {MARKET_DATA.map((m) => (
                  <tr key={m.code}>
                    <td className="py-2.5 font-medium text-navy">{m.country}</td>
                    <td className="py-2.5 text-success tabular-nums">{m.rate}</td>
                    <td className="py-2.5 text-right tabular-nums">{formatMoney(m.estValue)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {tab === 'engagement' && (
        <div className="rounded-xl border border-border bg-white p-5">
          <h2 className="font-display text-[16px] font-semibold text-navy">Weekly engagement replies (Demo)</h2>
          <div className="mt-4 h-[260px]">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={MOMENTUM_SERIES}>
                <CartesianGrid stroke="#E4E8EF" vertical={false} />
                <XAxis dataKey="label" tick={{ fill: '#68758A', fontSize: 12 }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fill: '#68758A', fontSize: 12 }} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={{ background: '#10233F', border: 'none', borderRadius: 8, color: '#FCFCFA', fontSize: 12 }} />
                <Line type="monotone" dataKey="engagement" name="Replies" stroke="#16865C" strokeWidth={2.5} dot={{ r: 4 }} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}

      {tab === 'conversion' && (
        <div className="grid gap-4 md:grid-cols-3">
          {[
            ['Estimated Open Pipeline', formatMoney(openVal), 'Unrealized forecast across active stages'],
            ['Confirmed Won Revenue', formatMoney(wonVal), 'Customer-confirmed revenue (kept separate)'],
            ['Scheduled Meetings', String(state.meetings.length), 'Demo calendar meetings tracked'],
          ].map(([l, v, s]) => (
            <div key={l} className="border-t-2 border-navy bg-white p-5">
              <div className="text-[12px] text-muted">{l}</div>
              <div className="mt-2 font-display text-[28px] font-semibold text-navy tabular-nums">{v}</div>
              <div className="mt-1 text-[12px] text-muted">{s}</div>
            </div>
          ))}
        </div>
      )}

      {tab === 'responsible' && (
        <div className="grid gap-4 md:grid-cols-2">
          {[
            ['Human approvals enforced', '100%', 'Zero unapproved messages sent'],
            ['Excluded domains blocked', String(state.excludedDomains.length), 'Prevented from re-entering discovery'],
            ['Suppressed opt-outs', String(state.suppressedEmails.length + state.threads.filter((t) => t.optedOut).length), 'Immediate outreach halt'],
            ['Verified email ratio', `${Math.round((state.opportunities.filter((o) => o.emailStatus === 'Verified').length / Math.max(1, state.opportunities.length)) * 100)}%`, 'Unverified contacts remain gated'],
          ].map(([l, v, s]) => (
            <div key={l} className="rounded-lg border border-border bg-white p-5">
              <div className="text-[12.5px] text-muted">{l}</div>
              <div className="mt-1.5 font-display text-[26px] font-semibold text-success tabular-nums">{v}</div>
              <div className="mt-1 text-[12px] text-muted">{s}</div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
