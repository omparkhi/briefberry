import { lazy, Suspense } from 'react';
import { GrowthProvider, useGrowth } from './context/GrowthContext';
import { AppShell } from './components/shell/AppShell';
import { BarryDrawer } from './components/shell/BarryDrawer';
import { CommandSearch } from './components/shell/CommandSearch';
import { OpportunityDrawer } from './components/shell/OpportunityDrawer';
import { GrowthOverview } from './pages/GrowthOverview';

const OpportunityExplorer = lazy(() => import('./pages/OpportunityExplorer').then((m) => ({ default: m.OpportunityExplorer })));
const MarketIntelligence = lazy(() => import('./pages/MarketIntelligence').then((m) => ({ default: m.MarketIntelligence })));
const OutreachStudio = lazy(() => import('./pages/OutreachStudio').then((m) => ({ default: m.OutreachStudio })));
const AIAutomation = lazy(() => import('./pages/AIAutomation').then((m) => ({ default: m.AIAutomation })));
const Conversations = lazy(() => import('./pages/Conversations').then((m) => ({ default: m.Conversations })));
const OpportunityPipeline = lazy(() => import('./pages/OpportunityPipeline').then((m) => ({ default: m.OpportunityPipeline })));
const GrowthAnalytics = lazy(() => import('./pages/GrowthAnalytics').then((m) => ({ default: m.GrowthAnalytics })));
const OnboardingSplit = lazy(() => import('./pages/OnboardingSplit').then((m) => ({ default: m.OnboardingSplit })));
const SavedProspects = lazy(() => import('./pages/WorkspacePages').then((m) => ({ default: m.SavedProspects })));
const IcpsPage = lazy(() => import('./pages/WorkspacePages').then((m) => ({ default: m.IcpsPage })));
const MeetingsFollowups = lazy(() => import('./pages/WorkspacePages').then((m) => ({ default: m.MeetingsFollowups })));
const BusinessProfilePage = lazy(() => import('./pages/WorkspacePages').then((m) => ({ default: m.BusinessProfilePage })));
const IntegrationsPage = lazy(() => import('./pages/WorkspacePages').then((m) => ({ default: m.IntegrationsPage })));
const TeamPermissionsPage = lazy(() => import('./pages/WorkspacePages').then((m) => ({ default: m.TeamPermissionsPage })));
const BillingUsagePage = lazy(() => import('./pages/WorkspacePages').then((m) => ({ default: m.BillingUsagePage })));
const SettingsPage = lazy(() => import('./pages/WorkspacePages').then((m) => ({ default: m.SettingsPage })));

function LoadingBar() {
  return <div className="py-12 text-center text-[13px] text-muted">Loading workspace view…</div>;
}

function RouterView() {
  const { page, toast } = useGrowth();

  const renderPage = () => {
    switch (page) {
      case 'overview': return <GrowthOverview />;
      case 'explorer': return <OpportunityExplorer />;
      case 'markets': return <MarketIntelligence />;
      case 'saved': return <SavedProspects />;
      case 'icps': return <IcpsPage />;
      case 'outreach': return <OutreachStudio />;
      case 'automation': return <AIAutomation />;
      case 'conversations': return <Conversations />;
      case 'pipeline': return <OpportunityPipeline />;
      case 'meetings': return <MeetingsFollowups />;
      case 'analytics': return <GrowthAnalytics />;
      case 'business-profile': return <BusinessProfilePage />;
      case 'integrations': return <IntegrationsPage />;
      case 'team': return <TeamPermissionsPage />;
      case 'billing': return <BillingUsagePage />;
      case 'settings': return <SettingsPage />;
      case 'onboarding': return <OnboardingSplit />;
      default: return <GrowthOverview />;
    }
  };

  return (
    <>
      <AppShell>
        <Suspense fallback={<LoadingBar />}>{renderPage()}</Suspense>
      </AppShell>
      <OpportunityDrawer />
      <BarryDrawer />
      <CommandSearch />
      {toast && (
        <div
          role="status"
          className="fixed bottom-5 right-5 z-50 rounded-md bg-navy px-4 py-2.5 text-[13px] font-medium text-lime shadow-xl"
        >
          {toast}
        </div>
      )}
    </>
  );
}

export default function App() {
  return (
    <GrowthProvider>
      <RouterView />
    </GrowthProvider>
  );
}
