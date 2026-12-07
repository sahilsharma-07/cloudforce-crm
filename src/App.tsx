import React, { useState } from 'react';
import { CrmProvider, useCrm } from './context/CrmContext';
import { TopNav } from './components/layout/TopNav';
import { ToastContainer } from './components/common/ToastContainer';
import { ConfirmDialog } from './components/common/ConfirmDialog';
import { HomeView } from './components/views/HomeView';
import { LeadsView } from './components/views/LeadsView';
import { AccountsContactsView } from './components/views/AccountsContactsView';
import { OpportunitiesView } from './components/views/OpportunitiesView';
import { ActivitiesView } from './components/views/ActivitiesView';
import { ReportsView } from './components/views/ReportsView';
import { LeadModal } from './components/modals/LeadModal';
import { AccountModal } from './components/modals/AccountModal';
import { ContactModal } from './components/modals/ContactModal';
import { OpportunityModal } from './components/modals/OpportunityModal';
import { ActivityModal } from './components/modals/ActivityModal';

type QuickCreateEntity = 'lead' | 'account' | 'contact' | 'opportunity' | 'activity' | null;

const CloudForceShell: React.FC = () => {
  const { activeTab, resetDemoData } = useCrm();
  const [quickCreate, setQuickCreate] = useState<QuickCreateEntity>(null);
  const [resetConfirmOpen, setResetConfirmOpen] = useState(false);

  return (
    <div className="min-h-screen flex flex-col bg-[#F3F3F3] text-[#181818]">
      <ToastContainer />

      <TopNav
        onQuickCreate={(entity) => setQuickCreate(entity)}
        onRequestReset={() => setResetConfirmOpen(true)}
      />

      <main className="flex-1 w-full max-w-[1440px] mx-auto px-4 lg:px-6 py-5">
        {activeTab === 'home' && <HomeView onQuickCreate={(entity) => setQuickCreate(entity)} />}
        {activeTab === 'leads' && <LeadsView />}
        {activeTab === 'accounts' && <AccountsContactsView />}
        {activeTab === 'opportunities' && <OpportunitiesView />}
        {activeTab === 'activities' && <ActivitiesView />}
        {activeTab === 'reports' && <ReportsView />}
      </main>

      <footer className="bg-white border-t border-[#DDDBDA] mt-auto">
        <div className="max-w-[1440px] mx-auto px-4 lg:px-6 py-3 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 text-xs text-[#5C5C5C]">
          <div className="font-medium text-[#032D60]">
            Simulated Salesforce Sales Cloud Prototype — Synthetic B2B Data Only (Not an Official Salesforce Product)
          </div>
          <div className="text-[11px] text-[#706E6B] whitespace-nowrap">
            CloudForce CRM · Values in INR (₹ Lakhs) · Persisted in Browser Storage
          </div>
        </div>
      </footer>

      {/* Global Quick Create Modals */}
      <LeadModal open={quickCreate === 'lead'} onClose={() => setQuickCreate(null)} />
      <AccountModal open={quickCreate === 'account'} onClose={() => setQuickCreate(null)} />
      <ContactModal open={quickCreate === 'contact'} onClose={() => setQuickCreate(null)} />
      <OpportunityModal open={quickCreate === 'opportunity'} onClose={() => setQuickCreate(null)} />
      <ActivityModal open={quickCreate === 'activity'} onClose={() => setQuickCreate(null)} />

      {/* Reset Demo Data Confirmation */}
      <ConfirmDialog
        open={resetConfirmOpen}
        title="Reset Demo Data"
        description="This will erase any records you created, converted, edited, or deleted and restore the original 56 pre-seeded synthetic Indian B2B records."
        confirmLabel="Restore Demo Dataset"
        tone="primary"
        onCancel={() => setResetConfirmOpen(false)}
        onConfirm={() => {
          resetDemoData();
          setResetConfirmOpen(false);
        }}
      />
    </div>
  );
};

export default function App() {
  return (
    <CrmProvider>
      <CloudForceShell />
    </CrmProvider>
  );
}
