import React, { useState, useMemo, useEffect } from 'react';
import {
  Search,
  Plus,
  Building2,
  MapPin,
  Globe,
  Phone,
  Users,
  Edit3,
  Trash2,
  Mail,
  Briefcase,
  ArrowUpRight,
} from 'lucide-react';
import { useCrm } from '../../context/CrmContext';
import { Account, Contact, INDUSTRIES, Industry } from '../../types/crm';
import { formatDisplayDate, formatLakhs, getWeightedLakhs } from '../../utils/formatters';
import { AccountModal } from '../modals/AccountModal';
import { ContactModal } from '../modals/ContactModal';
import { OpportunityModal } from '../modals/OpportunityModal';
import { ConfirmDialog } from '../common/ConfirmDialog';

export const AccountsContactsView: React.FC = () => {
  const {
    data,
    selectedRecord,
    clearSelectedRecord,
    deleteAccount,
    deleteContact,
    navigateToRecord,
  } = useCrm();

  const [search, setSearch] = useState('');
  const [industryFilter, setIndustryFilter] = useState<Industry | 'All'>('All');
  const [selectedAccountId, setSelectedAccountId] = useState<string>(data.accounts[0]?.id || '');

  const [accountModalOpen, setAccountModalOpen] = useState(false);
  const [editingAccount, setEditingAccount] = useState<Account | null>(null);

  const [contactModalOpen, setContactModalOpen] = useState(false);
  const [editingContact, setEditingContact] = useState<Contact | null>(null);

  const [oppModalOpen, setOppModalOpen] = useState(false);

  const [deletingAccount, setDeletingAccount] = useState<Account | null>(null);
  const [deletingContact, setDeletingContact] = useState<Contact | null>(null);

  useEffect(() => {
    if (selectedRecord?.type === 'accounts') {
      setSelectedAccountId(selectedRecord.id);
      clearSelectedRecord();
    }
  }, [selectedRecord, clearSelectedRecord]);

  const filteredAccounts = useMemo(() => {
    const q = search.trim().toLowerCase();
    return data.accounts.filter((acc) => {
      if (industryFilter !== 'All' && acc.industry !== industryFilter) return false;
      if (!q) return true;
      const linkedContacts = data.contacts.filter((c) => c.accountId === acc.id);
      const contactMatch = linkedContacts.some(
        (c) =>
          `${c.firstName} ${c.lastName}`.toLowerCase().includes(q) ||
          c.email.toLowerCase().includes(q)
      );
      return (
        acc.name.toLowerCase().includes(q) ||
        acc.city.toLowerCase().includes(q) ||
        acc.owner.toLowerCase().includes(q) ||
        contactMatch
      );
    });
  }, [data.accounts, data.contacts, search, industryFilter]);

  useEffect(() => {
    if (filteredAccounts.length > 0 && !filteredAccounts.some((a) => a.id === selectedAccountId)) {
      setSelectedAccountId(filteredAccounts[0].id);
    }
  }, [filteredAccounts, selectedAccountId]);

  const activeAccount = useMemo(
    () => data.accounts.find((a) => a.id === selectedAccountId) ?? filteredAccounts[0] ?? null,
    [data.accounts, selectedAccountId, filteredAccounts]
  );

  const activeContacts = useMemo(
    () => (activeAccount ? data.contacts.filter((c) => c.accountId === activeAccount.id) : []),
    [data.contacts, activeAccount]
  );

  const activeOpportunities = useMemo(
    () => (activeAccount ? data.opportunities.filter((o) => o.accountId === activeAccount.id) : []),
    [data.opportunities, activeAccount]
  );

  const getAccountOpenPipeline = (accountId: string) =>
    data.opportunities
      .filter((o) => o.accountId === accountId && o.stage !== 'Closed Won' && o.stage !== 'Closed Lost')
      .reduce((sum, o) => sum + o.amountLakhs, 0);

  const getAccountWonRevenue = (accountId: string) =>
    data.opportunities
      .filter((o) => o.accountId === accountId && o.stage === 'Closed Won')
      .reduce((sum, o) => sum + o.amountLakhs, 0);

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="bg-white border border-[#DDDBDA] rounded-md px-5 py-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <div className="text-[11px] font-semibold text-[#5C5C5C]">Sales Cloud · Directory</div>
          <h1 className="text-lg font-bold text-[#032D60] tracking-tight">
            Accounts &amp; Contacts ({data.accounts.length} Accounts · {data.contacts.length} Contacts)
          </h1>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => {
              setEditingContact(null);
              setContactModalOpen(true);
            }}
            className="px-3.5 py-2 text-xs font-semibold text-[#0176D3] bg-white border border-[#0176D3] rounded hover:bg-[#F3F8FE] inline-flex items-center gap-1.5 whitespace-nowrap transition-colors"
          >
            <Plus className="w-3.5 h-3.5" />
            New Contact
          </button>
          <button
            type="button"
            onClick={() => {
              setEditingAccount(null);
              setAccountModalOpen(true);
            }}
            className="px-3.5 py-2 text-xs font-semibold text-white bg-[#0176D3] hover:bg-[#014486] rounded inline-flex items-center gap-1.5 whitespace-nowrap transition-colors"
          >
            <Plus className="w-3.5 h-3.5" />
            New Account
          </button>
        </div>
      </div>

      {/* Master-Detail Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Left Master Account List */}
        <div className="lg:col-span-4 bg-white border border-[#DDDBDA] rounded-md overflow-hidden flex flex-col">
          <div className="p-3 border-b border-[#ECEBEA] space-y-2.5 bg-[#FAF9F8]">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-[#706E6B] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search accounts, cities, or contacts..."
                className="w-full h-8 pl-8 pr-3 text-xs bg-white border border-[#C9C7C5] rounded focus:border-[#0176D3] focus:outline-none"
              />
            </div>
            <select
              value={industryFilter}
              onChange={(e) => setIndustryFilter(e.target.value as Industry | 'All')}
              aria-label="Filter accounts by industry"
              className="w-full h-8 px-2.5 text-xs bg-white border border-[#C9C7C5] rounded focus:border-[#0176D3] focus:outline-none"
            >
              <option value="All">All Industries</option>
              {INDUSTRIES.map((ind) => (
                <option key={ind} value={ind}>
                  {ind}
                </option>
              ))}
            </select>
          </div>

          <div className="divide-y divide-[#ECEBEA] max-h-[650px] overflow-y-auto">
            {filteredAccounts.length === 0 ? (
              <div className="p-6 text-center text-xs text-[#5C5C5C]">
                No accounts match the selected filter.
              </div>
            ) : (
              filteredAccounts.map((acc) => {
                const isSelected = activeAccount?.id === acc.id;
                const openPipe = getAccountOpenPipeline(acc.id);
                const contactCount = data.contacts.filter((c) => c.accountId === acc.id).length;
                return (
                  <button
                    key={acc.id}
                    type="button"
                    onClick={() => setSelectedAccountId(acc.id)}
                    className={`w-full px-4 py-3 text-left transition-colors ${
                      isSelected ? 'bg-[#EEF6FD]' : 'hover:bg-[#FAF9F8]'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <span
                        className={`text-xs font-bold leading-snug ${
                          isSelected ? 'text-[#0176D3]' : 'text-[#032D60]'
                        }`}
                      >
                        {acc.name}
                      </span>
                      <span className="text-[11px] font-mono-num font-semibold text-[#181818] shrink-0">
                        {formatLakhs(openPipe)}
                      </span>
                    </div>
                    <div className="mt-1 text-[11px] text-[#5C5C5C] flex items-center justify-between">
                      <span>
                        {acc.industry} · {acc.city}
                      </span>
                      <span>
                        {contactCount} {contactCount === 1 ? 'contact' : 'contacts'}
                      </span>
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </div>

        {/* Right Account Detail Panel */}
        <div className="lg:col-span-8 space-y-4">
          {!activeAccount ? (
            <div className="bg-white border border-[#DDDBDA] rounded-md p-10 text-center text-xs text-[#5C5C5C]">
              Select an Account from the directory or create a new Account to inspect details.
            </div>
          ) : (
            <>
              {/* Account Summary Card */}
              <div className="bg-white border border-[#DDDBDA] rounded-md overflow-hidden">
                <div className="px-6 py-4 bg-[#032D60] text-white flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2 text-[11px] text-[#B0D5F5] font-medium">
                      <Building2 className="w-3.5 h-3.5" />
                      <span>Enterprise Account · {activeAccount.industry}</span>
                    </div>
                    <h2 className="text-lg font-bold mt-0.5">{activeAccount.name}</h2>
                    <div className="text-xs text-white/80 mt-1 flex flex-wrap items-center gap-3">
                      <span className="inline-flex items-center gap-1">
                        <MapPin className="w-3.5 h-3.5" />
                        {activeAccount.city}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <Phone className="w-3.5 h-3.5" />
                        {activeAccount.phone}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <Globe className="w-3.5 h-3.5" />
                        {activeAccount.website}
                      </span>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => {
                        setEditingAccount(activeAccount);
                        setAccountModalOpen(true);
                      }}
                      className="px-3 py-1.5 text-xs font-semibold bg-white/10 hover:bg-white/20 text-white rounded inline-flex items-center gap-1"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeletingAccount(activeAccount)}
                      className="px-2.5 py-1.5 text-xs font-semibold bg-white/10 hover:bg-[#BA0517] text-white rounded"
                      title="Delete Account"
                      aria-label="Delete Account"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                {/* Account Highlight Bar */}
                <div className="grid grid-cols-2 sm:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-[#ECEBEA] bg-[#FAF9F8]">
                  <div className="p-4">
                    <div className="text-[11px] text-[#5C5C5C]">Annual Revenue</div>
                    <div className="mt-0.5 text-sm font-bold font-mono-num text-[#032D60]">
                      {formatLakhs(activeAccount.annualRevenueLakhs)}
                    </div>
                  </div>
                  <div className="p-4">
                    <div className="text-[11px] text-[#5C5C5C]">Total Open Pipeline</div>
                    <div className="mt-0.5 text-sm font-bold font-mono-num text-[#0176D3]">
                      {formatLakhs(getAccountOpenPipeline(activeAccount.id))}
                    </div>
                  </div>
                  <div className="p-4">
                    <div className="text-[11px] text-[#5C5C5C]">Closed-Won Revenue</div>
                    <div className="mt-0.5 text-sm font-bold font-mono-num text-[#2E844A]">
                      {formatLakhs(getAccountWonRevenue(activeAccount.id))}
                    </div>
                  </div>
                  <div className="p-4">
                    <div className="text-[11px] text-[#5C5C5C]">Account Owner</div>
                    <div className="mt-0.5 text-sm font-semibold text-[#181818]">
                      {activeAccount.owner}
                    </div>
                    <div className="text-[11px] text-[#5C5C5C] flex items-center gap-1 mt-0.5">
                      <Users className="w-3 h-3" />
                      {activeAccount.employees.toLocaleString('en-IN')} employees
                    </div>
                  </div>
                </div>
              </div>

              {/* Linked Contacts Section */}
              <div className="bg-white border border-[#DDDBDA] rounded-md overflow-hidden">
                <div className="px-5 py-3.5 border-b border-[#ECEBEA] flex items-center justify-between">
                  <h3 className="text-sm font-bold text-[#032D60]">
                    Linked Contacts ({activeContacts.length})
                  </h3>
                  <button
                    type="button"
                    onClick={() => {
                      setEditingContact(null);
                      setContactModalOpen(true);
                    }}
                    className="px-3 py-1.5 text-xs font-semibold text-[#0176D3] border border-[#C9C7C5] rounded hover:bg-[#F3F8FE] inline-flex items-center gap-1"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    Add Contact
                  </button>
                </div>

                {activeContacts.length === 0 ? (
                  <div className="p-6 text-center text-xs text-[#5C5C5C]">
                    No contacts linked to {activeAccount.name} yet.
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse">
                      <thead>
                        <tr className="bg-[#FAF9F8] border-b border-[#DDDBDA] text-[11px] font-semibold text-[#5C5C5C]">
                          <th className="py-2 px-4">Contact Name</th>
                          <th className="py-2 px-3">Title &amp; Dept</th>
                          <th className="py-2 px-3">Email</th>
                          <th className="py-2 px-3">Phone</th>
                          <th className="py-2 px-4 text-right">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#ECEBEA] text-xs">
                        {activeContacts.map((contact) => (
                          <tr key={contact.id} className="hover:bg-[#FAF9F8]">
                            <td className="py-2.5 px-4 font-semibold text-[#181818] whitespace-nowrap">
                              {contact.firstName} {contact.lastName}
                            </td>
                            <td className="py-2.5 px-3">
                              <div className="text-[#181818]">{contact.title}</div>
                              <div className="text-[11px] text-[#5C5C5C]">{contact.department}</div>
                            </td>
                            <td className="py-2.5 px-3 text-[#0176D3]">
                              <span className="inline-flex items-center gap-1">
                                <Mail className="w-3 h-3 text-[#706E6B]" />
                                {contact.email}
                              </span>
                            </td>
                            <td className="py-2.5 px-3 text-[#3E3E3C] whitespace-nowrap">
                              {contact.phone}
                            </td>
                            <td className="py-2.5 px-4 text-right whitespace-nowrap">
                              <button
                                type="button"
                                onClick={() => {
                                  setEditingContact(contact);
                                  setContactModalOpen(true);
                                }}
                                className="p-1 text-[#5C5C5C] hover:text-[#0176D3] rounded"
                                aria-label={`Edit ${contact.firstName} ${contact.lastName}`}
                              >
                                <Edit3 className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => setDeletingContact(contact)}
                                className="p-1 text-[#5C5C5C] hover:text-[#BA0517] rounded ml-1"
                                aria-label={`Delete ${contact.firstName} ${contact.lastName}`}
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>

              {/* Linked Opportunities Section */}
              <div className="bg-white border border-[#DDDBDA] rounded-md overflow-hidden">
                <div className="px-5 py-3.5 border-b border-[#ECEBEA] flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Briefcase className="w-4 h-4 text-[#0176D3]" />
                    <h3 className="text-sm font-bold text-[#032D60]">
                      Linked Opportunities ({activeOpportunities.length})
                    </h3>
                  </div>
                  <button
                    type="button"
                    onClick={() => setOppModalOpen(true)}
                    className="px-3 py-1.5 text-xs font-semibold text-[#0176D3] border border-[#C9C7C5] rounded hover:bg-[#F3F8FE] inline-flex items-center gap-1"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    New Opportunity
                  </button>
                </div>

                {activeOpportunities.length === 0 ? (
                  <div className="p-6 text-center text-xs text-[#5C5C5C]">
                    No opportunities linked to {activeAccount.name}.
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse">
                      <thead>
                        <tr className="bg-[#FAF9F8] border-b border-[#DDDBDA] text-[11px] font-semibold text-[#5C5C5C]">
                          <th className="py-2 px-4">Opportunity Name</th>
                          <th className="py-2 px-3">Stage</th>
                          <th className="py-2 px-3">Close Date</th>
                          <th className="py-2 px-3 text-right">Amount</th>
                          <th className="py-2 px-4 text-right">Weighted</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#ECEBEA] text-xs">
                        {activeOpportunities.map((opp) => (
                          <tr
                            key={opp.id}
                            onClick={() => navigateToRecord('opportunities', opp.id)}
                            className="hover:bg-[#F3F8FE] cursor-pointer transition-colors"
                          >
                            <td className="py-2.5 px-4 font-semibold text-[#0176D3]">
                              <span className="inline-flex items-center gap-1">
                                {opp.name}
                                <ArrowUpRight className="w-3 h-3" />
                              </span>
                            </td>
                            <td className="py-2.5 px-3 whitespace-nowrap text-[#181818]">
                              {opp.stage} · {opp.probability}%
                            </td>
                            <td className="py-2.5 px-3 whitespace-nowrap text-[#5C5C5C]">
                              {formatDisplayDate(opp.closeDate)}
                            </td>
                            <td className="py-2.5 px-3 text-right font-mono-num font-semibold text-[#181818] whitespace-nowrap">
                              {formatLakhs(opp.amountLakhs)}
                            </td>
                            <td className="py-2.5 px-4 text-right font-mono-num text-[#0176D3] whitespace-nowrap">
                              {formatLakhs(getWeightedLakhs(opp))}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </>
          )}
        </div>
      </div>

      {/* Modals */}
      <AccountModal
        open={accountModalOpen}
        editingAccount={editingAccount}
        onClose={() => setAccountModalOpen(false)}
        onSaved={(acc) => setSelectedAccountId(acc.id)}
      />

      <ContactModal
        open={contactModalOpen}
        editingContact={editingContact}
        defaultAccountId={activeAccount?.id}
        onClose={() => setContactModalOpen(false)}
      />

      <OpportunityModal
        open={oppModalOpen}
        defaultAccountId={activeAccount?.id}
        onClose={() => setOppModalOpen(false)}
      />

      <ConfirmDialog
        open={Boolean(deletingAccount)}
        title="Delete Account"
        description={
          deletingAccount
            ? `Delete "${deletingAccount.name}" along with its linked Contacts and Opportunities?`
            : ''
        }
        confirmLabel="Delete Account"
        onCancel={() => setDeletingAccount(null)}
        onConfirm={() => {
          if (deletingAccount) {
            deleteAccount(deletingAccount.id);
            setDeletingAccount(null);
          }
        }}
      />

      <ConfirmDialog
        open={Boolean(deletingContact)}
        title="Delete Contact"
        description={
          deletingContact
            ? `Remove ${deletingContact.firstName} ${deletingContact.lastName} from this account?`
            : ''
        }
        confirmLabel="Delete Contact"
        onCancel={() => setDeletingContact(null)}
        onConfirm={() => {
          if (deletingContact) {
            deleteContact(deletingContact.id);
            setDeletingContact(null);
          }
        }}
      />
    </div>
  );
};
