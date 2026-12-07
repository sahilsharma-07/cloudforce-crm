export type NavTab =
  | 'home'
  | 'leads'
  | 'accounts'
  | 'opportunities'
  | 'activities'
  | 'reports';

export const SALES_REPS = [
  'Aarav Mehta',
  'Priya Nair',
  'Rohan Deshmukh',
  'Sneha Iyer',
] as const;

export type SalesRep = (typeof SALES_REPS)[number];

export const INDUSTRIES = [
  'Manufacturing',
  'Retail',
  'Pharma',
  'Utilities',
  'FMCG',
  'Logistics',
] as const;

export type Industry = (typeof INDUSTRIES)[number];

export const LEAD_STATUSES = [
  'New',
  'Contacted',
  'Qualified',
  'Converted',
  'Unqualified',
] as const;

export type LeadStatus = (typeof LEAD_STATUSES)[number];

export const LEAD_PATH_STAGES = [
  'New',
  'Contacted',
  'Qualified',
  'Converted',
] as const;

export const LEAD_SOURCES = [
  'Website',
  'LinkedIn',
  'Partner Referral',
  'Trade Show',
  'Inbound Call',
] as const;

export type LeadSource = (typeof LEAD_SOURCES)[number];

export const OPPORTUNITY_STAGES = [
  'Prospecting',
  'Qualification',
  'Proposal/Quote',
  'Negotiation',
  'Closed Won',
  'Closed Lost',
] as const;

export type OpportunityStage = (typeof OPPORTUNITY_STAGES)[number];

export const STAGE_PROBABILITY: Record<OpportunityStage, number> = {
  Prospecting: 10,
  Qualification: 25,
  'Proposal/Quote': 50,
  Negotiation: 75,
  'Closed Won': 100,
  'Closed Lost': 0,
};

export const ACTIVITY_TYPES = ['Call', 'Meeting', 'Email', 'Follow-up'] as const;
export type ActivityType = (typeof ACTIVITY_TYPES)[number];

export const ACTIVITY_PRIORITIES = ['High', 'Medium', 'Low'] as const;
export type ActivityPriority = (typeof ACTIVITY_PRIORITIES)[number];

export const ACTIVITY_STATUSES = ['Open', 'Completed'] as const;
export type ActivityStatus = (typeof ACTIVITY_STATUSES)[number];

export interface Account {
  id: string;
  name: string;
  industry: Industry;
  city: string;
  annualRevenueLakhs: number;
  owner: SalesRep;
  phone: string;
  website: string;
  employees: number;
  createdAt: string;
}

export interface Contact {
  id: string;
  accountId: string;
  firstName: string;
  lastName: string;
  title: string;
  email: string;
  phone: string;
  department: string;
  createdAt: string;
}

export interface Lead {
  id: string;
  firstName: string;
  lastName: string;
  company: string;
  title: string;
  email: string;
  phone: string;
  industry: Industry;
  city: string;
  status: LeadStatus;
  source: LeadSource;
  owner: SalesRep;
  score: number;
  notes: string;
  convertedAccountId?: string;
  convertedContactId?: string;
  convertedOpportunityId?: string;
  createdAt: string;
}

export interface Opportunity {
  id: string;
  name: string;
  accountId: string;
  stage: OpportunityStage;
  amountLakhs: number;
  probability: number;
  closeDate: string;
  owner: SalesRep;
  leadSource: LeadSource;
  nextStep: string;
  description: string;
  createdAt: string;
}

export interface Activity {
  id: string;
  subject: string;
  type: ActivityType;
  relatedType: 'lead' | 'opportunity';
  relatedId: string;
  owner: SalesRep;
  dueDate: string;
  priority: ActivityPriority;
  status: ActivityStatus;
  notes: string;
  createdAt: string;
}

export interface CrmData {
  accounts: Account[];
  contacts: Contact[];
  leads: Lead[];
  opportunities: Opportunity[];
  activities: Activity[];
}

export interface ToastMessage {
  id: string;
  type: 'success' | 'info' | 'error';
  title: string;
  description?: string;
  actionLabel?: string;
  onAction?: () => void;
}
