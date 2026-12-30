import { useMemo, useState } from 'react';
import { Bookmark, LayoutGrid, List, Search, SlidersHorizontal } from 'lucide-react';
import { useGrowth } from '../context/GrowthContext';
import { formatMoney } from '../data/growthData';

export function OpportunityExplorer() {
  const {
    state,
    countryFilter,
    setCountryFilter,
    setSelectedOppId,
    toggleSaveOpp,
    addOppToPipeline,
  } = useGrowth();

  const [query, setQuery] = useState('');
  const [industry, setIndustry] = useState('All');
  const [emailFilter, setEmailFilter] = useState('All');
  const [showFilters, setShowFilters] = useState(false);
  const [mode, setMode] = useState<'list' | 'gallery'>('list');

  const industries = useMemo(
    () => ['All', ...Array.from(new Set(state.opportunities.map((o) => o.industry)))],
    [state.opportunities]
  );
  const countries = ['All', 'Germany', 'India', 'United Kingdom', 'United Arab Emirates', 'United States'];

  const results = useMemo(() => {
    const low = query.trim().toLowerCase();
    return state.opportunities.filter((o) => {
      if (o.excluded) return false;
      if (countryFilter !== 'All' && o.country !== countryFilter) return false;
      if (industry !== 'All' && o.industry !== industry) return false;
      if (emailFilter !== 'All' && o.emailStatus !== emailFilter) return false;
      if (low && !`${o.company} ${o.industry} ${o.country} ${o.signal} ${o.decisionMaker} ${o.matchReason}`.toLowerCase().includes(low)) {
        return false;
      }
      return true;
    });
  }, [state.opportunities, query, countryFilter, industry, emailFilter]);

  return (
    <div className="space-y-7">
      {/* Search-engine-first header */}
      <section className="max-w-3xl">
        <h1 className="font-display text-[28px] font-semibold tracking-[-0.025em] text-navy">
          Find your next business opportunity.
        </h1>
        <p className="mt-1.5 text-[14px] text-muted">
          Search by industry, region, buying signal, or role — every match explains why it fits your strategy.
        </p>

        <div className="mt-5 flex items-center gap-2 rounded-lg border border-border-strong bg-white px-4 py-2.5 focus-within:border-cobalt focus-within:ring-2 focus-within:ring-cobalt/15">
          <Search className="h-4 w-4 shrink-0 text-cobalt" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Try: manufacturing companies in Germany looking for automation…"
            className="flex-1 bg-transparent text-[14px] text-navy outline-none placeholder:text-muted"
          />
          <button
            type="button"
            onClick={() => setShowFilters((v) => !v)}
            className={`inline-flex cursor-pointer items-center gap-1.5 rounded-md px-2.5 py-1 text-[12px] font-medium ${
              showFilters ? 'bg-navy text-lime' : 'bg-canvas text-navy hover:bg-cobalt-wash'
            }`}
          >
            <SlidersHorizontal className="h-3.5 w-3.5" />
            Filters
          </button>
        </div>

        {showFilters && (
          <div className="mt-3 grid gap-3 rounded-lg border border-border bg-warm p-4 sm:grid-cols-3">
            <label className="text-[12px] font-medium text-muted">
              Country
              <select
                value={countryFilter}
                onChange={(e) => setCountryFilter(e.target.value)}
                className="mt-1 block w-full rounded-md border border-border bg-white px-2.5 py-1.5 text-[13px] text-navy"
              >
                {countries.map((c) => <option key={c}>{c}</option>)}
              </select>
            </label>
            <label className="text-[12px] font-medium text-muted">
              Industry
              <select
                value={industry}
                onChange={(e) => setIndustry(e.target.value)}
                className="mt-1 block w-full rounded-md border border-border bg-white px-2.5 py-1.5 text-[13px] text-navy"
              >
                {industries.map((i) => <option key={i}>{i}</option>)}
              </select>
            </label>
            <label className="text-[12px] font-medium text-muted">
              Email status
              <select
                value={emailFilter}
                onChange={(e) => setEmailFilter(e.target.value)}
                className="mt-1 block w-full rounded-md border border-border bg-white px-2.5 py-1.5 text-[13px] text-navy"
              >
                {['All', 'Verified', 'Unverified', 'Pending'].map((s) => <option key={s}>{s}</option>)}
              </select>
            </label>
          </div>
        )}
      </section>

      {/* Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-3">
        <div className="text-[13px] text-muted">
          Showing <strong className="text-navy tabular-nums">{results.length}</strong> demo opportunities
          {countryFilter !== 'All' && (
            <>
              {' '}in <strong className="text-cobalt">{countryFilter}</strong>{' '}
              <button type="button" onClick={() => setCountryFilter('All')} className="ml-1 cursor-pointer underline">
                Clear
              </button>
            </>
          )}
        </div>
        <div className="inline-flex rounded-md border border-border bg-white p-0.5">
          <button
            type="button"
            onClick={() => setMode('list')}
            className={`inline-flex cursor-pointer items-center gap-1.5 rounded px-2.5 py-1 text-[12px] font-medium ${mode === 'list' ? 'bg-navy text-lime' : 'text-muted'}`}
          >
            <List className="h-3.5 w-3.5" /> Intelligent list
          </button>
          <button
            type="button"
            onClick={() => setMode('gallery')}
            className={`inline-flex cursor-pointer items-center gap-1.5 rounded px-2.5 py-1 text-[12px] font-medium ${mode === 'gallery' ? 'bg-navy text-lime' : 'text-muted'}`}
          >
            <LayoutGrid className="h-3.5 w-3.5" /> Gallery
          </button>
        </div>
      </div>

      {/* Results */}
      {results.length === 0 ? (
        <div className="border border-dashed border-border-strong bg-warm p-10 text-center text-[13.5px] text-muted">
          No opportunities match your filters.
        </div>
      ) : mode === 'list' ? (
        <div className="divide-y divide-border border-y border-border bg-white">
          {results.map((o) => (
            <div key={o.id} className="grid gap-4 px-5 py-4 transition-colors hover:bg-warm lg:grid-cols-12 lg:items-center">
              <div className="lg:col-span-4">
                <button type="button" onClick={() => setSelectedOppId(o.id)} className="cursor-pointer text-left font-display text-[16px] font-semibold text-navy hover:text-cobalt">
                  {o.company}
                </button>
                <div className="mt-0.5 text-[12px] text-muted">{o.industry} · {o.city}, {o.country} · {o.size}</div>
              </div>
              <div className="lg:col-span-5">
                <div className="text-[13px] font-medium text-navy">{o.decisionMaker} <span className="font-normal text-muted">· {o.role}</span></div>
                <p className="mt-0.5 text-[12px] text-muted">{o.matchReason}</p>
              </div>
              <div className="flex flex-wrap items-center gap-2 lg:col-span-3 lg:justify-end">
                <span className="text-[12px] font-semibold text-cobalt tabular-nums">{o.matchScore}%</span>
                <span className={`text-[11.5px] font-medium ${o.emailStatus === 'Verified' ? 'text-success' : 'text-warning'}`}>{o.emailStatus}</span>
                <button type="button" onClick={() => toggleSaveOpp(o.id)} aria-label="Save" className="cursor-pointer rounded border border-border p-1.5 hover:border-cobalt">
                  <Bookmark className={`h-3.5 w-3.5 ${o.saved ? 'fill-cobalt text-cobalt' : 'text-muted'}`} />
                </button>
                <button type="button" onClick={() => addOppToPipeline(o.id)} className="cursor-pointer rounded-md bg-navy px-2.5 py-1.5 text-[11.5px] font-medium text-warm hover:bg-navy-soft">
                  + Pipeline
                </button>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {results.map((o) => (
            <article key={o.id} className="flex flex-col justify-between border border-border bg-white p-5 transition-colors hover:border-cobalt">
              <div>
                <div className="flex items-center justify-between text-[11.5px] text-muted">
                  <span>{o.country}</span>
                  <span className="font-semibold text-cobalt tabular-nums">{o.matchScore}% match</span>
                </div>
                <h3 className="mt-1.5 font-display text-[17px] font-semibold text-navy">{o.company}</h3>
                <p className="text-[12px] text-muted">{o.industry} · {formatMoney(o.estValue)} est.</p>
                <p className="mt-3 text-[12.5px] leading-relaxed text-navy">{o.signal}</p>
              </div>
              <div className="mt-4 flex items-center justify-between border-t border-border pt-3">
                <span className={`text-[11.5px] font-medium ${o.emailStatus === 'Verified' ? 'text-success' : 'text-warning'}`}>{o.emailStatus}</span>
                <button type="button" onClick={() => setSelectedOppId(o.id)} className="cursor-pointer text-[12.5px] font-semibold text-cobalt hover:underline">
                  Inspect →
                </button>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
