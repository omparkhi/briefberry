import { useState } from 'react';
import { ArrowRight, OctagonAlert, Pause, Play, RotateCcw } from 'lucide-react';
import { useGrowth } from '../context/GrowthContext';

export function AIAutomation() {
  const {
    state,
    setAutomationMode,
    toggleAutomationPause,
    triggerEmergencyStop,
    resetEmergencyStop,
    setPage,
  } = useGrowth();

  const [selectedId, setSelectedId] = useState(state.workflow[0].id);
  const activeStage = state.workflow.find((w) => w.id === selectedId) || state.workflow[0];

  const badgeClass = (st: string) => {
    if (st === 'Active') return 'bg-success-wash text-success';
    if (st === 'Needs Review') return 'bg-warning-wash text-warning';
    if (st === 'Simulated') return 'bg-cobalt-wash text-cobalt';
    return 'bg-canvas text-muted';
  };

  return (
    <div className="space-y-7">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-[26px] font-semibold text-navy">AI Automation</h1>
          <p className="mt-1 text-[14px] text-muted">
            Connected acquisition workflow with mandatory human review and emergency halt controls.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-md border border-border bg-white p-0.5 text-[12px]">
            <button
              type="button"
              onClick={() => setAutomationMode('manual')}
              className={`cursor-pointer rounded px-2.5 py-1 font-medium ${state.automationMode === 'manual' ? 'bg-navy text-lime' : 'text-muted'}`}
            >
              Manual
            </button>
            <button
              type="button"
              onClick={() => setAutomationMode('assisted')}
              className={`cursor-pointer rounded px-2.5 py-1 font-medium ${state.automationMode === 'assisted' ? 'bg-navy text-lime' : 'text-muted'}`}
            >
              AI Assisted
            </button>
          </div>

          <button
            type="button"
            onClick={toggleAutomationPause}
            disabled={state.emergencyStopped}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-md border border-border bg-white px-3 py-1.5 text-[12.5px] font-medium text-navy hover:border-border-strong disabled:opacity-45"
          >
            {state.automationPaused ? <Play className="h-3.5 w-3.5" /> : <Pause className="h-3.5 w-3.5" />}
            {state.automationPaused ? 'Resume' : 'Pause'}
          </button>

          {state.emergencyStopped ? (
            <button
              type="button"
              onClick={resetEmergencyStop}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-md bg-navy px-3 py-1.5 text-[12.5px] font-medium text-lime"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Clear Stop
            </button>
          ) : (
            <button
              type="button"
              onClick={triggerEmergencyStop}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-md bg-danger px-3 py-1.5 text-[12.5px] font-medium text-white hover:opacity-90"
            >
              <OctagonAlert className="h-3.5 w-3.5" />
              Emergency Stop
            </button>
          )}
        </div>
      </header>

      {state.emergencyStopped && (
        <div role="alert" className="rounded-lg border border-danger/30 bg-danger-wash px-4 py-3 text-[13px] font-medium text-danger">
          Emergency Stop is active — every automation stage is halted until cleared.
        </div>
      )}

      {/* Visual Connected Workflow Pipeline */}
      <section className="overflow-x-auto rounded-xl border border-border bg-white p-6">
        <div className="mb-4 text-[11.5px] font-semibold uppercase tracking-[0.06em] text-muted">
          Workflow stages (click any stage to inspect)
        </div>
        <div className="flex min-w-[820px] items-stretch gap-2">
          {state.workflow.map((stage, idx) => {
            const isSel = stage.id === activeStage.id;
            const labelState = state.emergencyStopped && stage.state !== 'Planned' ? 'Paused' : stage.state;
            return (
              <div key={stage.id} className="flex flex-1 items-center gap-2">
                <button
                  type="button"
                  onClick={() => setSelectedId(stage.id)}
                  className={`flex h-full w-full cursor-pointer flex-col justify-between rounded-lg border p-3.5 text-left transition-all ${
                    isSel ? 'border-cobalt bg-cobalt-wash/60' : 'border-border bg-warm hover:border-border-strong'
                  }`}
                >
                  <div>
                    <div className="font-mono text-[10.5px] text-muted">0{idx + 1}</div>
                    <div className="mt-1 font-display text-[14px] font-semibold text-navy">{stage.name}</div>
                  </div>
                  <div className="mt-3">
                    <span className={`inline-block rounded-full px-2 py-0.5 text-[10.5px] font-semibold ${badgeClass(labelState)}`}>
                      {labelState}
                    </span>
                  </div>
                </button>
                {idx < state.workflow.length - 1 && (
                  <ArrowRight className="h-4 w-4 shrink-0 text-border-strong" />
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* Stage Inspector */}
      <section className="grid gap-6 rounded-xl border border-border bg-warm p-6 md:grid-cols-12">
        <div className="md:col-span-7">
          <div className="text-[11px] font-semibold uppercase tracking-[0.06em] text-muted">Selected stage</div>
          <h2 className="mt-1 font-display text-[21px] font-semibold text-navy">{activeStage.name}</h2>
          <p className="mt-2 text-[14px] leading-relaxed text-navy">{activeStage.detail}</p>
          <p className="mt-2 text-[12.5px] text-muted">Source: {activeStage.source}</p>
          {activeStage.id === 'wf-4' && (
            <button
              type="button"
              onClick={() => setPage('outreach')}
              className="mt-4 cursor-pointer rounded-md bg-navy px-3.5 py-2 text-[12.5px] font-medium text-lime"
            >
              Review pending drafts →
            </button>
          )}
        </div>
        <div className="grid grid-cols-3 gap-4 border-t border-border pt-4 md:col-span-5 md:border-l md:border-t-0 md:pl-6 md:pt-0">
          <div>
            <div className="text-[11px] text-muted">Limit</div>
            <div className="mt-1 font-semibold text-navy">{activeStage.limit}</div>
          </div>
          <div>
            <div className="text-[11px] text-muted">Demo runs</div>
            <div className="mt-1 font-display text-[20px] font-semibold text-navy tabular-nums">{activeStage.runs}</div>
          </div>
          <div>
            <div className="text-[11px] text-muted">Est. cost</div>
            <div className="mt-1 font-display text-[20px] font-semibold text-cobalt tabular-nums">{activeStage.cost}</div>
          </div>
        </div>
      </section>
    </div>
  );
}
