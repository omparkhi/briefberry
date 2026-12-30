import { useState } from 'react';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { MARKET_DATA, TENDERS, formatMoney } from '../data/growthData';
import { useGrowth } from '../context/GrowthContext';

export function MarketIntelligence() {
  const { setCountryFilter, setPage } = useGrowth();
  const [selected, setSelected] = useState(MARKET_DATA[0]);

  return (
    <div className="space-y-8">
      <section>
        <h1 className="font-display text-[26px] font-semibold text-navy">Market Intelligence</h1>
        <p className="mt-1 text-[14px] text-muted">
          Compare regional opportunity density, qualification yields, and sample procurement tenders.
        </p>
      </section>

      {/* Original Interactive Regional Grid + Contextual Country Panel */}
      <div className="grid gap-6 lg:grid-cols-12">
        <section className="grid gap-3 sm:grid-cols-2 lg:col-span-7">
          {MARKET_DATA.map((m) => {
            const active = selected.code === m.code;
            return (
              <button
                key={m.code}
                type="button"
                onClick={() => setSelected(m)}
                className={`flex cursor-pointer flex-col justify-between rounded-lg border p-5 text-left transition-all ${
                  active ? 'border-navy bg-navy text-warm' : 'border-border bg-white text-navy hover:border-cobalt'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className={`font-mono text-[12px] font-semibold ${active ? 'text-lime' : 'text-cobalt'}`}>{m.code}</span>
                  <span className={`text-[12px] font-medium ${active ? 'text-lime' : 'text-success'}`}>{m.trend}</span>
                </div>
                <div className="mt-3 font-display text-[19px] font-semibold">{m.country}</div>
                <div className={`mt-1 text-[12.5px] ${active ? 'text-warm/75' : 'text-muted'}`}>
                  {m.opps} opportunities · {m.rate} qualified
                </div>
              </button>
            );
          })}
        </section>

        <aside className="flex flex-col justify-between rounded-lg border border-border bg-warm p-6 lg:col-span-5">
          <div>
            <div className="text-[11.5px] font-semibold uppercase tracking-[0.06em] text-muted">Selected market</div>
            <h2 className="mt-1 font-display text-[24px] font-semibold text-navy">{selected.country}</h2>
            <p className="text-[13px] text-muted">{selected.region} · Leading sector: {selected.topIndustry}</p>
            <div className="mt-5 grid grid-cols-2 gap-4 border-t border-border pt-4">
              <div>
                <div className="text-[11.5px] text-muted">Opportunities</div>
                <div className="mt-0.5 font-display text-[22px] font-semibold text-navy tabular-nums">{selected.opps}</div>
              </div>
              <div>
                <div className="text-[11.5px] text-muted">Est. market value</div>
                <div className="mt-0.5 font-display text-[22px] font-semibold text-cobalt tabular-nums">{formatMoney(selected.estValue)}</div>
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              setCountryFilter(selected.country);
              setPage('explorer');
            }}
            className="mt-6 w-full cursor-pointer rounded-md bg-navy py-2.5 text-[13px] font-medium text-lime hover:bg-navy-soft"
          >
            Explore {selected.country} opportunities →
          </button>
        </aside>
      </div>

      {/* Market Comparison Chart */}
      <section className="rounded-lg border border-border bg-white p-5">
        <h2 className="font-display text-[17px] font-semibold text-navy">Opportunity count by market (Illustrative)</h2>
        <div className="mt-4 h-[230px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={MARKET_DATA} layout="vertical">
              <CartesianGrid stroke="#E4E8EF" horizontal={false} />
              <XAxis type="number" tick={{ fill: '#68758A', fontSize: 12 }} axisLine={false} tickLine={false} />
              <YAxis type="category" dataKey="country" width={140} tick={{ fill: '#10233F', fontSize: 12 }} axisLine={false} tickLine={false} />
              <Tooltip contentStyle={{ background: '#10233F', border: 'none', borderRadius: 8, color: '#FCFCFA', fontSize: 12 }} />
              <Bar dataKey="opps" name="Total" fill="#1747B1" radius={[0, 4, 4, 0]} />
              <Bar dataKey="qualified" name="Qualified" fill="#C8F04A" radius={[0, 4, 4, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </section>

      {/* Procurement Tenders (Sample) */}
      <section>
        <div className="flex items-center justify-between">
          <h2 className="font-display text-[18px] font-semibold text-navy">Supported procurement tenders</h2>
          <span className="text-[11.5px] text-muted">Sample entries — live portal feed not connected</span>
        </div>
        <div className="mt-3 divide-y divide-border border-y border-border bg-white">
          {TENDERS.map((t) => (
            <div key={t.ref} className="grid gap-3 px-5 py-4 sm:grid-cols-12 sm:items-center">
              <div className="sm:col-span-5">
                <div className="font-mono text-[11px] text-cobalt">{t.ref}</div>
                <div className="font-medium text-navy">{t.buyer}</div>
                <div className="text-[12px] text-muted">{t.scope}</div>
              </div>
              <div className="text-[13px] text-muted sm:col-span-3">{t.country}</div>
              <div className="font-semibold text-navy tabular-nums sm:col-span-2">{t.value}</div>
              <div className="text-[12px] text-warning sm:col-span-2 sm:text-right">Due {t.deadline}</div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
