import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import {
  Account,
  Activity,
  Contact,
  CrmData,
  Lead,
  NavTab,
  Opportunity,
  OpportunityStage,
  STAGE_PROBABILITY,
  ToastMessage,
} from '../types/crm';
import { createSeedData } from '../data/seedData';
import { generateId, getTodayIso } from '../utils/formatters';

const STORAGE_KEY = 'cloudforce_crm_state_v1';

interface ConvertLeadPayload {
  leadId: string;
  accountName: string;
  contactFirstName: string;
  contactLastName: string;
  opportunityName: string;
  amountLakhs: number;
  closeDate: string;
}

interface CrmContextValue {
  data: CrmData;
  activeTab: NavTab;
  setActiveTab: (tab: NavTab) => void;
  selectedRecord: { type: NavTab; id: string } | null;
  clearSelectedRecord: () => void;
  navigateToRecord: (tab: NavTab, id?: string) => void;
  toasts: ToastMessage[];
  addToast: (toast: Omit<ToastMessage, 'id'>) => void;
  dismissToast: (id: string) => void;

  // CRUD - Leads
  createLead: (lead: Omit<Lead, 'id' | 'createdAt'>) => Lead;
  updateLead: (id: string, updates: Partial<Lead>) => void;
  deleteLead: (id: string) => void;
  convertLead: (payload: ConvertLeadPayload) => { account: Account; contact: Contact; opportunity: Opportunity } | null;

  // CRUD - Accounts
  createAccount: (account: Omit<Account, 'id' | 'createdAt'>) => Account;
  updateAccount: (id: string, updates: Partial<Account>) => void;
  deleteAccount: (id: string) => void;

  // CRUD - Contacts
  createContact: (contact: Omit<Contact, 'id' | 'createdAt'>) => Contact;
  updateContact: (id: string, updates: Partial<Contact>) => void;
  deleteContact: (id: string) => void;

  // CRUD - Opportunities
  createOpportunity: (opp: Omit<Opportunity, 'id' | 'createdAt' | 'probability'>) => Opportunity;
  updateOpportunity: (id: string, updates: Partial<Opportunity>) => void;
  updateOpportunityStage: (id: string, stage: OpportunityStage) => void;
  deleteOpportunity: (id: string) => void;

  // CRUD - Activities
  createActivity: (activity: Omit<Activity, 'id' | 'createdAt'>) => Activity;
  updateActivity: (id: string, updates: Partial<Activity>) => void;
  toggleActivityStatus: (id: string) => void;
  deleteActivity: (id: string) => void;

  // Demo Reset
  resetDemoData: () => void;
}

const CrmContext = createContext<CrmContextValue | null>(null);

function loadInitialData(): CrmData {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as CrmData;
      if (
        parsed &&
        Array.isArray(parsed.accounts) &&
        Array.isArray(parsed.contacts) &&
        Array.isArray(parsed.leads) &&
        Array.isArray(parsed.opportunities) &&
        Array.isArray(parsed.activities)
      ) {
        return parsed;
      }
    }
  } catch {
    // Fallback to seed data if storage is unavailable or corrupted
  }
  return createSeedData();
}

export const CrmProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [data, setData] = useState<CrmData>(loadInitialData);
  const [activeTab, setActiveTab] = useState<NavTab>('home');
  const [selectedRecord, setSelectedRecord] = useState<{ type: NavTab; id: string } | null>(null);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    } catch {
      // Ignore quota errors in constrained sandboxes
    }
  }, [data]);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const addToast = useCallback(
    (toast: Omit<ToastMessage, 'id'>) => {
      const id = generateId('toast');
      setToasts((prev) => [...prev, { ...toast, id }]);
      window.setTimeout(() => {
        dismissToast(id);
      }, 6500);
    },
    [dismissToast]
  );

  const navigateToRecord = useCallback((tab: NavTab, id?: string) => {
    setActiveTab(tab);
    if (id) {
      setSelectedRecord({ type: tab, id });
    } else {
      setSelectedRecord(null);
    }
  }, []);

  const clearSelectedRecord = useCallback(() => {
    setSelectedRecord(null);
  }, []);

  // --- LEADS ---
  const createLead = useCallback(
    (leadInput: Omit<Lead, 'id' | 'createdAt'>): Lead => {
      const newLead: Lead = {
        ...leadInput,
        id: generateId('lead'),
        createdAt: getTodayIso(),
      };
      setData((prev) => ({ ...prev, leads: [newLead, ...prev.leads] }));
      addToast({
        type: 'success',
        title: 'Lead created',
        description: `${newLead.firstName} ${newLead.lastName} (${newLead.company}) added.`,
      });
      return newLead;
    },
    [addToast]
  );

  const updateLead = useCallback(
    (id: string, updates: Partial<Lead>) => {
      setData((prev) => ({
        ...prev,
        leads: prev.leads.map((l) => (l.id === id ? { ...l, ...updates } : l)),
      }));
      addToast({
        type: 'success',
        title: 'Lead updated',
      });
    },
    [addToast]
  );

  const deleteLead = useCallback(
    (id: string) => {
      setData((prev) => ({
        ...prev,
        leads: prev.leads.filter((l) => l.id !== id),
        activities: prev.activities.filter((a) => !(a.relatedType === 'lead' && a.relatedId === id)),
      }));
      addToast({
        type: 'info',
        title: 'Lead deleted',
      });
    },
    [addToast]
  );

  const convertLead = useCallback(
    (payload: ConvertLeadPayload) => {
      const targetLead = data.leads.find((l) => l.id === payload.leadId);
      if (!targetLead || targetLead.status === 'Converted') {
        return null;
      }

      const today = getTodayIso();
      const newAccount: Account = {
        id: generateId('acc'),
        name: payload.accountName.trim(),
        industry: targetLead.industry,
        city: targetLead.city || 'Mumbai',
        annualRevenueLakhs: Math.max(250, Math.round(payload.amountLakhs * 14)),
        owner: targetLead.owner,
        phone: targetLead.phone || '+91 22 4000 1000',
        website: `www.${payload.accountName.toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 18) || 'enterprise'}.example`,
        employees: 320,
        createdAt: today,
      };

      const newContact: Contact = {
        id: generateId('con'),
        accountId: newAccount.id,
        firstName: payload.contactFirstName.trim(),
        lastName: payload.contactLastName.trim(),
        title: targetLead.title || 'Decision Maker',
        email: targetLead.email,
        phone: targetLead.phone || '+91 98200 00000',
        department: 'Commercial',
        createdAt: today,
      };

      const newOpportunity: Opportunity = {
        id: generateId('opp'),
        name: payload.opportunityName.trim(),
        accountId: newAccount.id,
        stage: 'Qualification',
        amountLakhs: payload.amountLakhs,
        probability: STAGE_PROBABILITY['Qualification'],
        closeDate: payload.closeDate,
        owner: targetLead.owner,
        leadSource: targetLead.source,
        nextStep: 'Schedule qualification & stakeholder alignment call',
        description: `Converted from Lead ${targetLead.firstName} ${targetLead.lastName} (${targetLead.company}). ${targetLead.notes || ''}`.trim(),
        createdAt: today,
      };

      setData((prev) => ({
        ...prev,
        accounts: [newAccount, ...prev.accounts],
        contacts: [newContact, ...prev.contacts],
        opportunities: [newOpportunity, ...prev.opportunities],
        leads: prev.leads.map((l) =>
          l.id === targetLead.id
            ? {
                ...l,
                status: 'Converted',
                convertedAccountId: newAccount.id,
                convertedContactId: newContact.id,
                convertedOpportunityId: newOpportunity.id,
              }
            : l
        ),
      }));

      addToast({
        type: 'success',
        title: 'Lead converted successfully',
        description: `Created Account "${newAccount.name}", Contact, and Opportunity "${newOpportunity.name}" (Qualification, 25%).`,
        actionLabel: 'View Opportunity',
        onAction: () => navigateToRecord('opportunities', newOpportunity.id),
      });

      return { account: newAccount, contact: newContact, opportunity: newOpportunity };
    },
    [data.leads, addToast, navigateToRecord]
  );

  // --- ACCOUNTS ---
  const createAccount = useCallback(
    (accountInput: Omit<Account, 'id' | 'createdAt'>): Account => {
      const newAccount: Account = {
        ...accountInput,
        id: generateId('acc'),
        createdAt: getTodayIso(),
      };
      setData((prev) => ({ ...prev, accounts: [newAccount, ...prev.accounts] }));
      addToast({
        type: 'success',
        title: 'Account created',
        description: `${newAccount.name} added to directory.`,
      });
      return newAccount;
    },
    [addToast]
  );

  const updateAccount = useCallback(
    (id: string, updates: Partial<Account>) => {
      setData((prev) => ({
        ...prev,
        accounts: prev.accounts.map((a) => (a.id === id ? { ...a, ...updates } : a)),
      }));
      addToast({ type: 'success', title: 'Account updated' });
    },
    [addToast]
  );

  const deleteAccount = useCallback(
    (id: string) => {
      setData((prev) => {
        const oppIds = new Set(prev.opportunities.filter((o) => o.accountId === id).map((o) => o.id));
        return {
          ...prev,
          accounts: prev.accounts.filter((a) => a.id !== id),
          contacts: prev.contacts.filter((c) => c.accountId !== id),
          opportunities: prev.opportunities.filter((o) => o.accountId !== id),
          activities: prev.activities.filter((a) => !(a.relatedType === 'opportunity' && oppIds.has(a.relatedId))),
        };
      });
      addToast({ type: 'info', title: 'Account and linked records deleted' });
    },
    [addToast]
  );

  // --- CONTACTS ---
  const createContact = useCallback(
    (contactInput: Omit<Contact, 'id' | 'createdAt'>): Contact => {
      const newContact: Contact = {
        ...contactInput,
        id: generateId('con'),
        createdAt: getTodayIso(),
      };
      setData((prev) => ({ ...prev, contacts: [newContact, ...prev.contacts] }));
      addToast({
        type: 'success',
        title: 'Contact created',
        description: `${newContact.firstName} ${newContact.lastName} linked to account.`,
      });
      return newContact;
    },
    [addToast]
  );

  const updateContact = useCallback(
    (id: string, updates: Partial<Contact>) => {
      setData((prev) => ({
        ...prev,
        contacts: prev.contacts.map((c) => (c.id === id ? { ...c, ...updates } : c)),
      }));
      addToast({ type: 'success', title: 'Contact updated' });
    },
    [addToast]
  );

  const deleteContact = useCallback(
    (id: string) => {
      setData((prev) => ({
        ...prev,
        contacts: prev.contacts.filter((c) => c.id !== id),
      }));
      addToast({ type: 'info', title: 'Contact deleted' });
    },
    [addToast]
  );

  // --- OPPORTUNITIES ---
  const createOpportunity = useCallback(
    (oppInput: Omit<Opportunity, 'id' | 'createdAt' | 'probability'>): Opportunity => {
      const newOpp: Opportunity = {
        ...oppInput,
        id: generateId('opp'),
        probability: STAGE_PROBABILITY[oppInput.stage],
        createdAt: getTodayIso(),
      };
      setData((prev) => ({ ...prev, opportunities: [newOpp, ...prev.opportunities] }));
      addToast({
        type: 'success',
        title: 'Opportunity created',
        description: `${newOpp.name} added to ${newOpp.stage}.`,
      });
      return newOpp;
    },
    [addToast]
  );

  const updateOpportunity = useCallback(
    (id: string, updates: Partial<Opportunity>) => {
      setData((prev) => ({
        ...prev,
        opportunities: prev.opportunities.map((o) => {
          if (o.id !== id) return o;
          const nextStage = updates.stage ?? o.stage;
          const nextProb = updates.stage ? STAGE_PROBABILITY[nextStage] : o.probability;
          return { ...o, ...updates, stage: nextStage, probability: nextProb };
        }),
      }));
      addToast({ type: 'success', title: 'Opportunity updated' });
    },
    [addToast]
  );

  const updateOpportunityStage = useCallback(
    (id: string, stage: OpportunityStage) => {
      setData((prev) => ({
        ...prev,
        opportunities: prev.opportunities.map((o) =>
          o.id === id ? { ...o, stage, probability: STAGE_PROBABILITY[stage] } : o
        ),
      }));
      addToast({
        type: 'success',
        title: `Stage updated to ${stage}`,
        description: `Win probability automatically adjusted to ${STAGE_PROBABILITY[stage]}%.`,
      });
    },
    [addToast]
  );

  const deleteOpportunity = useCallback(
    (id: string) => {
      setData((prev) => ({
        ...prev,
        opportunities: prev.opportunities.filter((o) => o.id !== id),
        activities: prev.activities.filter((a) => !(a.relatedType === 'opportunity' && a.relatedId === id)),
      }));
      addToast({ type: 'info', title: 'Opportunity deleted' });
    },
    [addToast]
  );

  // --- ACTIVITIES ---
  const createActivity = useCallback(
    (activityInput: Omit<Activity, 'id' | 'createdAt'>): Activity => {
      const newActivity: Activity = {
        ...activityInput,
        id: generateId('act'),
        createdAt: getTodayIso(),
      };
      setData((prev) => ({ ...prev, activities: [newActivity, ...prev.activities] }));
      addToast({
        type: 'success',
        title: 'Activity logged',
        description: `${newActivity.type}: ${newActivity.subject}`,
      });
      return newActivity;
    },
    [addToast]
  );

  const updateActivity = useCallback(
    (id: string, updates: Partial<Activity>) => {
      setData((prev) => ({
        ...prev,
        activities: prev.activities.map((a) => (a.id === id ? { ...a, ...updates } : a)),
      }));
      addToast({ type: 'success', title: 'Activity updated' });
    },
    [addToast]
  );

  const toggleActivityStatus = useCallback((id: string) => {
    setData((prev) => ({
      ...prev,
      activities: prev.activities.map((a) =>
        a.id === id ? { ...a, status: a.status === 'Open' ? 'Completed' : 'Open' } : a
      ),
    }));
  }, []);

  const deleteActivity = useCallback(
    (id: string) => {
      setData((prev) => ({
        ...prev,
        activities: prev.activities.filter((a) => a.id !== id),
      }));
      addToast({ type: 'info', title: 'Activity deleted' });
    },
    [addToast]
  );

  // --- DEMO RESET ---
  const resetDemoData = useCallback(() => {
    const fresh = createSeedData();
    setData(fresh);
    setSelectedRecord(null);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(fresh));
    } catch {
      // ignore
    }
    addToast({
      type: 'info',
      title: 'Demo dataset restored',
      description: 'All 56 synthetic B2B records have been reset to their original state.',
    });
  }, [addToast]);

  return (
    <CrmContext.Provider
      value={{
        data,
        activeTab,
        setActiveTab,
        selectedRecord,
        clearSelectedRecord,
        navigateToRecord,
        toasts,
        addToast,
        dismissToast,
        createLead,
        updateLead,
        deleteLead,
        convertLead,
        createAccount,
        updateAccount,
        deleteAccount,
        createContact,
        updateContact,
        deleteContact,
        createOpportunity,
        updateOpportunity,
        updateOpportunityStage,
        deleteOpportunity,
        createActivity,
        updateActivity,
        toggleActivityStatus,
        deleteActivity,
        resetDemoData,
      }}
    >
      {children}
    </CrmContext.Provider>
  );
};

export function useCrm(): CrmContextValue {
  const ctx = useContext(CrmContext);
  if (!ctx) {
    throw new Error('useCrm must be used inside CrmProvider');
  }
  return ctx;
}
