import { useState } from 'react';
import { Bookmark, Trash2 } from 'lucide-react';
import { useGrowth } from '../context/GrowthContext';
import { formatMoney } from '../data/growthData';

export function SavedProspects() {
  const { state, setSelectedOppId, toggleSaveOpp, addOppToPipeline } = useGrowth();
  const saved = state.opportunities.filter((o) => o.saved && !o.excluded);
  return (
    <div className="space-y-5">
      <h1 className="font-display text-[26px] font-semibold text-navy">Saved Prospects</h1>
      {saved.length === 0 ? (
        <p className="text-[13.5px] text-muted">No saved prospects yet. Save opportunities from Explorer.</p>
      ) : (
        <div className="divide-y divide-border border-y border-border bg-white">
          {saved.map((o) => (
            <div key={o.id} className="flex flex-wrap items-center justify-between gap-3 px-5 py-4">
              <div>
                <button type="button" onClick={() => setSelectedOppId(o.id)} className="cursor-pointer font-display text-[16px] font-semibold text-navy hover:text-cobalt">
                  {o.company}
                </button>
                <div className="text-[12.5px] text-muted">{o.decisionMaker} · {o.country} · Est. {formatMoney(o.estValue)}</div>
              </div>
              <div className="flex items-center gap-2">
                <button type="button" onClick={() => addOppToPipeline(o.id)} className="cursor-pointer rounded-md bg-navy px-3 py-1.5 text-[12px] font-medium text-lime">+ Pipeline</button>
                <button type="button" onClick={() => toggleSaveOpp(o.id)} className="cursor-pointer rounded border border-border p-1.5 text-cobalt">
                  <Bookmark className="h-3.5 w-3.5 fill-cobalt" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export function IcpsPage() {
  const { state } = useGrowth();
  return (
    <div className="space-y-5">
      <div>
        <h1 className="font-display text-[26px] font-semibold text-navy">Ideal Customer Profiles</h1>
        <p className="text-[13.5px] text-muted">Qualification definitions powering matching and scoring.</p>
      </div>
      <div className="divide-y divide-border border-y border-border bg-white">
        {state.icps.map((icp) => (
          <div key={icp.id} className="grid gap-4 px-5 py-5 md:grid-cols-12">
            <div className="md:col-span-4">
              <div className="font-display text-[16px] font-semibold text-navy">{icp.name}</div>
              <span className={`mt-1 inline-block rounded-full px-2 py-0.5 text-[11px] font-semibold ${icp.status === 'Active' ? 'bg-success-wash text-success' : 'bg-canvas text-muted'}`}>{icp.status}</span>
            </div>
            <div className="space-y-1 text-[13px] text-navy md:col-span-8">
              <div><span className="text-muted">Industries:</span> {icp.industries.join(', ')}</div>
              <div><span className="text-muted">Countries:</span> {icp.countries.join(', ')}</div>
              <div><span className="text-muted">Decision-makers:</span> {icp.roles.join(', ')}</div>
              <div className="text-[12.5px] text-muted">{icp.criteria}</div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export function MeetingsFollowups() {
  const { state } = useGrowth();
  return (
    <div className="space-y-5">
      <h1 className="font-display text-[26px] font-semibold text-navy">Meetings &amp; Follow-ups</h1>
      <div className="divide-y divide-border border-y border-border bg-white">
        {state.meetings.map((m) => (
          <div key={m.id} className="grid gap-2 px-5 py-4 sm:grid-cols-12 sm:items-center">
            <div className="sm:col-span-4">
              <div className="font-medium text-navy">{m.company}</div>
              <div className="text-[12.5px] text-muted">{m.contact}</div>
            </div>
            <div className="text-[13px] text-navy sm:col-span-4">{m.topic}</div>
            <div className="text-[12.5px] text-muted tabular-nums sm:col-span-2">{m.date} · {m.time} {m.tz}</div>
            <div className="sm:col-span-2 sm:text-right">
              <span className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${m.status === 'Completed' ? 'bg-success-wash text-success' : m.status.includes('Confirmed') ? 'bg-cobalt-wash text-cobalt' : 'bg-warning-wash text-warning'}`}>
                {m.status}
              </span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export function BusinessProfilePage() {
  const { state, updateBusinessInfo } = useGrowth();
  const [form, setForm] = useState(state.businessInfo);
  return (
    <div className="max-w-2xl space-y-5">
      <h1 className="font-display text-[26px] font-semibold text-navy">Business Profile</h1>
      <div className="space-y-4 rounded-xl border border-border bg-white p-6">
        {([['Company name', 'name'], ['Website', 'website'], ['Country', 'country'], ['Products', 'products'], ['Value proposition', 'valueProp']] as const).map(([label, key]) => (
          <label key={key} className="block text-[12px] font-medium text-muted">
            {label}
            <input value={form[key]} onChange={(e) => setForm({ ...form, [key]: e.target.value })} className="mt-1 block w-full rounded-md border border-border bg-warm px-3 py-2 text-[13.5px] text-navy" />
          </label>
        ))}
        <button type="button" onClick={() => updateBusinessInfo(form)} className="cursor-pointer rounded-md bg-navy px-4 py-2 text-[13px] font-medium text-lime">
          Save profile
        </button>
      </div>
    </div>
  );
}

export function IntegrationsPage() {
  const { state, toggleIntegration } = useGrowth();
  return (
    <div className="space-y-5">
      <div>
        <h1 className="font-display text-[26px] font-semibold text-navy">Integrations</h1>
        <p className="text-[13.5px] text-muted">Honest connection status — no fake OAuth dialogs or exposed credentials.</p>
      </div>
      <div className="divide-y divide-border border-y border-border bg-white">
        {state.integrations.map((it) => (
          <div key={it.id} className="flex flex-wrap items-center justify-between gap-3 px-5 py-4">
            <div>
              <div className="font-medium text-navy">{it.name} <span className="ml-2 text-[11.5px] text-muted">{it.category}</span></div>
              <div className="text-[12.5px] text-muted">{it.desc}</div>
            </div>
            <div className="flex items-center gap-3">
              <span className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${it.status.includes('Connected') ? 'bg-success-wash text-success' : it.status.includes('Available') ? 'bg-cobalt-wash text-cobalt' : 'bg-canvas text-muted'}`}>
                {it.status}
              </span>
              {it.status !== 'Planned' && (
                <button type="button" onClick={() => toggleIntegration(it.id)} className="cursor-pointer rounded-md border border-border px-2.5 py-1 text-[12px] font-medium hover:border-cobalt">
                  {it.status.includes('Connected') ? 'Disconnect' : 'Enable Demo'}
                </button>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export function TeamPermissionsPage() {
  const { state, inviteMember } = useGrowth();
  const [email, setEmail] = useState('');
  const [role, setRole] = useState<'ADMIN' | 'MANAGER' | 'MEMBER'>('MEMBER');
  return (
    <div className="space-y-5">
      <h1 className="font-display text-[26px] font-semibold text-navy">Team &amp; Permissions</h1>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          inviteMember(email, role);
          setEmail('');
        }}
        className="flex flex-wrap gap-2"
      >
        <input value={email} onChange={(e) => setEmail(e.target.value)} placeholder="teammate@company.com" required className="min-w-[240px] flex-1 rounded-md border border-border bg-white px-3 py-2 text-[13px]" />
        <select value={role} onChange={(e) => setRole(e.target.value as 'ADMIN' | 'MANAGER' | 'MEMBER')} className="rounded-md border border-border bg-white px-3 py-2 text-[13px]">
          <option>MEMBER</option><option>MANAGER</option><option>ADMIN</option>
        </select>
        <button type="submit" className="cursor-pointer rounded-md bg-navy px-4 py-2 text-[13px] font-medium text-lime">Invite (Demo)</button>
      </form>
      <div className="divide-y divide-border border-y border-border bg-white">
        {state.team.map((m) => (
          <div key={m.id} className="flex flex-wrap items-center justify-between gap-2 px-5 py-3.5 text-[13px]">
            <div><strong>{m.name}</strong> <span className="text-muted">· {m.email}</span></div>
            <div className="flex items-center gap-2"><span className="rounded-full bg-cobalt-wash px-2 py-0.5 text-[11px] font-semibold text-cobalt">{m.role}</span><span className="text-[12px] text-muted">{m.status}</span></div>
          </div>
        ))}
      </div>
    </div>
  );
}

export function BillingUsagePage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-[26px] font-semibold text-navy">Billing &amp; Usage</h1>
        <p className="text-[13.5px] text-muted">Illustrative Demo plan &amp; usage meter — no real billing active.</p>
      </div>
      <div className="rounded-xl border border-border bg-white p-6">
        <div className="flex items-center justify-between">
          <div>
            <div className="text-[12px] text-muted">Current plan</div>
            <div className="font-display text-[22px] font-semibold text-navy">Growth (Demo)</div>
          </div>
          <span className="rounded-full bg-lime-wash px-3 py-1 text-[12px] font-semibold text-navy">6,420 / 10,000 credits</span>
        </div>
        <div className="mt-4 h-2 w-full overflow-hidden rounded-full bg-canvas">
          <div className="h-full w-[64%] rounded-full bg-cobalt" />
        </div>
      </div>
    </div>
  );
}

export function SettingsPage() {
  const { state, addExcludedDomain, removeExcludedDomain, resetDemo } = useGrowth();
  const [domain, setDomain] = useState('');
  return (
    <div className="max-w-2xl space-y-6">
      <h1 className="font-display text-[26px] font-semibold text-navy">Settings &amp; Responsible AI</h1>

      <section className="rounded-xl border border-border bg-white p-6 space-y-4">
        <h2 className="font-display text-[17px] font-semibold text-navy">Excluded domains</h2>
        <div className="flex gap-2">
          <input value={domain} onChange={(e) => setDomain(e.target.value)} placeholder="example.com" className="flex-1 rounded-md border border-border bg-warm px-3 py-2 text-[13px]" />
          <button type="button" onClick={() => { addExcludedDomain(domain); setDomain(''); }} className="cursor-pointer rounded-md bg-navy px-4 py-2 text-[12.5px] font-medium text-lime">Exclude</button>
        </div>
        <ul className="divide-y divide-border text-[13px]">
          {state.excludedDomains.map((d) => (
            <li key={d} className="flex items-center justify-between py-2">
              <span className="font-mono text-[12.5px]">{d}</span>
              <button type="button" onClick={() => removeExcludedDomain(d)} className="cursor-pointer text-muted hover:text-danger"><Trash2 className="h-3.5 w-3.5" /></button>
            </li>
          ))}
        </ul>
      </section>

      <section className="rounded-xl border border-danger/30 bg-danger-wash/50 p-6">
        <h2 className="font-display text-[16px] font-semibold text-danger">Reset Demo Data</h2>
        <p className="mt-1 text-[13px] text-navy/80">Clears local browser changes and restores the original illustrative workspace.</p>
        <button
          type="button"
          onClick={() => {
            if (window.confirm('Reset all demo workspace changes?')) resetDemo();
          }}
          className="mt-3 cursor-pointer rounded-md bg-danger px-3.5 py-1.5 text-[12.5px] font-medium text-white"
        >
          Reset Demo Data
        </button>
      </section>
    </div>
  );
}
