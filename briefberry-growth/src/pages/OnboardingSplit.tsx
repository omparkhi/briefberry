import { useState } from 'react';
import { CheckCircle2 } from 'lucide-react';
import { useGrowth } from '../context/GrowthContext';

export function OnboardingSplit() {
  const { state, updateBusinessInfo, setPage } = useGrowth();
  const [form, setForm] = useState(state.businessInfo);
  const [complete, setComplete] = useState(false);

  if (complete) {
    return (
      <div className="mx-auto max-w-lg py-16 text-center">
        <span className="mx-auto inline-flex h-12 w-12 items-center justify-center rounded-full bg-success-wash text-success">
          <CheckCircle2 className="h-6 w-6" />
        </span>
        <h1 className="mt-4 font-display text-[28px] font-semibold text-navy">
          Your growth workspace is ready.
        </h1>
        <p className="mt-2 text-[14px] text-muted">
          Strategy saved for <strong>{form.name}</strong>. Jump into Growth Overview to review your daily briefing.
        </p>
        <button
          type="button"
          onClick={() => setPage('overview')}
          className="mt-6 cursor-pointer rounded-md bg-navy px-5 py-2.5 text-[13.5px] font-medium text-lime"
        >
          Go to Growth Overview →
        </button>
      </div>
    );
  }

  return (
    <div className="grid gap-8 lg:grid-cols-12">
      {/* Left: Guided Configuration Form */}
      <section className="space-y-4 lg:col-span-6">
        <div>
          <h1 className="font-display text-[26px] font-semibold text-navy">Configure your growth strategy</h1>
          <p className="mt-1 text-[13.5px] text-muted">
            As you complete each field, your live strategy preview updates on the right.
          </p>
        </div>

        <div className="space-y-3.5 rounded-xl border border-border bg-white p-6">
          {[
            ['Company name', 'name'],
            ['Website', 'website'],
            ['Primary country', 'country'],
            ['Products & services', 'products'],
            ['Value proposition', 'valueProp'],
          ].map(([label, key]) => (
            <label key={key} className="block text-[12px] font-medium text-muted">
              {label}
              <input
                value={form[key as keyof typeof form]}
                onChange={(e) => setForm({ ...form, [key]: e.target.value })}
                className="mt-1 block w-full rounded-md border border-border bg-warm px-3 py-2 text-[13.5px] text-navy outline-none focus:border-cobalt"
              />
            </label>
          ))}
          <label className="block text-[12px] font-medium text-muted">
            Business description
            <textarea
              rows={3}
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              className="mt-1 block w-full rounded-md border border-border bg-warm px-3 py-2 text-[13.5px] text-navy outline-none focus:border-cobalt"
            />
          </label>
          <label className="block text-[12px] font-medium text-muted">
            Preferred tone
            <select
              value={form.tone}
              onChange={(e) => setForm({ ...form, tone: e.target.value })}
              className="mt-1 block w-full rounded-md border border-border bg-warm px-3 py-2 text-[13.5px] text-navy"
            >
              <option>Consultative</option>
              <option>Direct</option>
              <option>Executive</option>
            </select>
          </label>
          <button
            type="button"
            onClick={() => {
              updateBusinessInfo(form, true);
              setComplete(true);
            }}
            className="w-full cursor-pointer rounded-md bg-navy py-2.5 text-[13.5px] font-medium text-lime hover:bg-navy-soft"
          >
            Complete setup →
          </button>
        </div>
      </section>

      {/* Right: Live Evolving Strategy Preview */}
      <aside className="rounded-xl bg-navy p-7 text-warm lg:col-span-6 lg:sticky lg:top-[84px] lg:self-start">
        <div className="text-[11.5px] font-semibold uppercase tracking-[0.07em] text-lime">
          Live Strategy Preview
        </div>
        <h2 className="mt-2 font-display text-[24px] font-semibold">{form.name || 'Your Company'}</h2>
        <p className="text-[12.5px] text-warm/65">{form.website || 'https://'} · {form.country || 'Global'}</p>

        <div className="mt-6 space-y-5 border-t border-white/12 pt-5 text-[13.5px]">
          <div>
            <div className="text-[11px] uppercase tracking-[0.06em] text-warm/55">Positioning</div>
            <p className="mt-1 leading-relaxed text-warm/90">{form.valueProp || 'Define your core value proposition…'}</p>
          </div>
          <div>
            <div className="text-[11px] uppercase tracking-[0.06em] text-warm/55">Offerings</div>
            <p className="mt-1 text-warm/90">{form.products || 'Add your products or services…'}</p>
          </div>
          <div>
            <div className="text-[11px] uppercase tracking-[0.06em] text-warm/55">AI Voice &amp; Guardrails</div>
            <p className="mt-1 text-lime">{form.tone} tone · Human review mandatory before outreach</p>
          </div>
        </div>
      </aside>
    </div>
  );
}
