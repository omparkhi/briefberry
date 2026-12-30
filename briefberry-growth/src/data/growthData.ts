export type NavId =
  | 'overview'
  | 'explorer'
  | 'markets'
  | 'saved'
  | 'icps'
  | 'outreach'
  | 'automation'
  | 'conversations'
  | 'pipeline'
  | 'meetings'
  | 'analytics'
  | 'business-profile'
  | 'integrations'
  | 'team'
  | 'billing'
  | 'settings'
  | 'onboarding';

export type OpportunityStage =
  | 'Identified'
  | 'Qualified'
  | 'Engaged'
  | 'Interested'
  | 'Meeting'
  | 'Proposal'
  | 'Won'
  | 'Lost';

export interface Opportunity {
  id: string;
  company: string;
  domain: string;
  industry: string;
  country: string;
  region: 'Europe' | 'Asia-Pacific' | 'Middle East' | 'North America';
  city: string;
  size: string;
  decisionMaker: string;
  role: string;
  emailStatus: 'Verified' | 'Unverified' | 'Pending';
  matchScore: number;
  matchReason: string;
  signal: string;
  signalDate: string;
  signalSource: string;
  nextAction: string;
  estValue: number;
  saved: boolean;
  excluded: boolean;
  researched: boolean;
  description: string;
  requirements: string[];
  stage: OpportunityStage;
}

export interface ActionItem {
  id: string;
  bucket: 'attention' | 'recommended' | 'upcoming';
  title: string;
  context: string;
  targetPage: NavId;
  actionLabel: string;
  done: boolean;
  dismissed: boolean;
  meta: string;
}

export interface OutreachDraft {
  id: string;
  opportunityId: string;
  company: string;
  recipient: string;
  subject: string;
  body: string;
  tone: 'Consultative' | 'Direct' | 'Executive';
  objective: string;
  status: 'Draft' | 'Pending Approval' | 'Approved' | 'Simulated Sent';
  qualityScore: number;
  citations: string[];
}

export interface Thread {
  id: string;
  contact: string;
  role: string;
  company: string;
  category: 'All' | 'Interested' | 'Follow-up' | 'Meetings' | 'Opt-out';
  priority: 'High' | 'Medium' | 'Low';
  unread: boolean;
  optedOut: boolean;
  updated: string;
  summary: string;
  suggestedReply: string;
  messages: { sender: 'prospect' | 'you'; text: string; time: string }[];
}

export interface WorkflowStage {
  id: string;
  name: string;
  state: 'Active' | 'Needs Review' | 'Paused' | 'Simulated' | 'Planned';
  limit: string;
  runs: number;
  cost: string;
  detail: string;
  source: string;
}

export interface IcpProfile {
  id: string;
  name: string;
  status: 'Active' | 'Draft';
  industries: string[];
  countries: string[];
  sizes: string[];
  roles: string[];
  criteria: string;
}

export interface DealRecord {
  id: string;
  opportunityId: string;
  company: string;
  owner: string;
  value: number;
  confirmedRevenue: number;
  stage: OpportunityStage;
  lastActivity: string;
  nextAction: string;
  notes: string[];
  history: string[];
}

export interface MeetingItem {
  id: string;
  company: string;
  contact: string;
  date: string;
  time: string;
  tz: string;
  status: 'Confirmed (Sim)' | 'Pending' | 'Completed';
  topic: string;
}

export interface GrowthState {
  workspace: string;
  workspaces: string[];
  userName: string;
  growthObjective: string;
  businessInfo: {
    name: string;
    website: string;
    country: string;
    description: string;
    products: string;
    valueProp: string;
    tone: string;
  };
  onboardingDone: boolean;
  opportunities: Opportunity[];
  actions: ActionItem[];
  drafts: OutreachDraft[];
  threads: Thread[];
  workflow: WorkflowStage[];
  automationMode: 'manual' | 'assisted';
  automationPaused: boolean;
  emergencyStopped: boolean;
  icps: IcpProfile[];
  deals: DealRecord[];
  meetings: MeetingItem[];
  activity: { id: string; text: string; actor: string; time: string; tag: string }[];
  excludedDomains: string[];
  suppressedEmails: string[];
  team: { id: string; name: string; email: string; role: 'OWNER' | 'ADMIN' | 'MANAGER' | 'MEMBER'; status: string }[];
  integrations: { id: string; name: string; category: string; status: 'Connected (Demo)' | 'Available (Demo)' | 'Planned'; desc: string }[];
}

export const INITIAL_STATE: GrowthState = {
  workspace: 'Helios Automation',
  workspaces: ['Helios Automation', 'Helios DACH Region', 'Helios India Ops'],
  userName: 'Gayatri',
  growthObjective: 'Add 18 qualified mid-market manufacturing & clean-tech opportunities in Q1.',
  businessInfo: {
    name: 'Helios Automation',
    website: 'https://helios-automation.example',
    country: 'India',
    description: 'AI workflow automation and industrial analytics software helping mid-market operations cut manual reporting.',
    products: 'Process Copilot, Plant Telemetry, Automated QA Workflows',
    valueProp: 'Deploy audited operational automation in 6 weeks without replacing legacy ERP systems.',
    tone: 'Consultative',
  },
  onboardingDone: true,
  opportunities: [
    {
      id: 'op-1',
      company: 'Nordkraft Robotics',
      domain: 'nordkraft.de',
      industry: 'Industrial Automation',
      country: 'Germany',
      region: 'Europe',
      city: 'Munich',
      size: '180–260',
      decisionMaker: 'Lukas Brenner',
      role: 'VP Operations',
      emailStatus: 'Verified',
      matchScore: 94,
      matchReason: 'Exact industry fit, mid-market employee range, and active factory modernization initiative in Germany.',
      signal: 'Announced €14M expansion of automated assembly line',
      signalDate: '2d ago',
      signalSource: 'Press Release (Sample)',
      nextAction: 'Review personalized intro draft',
      estValue: 64000,
      saved: true,
      excluded: false,
      researched: true,
      description: 'Precision robotics integrator supplying Tier-2 automotive and packaging plants across Bavaria.',
      requirements: ['ERP-agnostic telemetry layer', 'Automated shift handoff reports'],
      stage: 'Interested',
    },
    {
      id: 'op-2',
      company: 'Veda Grid Systems',
      domain: 'vedagrid.in',
      industry: 'Clean Energy',
      country: 'India',
      region: 'Asia-Pacific',
      city: 'Pune',
      size: '90–150',
      decisionMaker: 'Ananya Kulkarni',
      role: 'Head of Digital Ops',
      emailStatus: 'Verified',
      matchScore: 91,
      matchReason: 'Rapid solar inverter fleet expansion matching automation ICP with strong regional readiness.',
      signal: 'Hiring 3 Data & Automation Engineers in Pune',
      signalDate: '1d ago',
      signalSource: 'Careers Feed (Sample)',
      nextAction: 'Prepare technical briefing note',
      estValue: 48000,
      saved: true,
      excluded: false,
      researched: true,
      description: 'Commercial micro-grid and smart storage operator serving industrial parks across Maharashtra and Gujarat.',
      requirements: ['Predictive outage alerts', 'Investor-ready compliance exports'],
      stage: 'Qualified',
    },
    {
      id: 'op-3',
      company: 'Kestrel Precision Mfg',
      domain: 'kestrelmfg.co.uk',
      industry: 'Manufacturing',
      country: 'United Kingdom',
      region: 'Europe',
      city: 'Birmingham',
      size: '220–400',
      decisionMaker: 'Hannah Reid',
      role: 'Chief Operating Officer',
      emailStatus: 'Unverified',
      matchScore: 86,
      matchReason: 'Strong operational scale and public RFP mentioning automated quality inspection workflows.',
      signal: 'Published RFP for automated QA documentation',
      signalDate: '4d ago',
      signalSource: 'Procurement Portal (Sample)',
      nextAction: 'Verify contact email before outreach',
      estValue: 82000,
      saved: false,
      excluded: false,
      researched: false,
      description: 'Aerospace and defense component supplier operating three ISO-9001 certified facilities in the Midlands.',
      requirements: ['Audit-ready defect traceability', 'Low-disruption deployment'],
      stage: 'Identified',
    },
    {
      id: 'op-4',
      company: 'Al Majd Logistics',
      domain: 'almajdlogistics.ae',
      industry: 'Logistics Tech',
      country: 'United Arab Emirates',
      region: 'Middle East',
      city: 'Dubai',
      size: '140–220',
      decisionMaker: 'Tariq Al-Mansoor',
      role: 'Director of Strategy',
      emailStatus: 'Verified',
      matchScore: 83,
      matchReason: 'Regional port automation mandate aligns with non-intrusive workflow integration.',
      signal: 'Launched cold-chain warehouse hub in Jebel Ali',
      signalDate: '5d ago',
      signalSource: 'Trade News (Sample)',
      nextAction: 'Schedule discovery introduction',
      estValue: 55000,
      saved: true,
      excluded: false,
      researched: true,
      description: 'Cold-chain freight and customs technology provider serving GCC pharmaceutical distributors.',
      requirements: ['Real-time SLA exception tracking'],
      stage: 'Meeting',
    },
    {
      id: 'op-5',
      company: 'Redwood Bioprocess',
      domain: 'redwoodbio.com',
      industry: 'Life Sciences',
      country: 'United States',
      region: 'North America',
      city: 'Boston',
      size: '110–190',
      decisionMaker: 'Claire Dawson',
      role: 'VP Engineering',
      emailStatus: 'Pending',
      matchScore: 79,
      matchReason: 'Growing batch manufacturing team seeking structured QA reporting automation.',
      signal: 'Series B funding announced for facility upgrade',
      signalDate: '6d ago',
      signalSource: 'Funding Feed (Sample)',
      nextAction: 'Run research summary',
      estValue: 74000,
      saved: false,
      excluded: false,
      researched: false,
      description: 'Contract bioprocess equipment maker supporting mid-stage clinical therapy teams.',
      requirements: ['GxP-friendly audit trail'],
      stage: 'Identified',
    },
    {
      id: 'op-6',
      company: 'Bavaria Toolworks',
      domain: 'bavariatools.de',
      industry: 'Manufacturing',
      country: 'Germany',
      region: 'Europe',
      city: 'Stuttgart',
      size: '300–500',
      decisionMaker: 'Martin Weber',
      role: 'Head of Plant IT',
      emailStatus: 'Verified',
      matchScore: 89,
      matchReason: 'Legacy SAP plant environment directly matches Helios 6-week overlay positioning.',
      signal: 'Appointed new Chief Digital Officer',
      signalDate: '3d ago',
      signalSource: 'Leadership Update (Sample)',
      nextAction: 'Move to Engaged after draft review',
      estValue: 96000,
      saved: true,
      excluded: false,
      researched: true,
      description: 'CNC machining and precision tooling supplier with four facilities across Germany and Czechia.',
      requirements: ['SAP connector without core schema edits'],
      stage: 'Proposal',
    },
  ],
  actions: [
    {
      id: 'ac-1',
      bucket: 'attention',
      title: 'Approve outreach draft for Nordkraft Robotics',
      context: 'Personalized note references their €14M automated line expansion.',
      targetPage: 'outreach',
      actionLabel: 'Review draft',
      done: false,
      dismissed: false,
      meta: 'Draft ready',
    },
    {
      id: 'ac-2',
      bucket: 'attention',
      title: 'Reply to Lukas Brenner (Interested)',
      context: 'Asked for ERP integration architecture overview before Thursday call.',
      targetPage: 'conversations',
      actionLabel: 'Open thread',
      done: false,
      dismissed: false,
      meta: '18m ago',
    },
    {
      id: 'ac-3',
      bucket: 'recommended',
      title: 'Verify contact email for Kestrel Precision Mfg',
      context: 'Outreach stays paused until verification passes.',
      targetPage: 'explorer',
      actionLabel: 'Inspect company',
      done: false,
      dismissed: false,
      meta: 'Match 86',
    },
    {
      id: 'ac-4',
      bucket: 'recommended',
      title: 'Run research summary on Redwood Bioprocess',
      context: 'Series B upgrade signal detected 6 days ago.',
      targetPage: 'explorer',
      actionLabel: 'Open Explorer',
      done: false,
      dismissed: false,
      meta: 'Signal fresh',
    },
    {
      id: 'ac-5',
      bucket: 'upcoming',
      title: 'Discovery call — Al Majd Logistics',
      context: 'Thu, Jan 2 · 15:30 IST with Tariq Al-Mansoor.',
      targetPage: 'meetings',
      actionLabel: 'View agenda',
      done: false,
      dismissed: false,
      meta: 'Confirmed (Sim)',
    },
  ],
  drafts: [
    {
      id: 'dr-1',
      opportunityId: 'op-1',
      company: 'Nordkraft Robotics',
      recipient: 'Lukas Brenner · VP Operations',
      subject: 'Automating shift reporting during Munich line expansion',
      body: 'Hi Lukas,\n\nSaw Nordkraft’s announcement expanding your automated assembly line in Munich. When teams add new cells without replacing legacy ERP systems, manual shift reporting usually becomes the hidden bottleneck.\n\nWe help industrial ops teams deploy audited workflow automation in six weeks. Open to a brief 15-minute walkthrough next week?\n\nBest,\nGayatri',
      tone: 'Consultative',
      objective: 'Book discovery call',
      status: 'Pending Approval',
      qualityScore: 91,
      citations: ['Press release: €14M expansion (2d ago)', 'ICP fit: Industrial Automation, Germany'],
    },
    {
      id: 'dr-2',
      opportunityId: 'op-2',
      company: 'Veda Grid Systems',
      recipient: 'Ananya Kulkarni · Head of Digital Ops',
      subject: 'Quick note on Veda Grid’s automation hiring in Pune',
      body: 'Hi Ananya,\n\nNoticed Veda Grid is adding three data and automation engineers in Pune. Many energy operators find they can offload compliance exports and outage triage before new hires finish onboarding.\n\nHappy to share a 2-page technical overview if useful.\n\nWarm regards,\nGayatri',
      tone: 'Direct',
      objective: 'Share technical overview',
      status: 'Draft',
      qualityScore: 84,
      citations: ['Careers feed: 3 engineering roles (1d ago)', 'Verified contact email'],
    },
  ],
  threads: [
    {
      id: 'th-1',
      contact: 'Lukas Brenner',
      role: 'VP Operations',
      company: 'Nordkraft Robotics',
      category: 'Interested',
      priority: 'High',
      unread: true,
      optedOut: false,
      updated: '18m ago',
      summary: 'Positive interest in ERP-agnostic telemetry. Wants a brief architecture diagram before committing to a pilot review.',
      suggestedReply: 'Thanks Lukas — attaching our 1-page ERP overlay summary now. Would Thursday at 14:00 CET work to walk through your Munich line requirements?',
      messages: [
        { sender: 'you', text: 'Congratulations on the €14M line expansion in Munich. Would love to share how similar plants automate shift handoffs without touching SAP.', time: 'Yesterday, 10:15' },
        { sender: 'prospect', text: 'Thanks Gayatri, relevant timing. Could you send over a quick note on how you integrate without disrupting legacy ERP schemas?', time: '18m ago' },
      ],
    },
    {
      id: 'th-2',
      contact: 'Tariq Al-Mansoor',
      role: 'Director of Strategy',
      company: 'Al Majd Logistics',
      category: 'Meetings',
      priority: 'High',
      unread: false,
      optedOut: false,
      updated: '2h ago',
      summary: 'Discovery call scheduled to review SLA exception tracking for the new Jebel Ali cold-chain hub.',
      suggestedReply: 'Looking forward to speaking Thursday at 15:30 IST. I’ve included two cold-chain tracking benchmarks we can review together.',
      messages: [
        { sender: 'prospect', text: 'Thursday at 15:30 IST works for my team. Please include our operations lead on the agenda.', time: '2h ago' },
      ],
    },
    {
      id: 'th-3',
      contact: 'Ananya Kulkarni',
      role: 'Head of Digital Ops',
      company: 'Veda Grid Systems',
      category: 'Follow-up',
      priority: 'Medium',
      unread: false,
      optedOut: false,
      updated: '1d ago',
      summary: 'Initial introduction sent; waiting 3 business days before gentle follow-up.',
      suggestedReply: 'Hi Ananya — floating this up in case automated compliance exports are on your Q1 roadmap.',
      messages: [
        { sender: 'you', text: 'Shared a quick note regarding your Pune automation expansion and solar fleet reporting.', time: '1d ago' },
      ],
    },
  ],
  workflow: [
    { id: 'wf-1', name: 'Research', state: 'Active', limit: '40 / day', runs: 142, cost: '$1.80', detail: 'Gathers public company context, hiring updates, and press signals.', source: 'Public web & feeds (Demo)' },
    { id: 'wf-2', name: 'Qualify', state: 'Active', limit: 'Rule-based', runs: 138, cost: '$0.40', detail: 'Scores accounts transparently against active ICP criteria.', source: 'Deterministic scoring engine' },
    { id: 'wf-3', name: 'Prepare Message', state: 'Simulated', limit: '25 / day', runs: 34, cost: '$0.95', detail: 'Drafts personalized outreach citing verified signals only.', source: 'Drafting model (Simulated)' },
    { id: 'wf-4', name: 'Human Review', state: 'Needs Review', limit: 'Mandatory', runs: 2, cost: '$0.00', detail: 'All outreach stops here until an authorized reviewer approves.', source: 'Workspace approval policy' },
    { id: 'wf-5', name: 'Authorized Outreach', state: 'Planned', limit: 'Mailbox OAuth req.', runs: 0, cost: '$0.00', detail: 'Sends only after OAuth connection, suppression check, and approval.', source: 'Requires Phase B mailbox' },
    { id: 'wf-6', name: 'Follow-up', state: 'Planned', limit: 'Auto-stop enabled', runs: 0, cost: '$0.00', detail: 'Halts immediately on reply, bounce, unsubscribe, or manual stop.', source: 'Requires Phase B sequences' },
  ],
  automationMode: 'assisted',
  automationPaused: false,
  emergencyStopped: false,
  icps: [
    { id: 'icp-1', name: 'DACH & UK Industrial Automation', status: 'Active', industries: ['Manufacturing', 'Industrial Automation'], countries: ['Germany', 'United Kingdom'], sizes: ['100–500'], roles: ['VP Operations', 'COO', 'Head of Plant IT'], criteria: 'Active ERP footprint or plant expansion signal within 90 days.' },
    { id: 'icp-2', name: 'India & GCC Energy Ops', status: 'Active', industries: ['Clean Energy', 'Logistics Tech'], countries: ['India', 'United Arab Emirates'], sizes: ['50–300'], roles: ['Head of Digital Ops', 'Director of Strategy'], criteria: 'Commercial fleet or multi-site operations needing audit exports.' },
    { id: 'icp-3', name: 'North America Life Sciences QA', status: 'Draft', industries: ['Life Sciences'], countries: ['United States'], sizes: ['100–250'], roles: ['VP Engineering'], criteria: 'Series A/B facility build-out with GxP documentation needs.' },
  ],
  deals: [
    { id: 'dl-1', opportunityId: 'op-1', company: 'Nordkraft Robotics', owner: 'Gayatri', value: 64000, confirmedRevenue: 0, stage: 'Interested', lastActivity: '18m ago', nextAction: 'Send ERP overlay diagram', notes: ['Strong executive sponsor in Munich.'], history: ['Identified → Qualified', 'Qualified → Engaged', 'Engaged → Interested'] },
    { id: 'dl-2', opportunityId: 'op-4', company: 'Al Majd Logistics', owner: 'Om', value: 55000, confirmedRevenue: 0, stage: 'Meeting', lastActivity: '2h ago', nextAction: 'Run Thu discovery call', notes: ['Ops lead joining call.'], history: ['Identified → Qualified', 'Qualified → Meeting'] },
    { id: 'dl-3', opportunityId: 'op-6', company: 'Bavaria Toolworks', owner: 'Gayatri', value: 96000, confirmedRevenue: 0, stage: 'Proposal', lastActivity: '1d ago', nextAction: 'Finalize 6-week pilot scope', notes: ['IT approved read-only SAP test.'], history: ['Qualified → Proposal'] },
    { id: 'dl-4', opportunityId: 'op-2', company: 'Veda Grid Systems', owner: 'Riya', value: 48000, confirmedRevenue: 0, stage: 'Qualified', lastActivity: '1d ago', nextAction: 'Share technical overview', notes: [], history: ['Identified → Qualified'] },
    { id: 'dl-5', opportunityId: 'won-demo', company: 'Solace Solar Pvt', owner: 'Om', value: 42000, confirmedRevenue: 42000, stage: 'Won', lastActivity: '5d ago', nextAction: 'Kickoff onboarding', notes: ['Signed annual pilot (Demo).'], history: ['Proposal → Won'] },
  ],
  meetings: [
    { id: 'mt-1', company: 'Al Majd Logistics', contact: 'Tariq Al-Mansoor', date: 'Thu, Jan 2', time: '15:30', tz: 'IST', status: 'Confirmed (Sim)', topic: 'Cold-chain SLA exception tracking' },
    { id: 'mt-2', company: 'Nordkraft Robotics', contact: 'Lukas Brenner', date: 'Fri, Jan 3', time: '14:00', tz: 'CET', status: 'Pending', topic: 'ERP-agnostic shift reporting review' },
    { id: 'mt-3', company: 'Solace Solar Pvt', contact: 'Meera Iyer', date: 'Dec 26', time: '11:00', tz: 'IST', status: 'Completed', topic: 'Contract sign-off & rollout' },
  ],
  activity: [
    { id: 'act-1', text: 'Lukas Brenner replied requesting ERP integration architecture', actor: 'Nordkraft Robotics', time: '18m ago', tag: 'Reply' },
    { id: 'act-2', text: 'Draft moved to Human Review queue (quality score 91)', actor: 'Outreach Studio', time: '1h ago', tag: 'Approval' },
    { id: 'act-3', text: 'Discovery call confirmed for Thu, Jan 2 at 15:30 IST', actor: 'Al Majd Logistics', time: '2h ago', tag: 'Meeting' },
    { id: 'act-4', text: 'Hiring signal detected: 3 automation roles in Pune', actor: 'Veda Grid Systems', time: '1d ago', tag: 'Signal' },
    { id: 'act-5', text: 'Proposal sent for 6-week SAP overlay pilot ($96k est.)', actor: 'Bavaria Toolworks', time: '1d ago', tag: 'Pipeline' },
  ],
  excludedDomains: ['competitor-example.com'],
  suppressedEmails: ['optout@oldprospect.example'],
  team: [
    { id: 'tm-1', name: 'Gayatri Vidhate', email: 'gayatri@helios.example', role: 'OWNER', status: 'Active' },
    { id: 'tm-2', name: 'Om Parkhi', email: 'om@helios.example', role: 'ADMIN', status: 'Active' },
    { id: 'tm-3', name: 'Riya Shah', email: 'riya@helios.example', role: 'MANAGER', status: 'Active' },
    { id: 'tm-4', name: 'Dev Kulkarni', email: 'dev@helios.example', role: 'MEMBER', status: 'Invited' },
  ],
  integrations: [
    { id: 'in-1', name: 'Sarvam AI (Production Repo)', category: 'Intelligence', status: 'Connected (Demo)', desc: 'Configured server-side in briefberry-main for profile & ICP extraction.' },
    { id: 'in-2', name: 'Apollo', category: 'Discovery', status: 'Available (Demo)', desc: 'Company & decision-maker search adapter candidate (M04).' },
    { id: 'in-3', name: 'People Data Labs', category: 'Enrichment', status: 'Available (Demo)', desc: 'Secondary firmographic & contact enrichment waterfall.' },
    { id: 'in-4', name: 'ZeroBounce', category: 'Verification', status: 'Available (Demo)', desc: 'SMTP email verification prior to outreach eligibility.' },
    { id: 'in-5', name: 'Google Workspace / Gmail', category: 'Email & Calendar', status: 'Planned', desc: 'Authorized OAuth mailbox sync & meeting scheduling.' },
    { id: 'in-6', name: 'Microsoft 365 / Outlook', category: 'Email & Calendar', status: 'Planned', desc: 'Enterprise OAuth email & calendar integration.' },
    { id: 'in-7', name: 'HubSpot / Salesforce', category: 'CRM', status: 'Planned', desc: 'Bi-directional deal & activity synchronization.' },
    { id: 'in-8', name: 'Razorpay / Stripe', category: 'Billing', status: 'Planned', desc: 'Subscription plans & idempotent credit ledger webhooks.' },
  ],
};

export const MOMENTUM_SERIES = [
  { label: 'W1', discovery: 18, engagement: 9, meetings: 1, pipeline: 64 },
  { label: 'W2', discovery: 24, engagement: 14, meetings: 2, pipeline: 112 },
  { label: 'W3', discovery: 21, engagement: 16, meetings: 2, pipeline: 148 },
  { label: 'W4', discovery: 31, engagement: 22, meetings: 3, pipeline: 196 },
  { label: 'W5', discovery: 37, engagement: 26, meetings: 4, pipeline: 221 },
  { label: 'W6', discovery: 42, engagement: 31, meetings: 5, pipeline: 263 },
];

export const MARKET_DATA = [
  { country: 'Germany', code: 'DE', region: 'Europe', opps: 14, qualified: 9, rate: '64%', estValue: 160000, trend: '+22%', topIndustry: 'Industrial Automation' },
  { country: 'India', code: 'IN', region: 'Asia-Pacific', opps: 18, qualified: 11, rate: '61%', estValue: 90000, trend: '+31%', topIndustry: 'Clean Energy' },
  { country: 'United Kingdom', code: 'GB', region: 'Europe', opps: 9, qualified: 5, rate: '56%', estValue: 82000, trend: '+12%', topIndustry: 'Manufacturing' },
  { country: 'United States', code: 'US', region: 'North America', opps: 11, qualified: 6, rate: '55%', estValue: 74000, trend: '+18%', topIndustry: 'Life Sciences' },
  { country: 'United Arab Emirates', code: 'AE', region: 'Middle East', opps: 7, qualified: 4, rate: '57%', estValue: 55000, trend: '+15%', topIndustry: 'Logistics Tech' },
];

export const TENDERS = [
  { ref: 'UK-MFG-2026-884', buyer: 'Midlands Aerospace Consortium', country: 'United Kingdom', value: '£120,000', deadline: 'Jan 24, 2027', scope: 'Automated QA inspection documentation & ERP audit bridge.' },
  { ref: 'DE-IND-2026-412', buyer: 'Baden CleanTech Cluster', country: 'Germany', value: '€95,000', deadline: 'Feb 08, 2027', scope: 'Energy telemetry aggregation across 6 mid-size plants.' },
];

export function formatMoney(n: number): string {
  if (n >= 1000) return `$${(n / 1000).toFixed(n % 1000 === 0 ? 0 : 1)}k`;
  return `$${n}`;
}
