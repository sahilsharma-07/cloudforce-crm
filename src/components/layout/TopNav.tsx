import React, { useState, useMemo, useRef, useEffect } from 'react';
import {
  Cloud,
  Search,
  Plus,
  RotateCcw,
  ChevronDown,
  UserPlus,
  Building2,
  Briefcase,
  CheckSquare,
  Contact2,
  X,
} from 'lucide-react';
import { useCrm } from '../../context/CrmContext';
import { NavTab } from '../../types/crm';
import { formatLakhs } from '../../utils/formatters';

interface TopNavProps {
  onQuickCreate: (entity: 'lead' | 'account' | 'contact' | 'opportunity' | 'activity') => void;
  onRequestReset: () => void;
}

const NAV_ITEMS: { id: NavTab; label: string }[] = [
  { id: 'home', label: 'Home' },
  { id: 'leads', label: 'Leads' },
  { id: 'accounts', label: 'Accounts & Contacts' },
  { id: 'opportunities', label: 'Opportunities' },
  { id: 'activities', label: 'Activities' },
  { id: 'reports', label: 'Reports' },
];

export const TopNav: React.FC<TopNavProps> = ({ onQuickCreate, onRequestReset }) => {
  const { data, activeTab, setActiveTab, navigateToRecord } = useCrm();
  const [searchQuery, setSearchQuery] = useState('');
  const [searchOpen, setSearchOpen] = useState(false);
  const [quickOpen, setQuickOpen] = useState(false);

  const searchRef = useRef<HTMLDivElement>(null);
  const quickRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleOutsideClick = (e: MouseEvent) => {
      if (searchRef.current && !searchRef.current.contains(e.target as Node)) {
        setSearchOpen(false);
      }
      if (quickRef.current && !quickRef.current.contains(e.target as Node)) {
        setQuickOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutsideClick);
    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, []);

  const searchResults = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return null;

    const leads = data.leads
      .filter(
        (l) =>
          `${l.firstName} ${l.lastName}`.toLowerCase().includes(q) ||
          l.company.toLowerCase().includes(q) ||
          l.email.toLowerCase().includes(q)
      )
      .slice(0, 4);

    const accounts = data.accounts
      .filter(
        (a) =>
          a.name.toLowerCase().includes(q) ||
          a.industry.toLowerCase().includes(q) ||
          a.city.toLowerCase().includes(q)
      )
      .slice(0, 4);

    const contacts = data.contacts
      .filter(
        (c) =>
          `${c.firstName} ${c.lastName}`.toLowerCase().includes(q) ||
          c.email.toLowerCase().includes(q) ||
          c.title.toLowerCase().includes(q)
      )
      .slice(0, 4);

    const opportunities = data.opportunities
      .filter((o) => {
        const acc = data.accounts.find((a) => a.id === o.accountId);
        return (
          o.name.toLowerCase().includes(q) ||
          o.stage.toLowerCase().includes(q) ||
          (acc?.name.toLowerCase().includes(q) ?? false)
        );
      })
      .slice(0, 4);

    const totalCount = leads.length + accounts.length + contacts.length + opportunities.length;
    return { leads, accounts, contacts, opportunities, totalCount };
  }, [searchQuery, data]);

  const handleSelectResult = (tab: NavTab, id: string) => {
    navigateToRecord(tab, id);
    setSearchOpen(false);
    setSearchQuery('');
  };

  return (
    <header className="sticky top-0 z-40 bg-white border-b border-[#DDDBDA] shadow-[0_1px_2px_rgba(0,0,0,0.04)]">
      {/* Lightning Global Utility Row */}
      <div className="max-w-[1440px] mx-auto px-4 lg:px-6 h-14 flex items-center justify-between gap-6">
        {/* Brand Wordmark */}
        <button
          type="button"
          onClick={() => setActiveTab('home')}
          className="flex items-center gap-2.5 text-left shrink-0 whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0176D3] rounded"
        >
          <span className="w-8 h-8 rounded-md bg-[#0176D3] flex items-center justify-center text-white shrink-0">
            <Cloud className="w-5 h-5" />
          </span>
          <span className="text-base font-bold tracking-tight text-[#032D60]">CloudForce CRM</span>
        </button>

        {/* Global Search Bar */}
        <div ref={searchRef} className="relative flex-1 max-w-xl">
          <div className="relative flex items-center">
            <Search className="w-4 h-4 text-[#706E6B] absolute left-3 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onFocus={() => setSearchOpen(true)}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setSearchOpen(true);
              }}
              placeholder="Search Leads, Accounts, Contacts, and Opportunities..."
              aria-label="Global CRM Search"
              className="w-full h-9 pl-9 pr-8 text-sm bg-[#F3F3F3] border border-[#C9C7C5] rounded text-[#181818] placeholder-[#706E6B] focus:bg-white focus:border-[#0176D3] focus:outline-none focus:ring-2 focus:ring-[#0176D3]/20 transition-colors"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="absolute right-2.5 p-0.5 text-[#706E6B] hover:text-[#181818]"
                aria-label="Clear search"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {searchOpen && searchResults && (
            <div className="absolute left-0 right-0 mt-1.5 bg-white border border-[#DDDBDA] rounded-md shadow-xl z-50 max-h-[420px] overflow-y-auto">
              {searchResults.totalCount === 0 ? (
                <div className="p-4 text-sm text-[#5C5C5C] text-center">
                  No matching CRM records found for &ldquo;{searchQuery}&rdquo;.
                </div>
              ) : (
                <div className="divide-y divide-[#ECEBEA]">
                  {searchResults.opportunities.length > 0 && (
                    <div className="py-2">
                      <div className="px-3 pb-1 text-[11px] font-semibold text-[#5C5C5C]">
                        Opportunities
                      </div>
                      {searchResults.opportunities.map((o) => {
                        const acc = data.accounts.find((a) => a.id === o.accountId);
                        return (
                          <button
                            key={o.id}
                            type="button"
                            onClick={() => handleSelectResult('opportunities', o.id)}
                            className="w-full px-3 py-2 text-left hover:bg-[#F3F8FE] flex items-center justify-between gap-3 transition-colors"
                          >
                            <div className="min-w-0">
                              <div className="text-sm font-semibold text-[#0176D3] truncate">{o.name}</div>
                              <div className="text-xs text-[#5C5C5C] truncate">
                                {acc?.name ?? 'Account'} · {o.stage}
                              </div>
                            </div>
                            <span className="text-xs font-mono-num font-semibold text-[#181818] shrink-0">
                              {formatLakhs(o.amountLakhs)}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  )}

                  {searchResults.leads.length > 0 && (
                    <div className="py-2">
                      <div className="px-3 pb-1 text-[11px] font-semibold text-[#5C5C5C]">Leads</div>
                      {searchResults.leads.map((l) => (
                        <button
                          key={l.id}
                          type="button"
                          onClick={() => handleSelectResult('leads', l.id)}
                          className="w-full px-3 py-2 text-left hover:bg-[#F3F8FE] flex items-center justify-between gap-3 transition-colors"
                        >
                          <div className="min-w-0">
                            <div className="text-sm font-semibold text-[#0176D3] truncate">
                              {l.firstName} {l.lastName}
                            </div>
                            <div className="text-xs text-[#5C5C5C] truncate">
                              {l.company} · {l.status}
                            </div>
                          </div>
                          <span className="text-xs font-mono-num text-[#5C5C5C] shrink-0">
                            Score {l.score}
                          </span>
                        </button>
                      ))}
                    </div>
                  )}

                  {searchResults.accounts.length > 0 && (
                    <div className="py-2">
                      <div className="px-3 pb-1 text-[11px] font-semibold text-[#5C5C5C]">Accounts</div>
                      {searchResults.accounts.map((a) => (
                        <button
                          key={a.id}
                          type="button"
                          onClick={() => handleSelectResult('accounts', a.id)}
                          className="w-full px-3 py-2 text-left hover:bg-[#F3F8FE] flex items-center justify-between gap-3 transition-colors"
                        >
                          <div className="min-w-0">
                            <div className="text-sm font-semibold text-[#0176D3] truncate">{a.name}</div>
                            <div className="text-xs text-[#5C5C5C] truncate">
                              {a.industry} · {a.city}
                            </div>
                          </div>
                          <span className="text-xs text-[#5C5C5C] shrink-0">{a.owner}</span>
                        </button>
                      ))}
                    </div>
                  )}

                  {searchResults.contacts.length > 0 && (
                    <div className="py-2">
                      <div className="px-3 pb-1 text-[11px] font-semibold text-[#5C5C5C]">Contacts</div>
                      {searchResults.contacts.map((c) => {
                        const acc = data.accounts.find((a) => a.id === c.accountId);
                        return (
                          <button
                            key={c.id}
                            type="button"
                            onClick={() => handleSelectResult('accounts', c.accountId)}
                            className="w-full px-3 py-2 text-left hover:bg-[#F3F8FE] flex items-center justify-between gap-3 transition-colors"
                          >
                            <div className="min-w-0">
                              <div className="text-sm font-semibold text-[#0176D3] truncate">
                                {c.firstName} {c.lastName}
                              </div>
                              <div className="text-xs text-[#5C5C5C] truncate">
                                {c.title} · {acc?.name ?? 'Account'}
                              </div>
                            </div>
                            <span className="text-xs text-[#5C5C5C] truncate max-w-[160px]">{c.email}</span>
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Right Actions: + Quick Create & Reset Demo Data */}
        <div className="flex items-center gap-2.5 shrink-0">
          <div ref={quickRef} className="relative">
            <button
              type="button"
              onClick={() => setQuickOpen((o) => !o)}
              className="h-9 px-3.5 bg-[#0176D3] hover:bg-[#014486] text-white text-xs font-semibold rounded inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0176D3]"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Quick Create</span>
              <ChevronDown className="w-3.5 h-3.5 opacity-80" />
            </button>

            {quickOpen && (
              <div className="absolute right-0 mt-1.5 w-52 bg-white border border-[#DDDBDA] rounded-md shadow-xl py-1.5 z-50">
                <button
                  type="button"
                  onClick={() => {
                    setQuickOpen(false);
                    onQuickCreate('lead');
                  }}
                  className="w-full px-3.5 py-2 text-left text-xs font-medium text-[#181818] hover:bg-[#F3F8FE] hover:text-[#0176D3] flex items-center gap-2.5"
                >
                  <UserPlus className="w-3.5 h-3.5 text-[#0176D3]" />
                  <span>New Lead</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setQuickOpen(false);
                    onQuickCreate('opportunity');
                  }}
                  className="w-full px-3.5 py-2 text-left text-xs font-medium text-[#181818] hover:bg-[#F3F8FE] hover:text-[#0176D3] flex items-center gap-2.5"
                >
                  <Briefcase className="w-3.5 h-3.5 text-[#0176D3]" />
                  <span>New Opportunity</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setQuickOpen(false);
                    onQuickCreate('account');
                  }}
                  className="w-full px-3.5 py-2 text-left text-xs font-medium text-[#181818] hover:bg-[#F3F8FE] hover:text-[#0176D3] flex items-center gap-2.5"
                >
                  <Building2 className="w-3.5 h-3.5 text-[#0176D3]" />
                  <span>New Account</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setQuickOpen(false);
                    onQuickCreate('contact');
                  }}
                  className="w-full px-3.5 py-2 text-left text-xs font-medium text-[#181818] hover:bg-[#F3F8FE] hover:text-[#0176D3] flex items-center gap-2.5"
                >
                  <Contact2 className="w-3.5 h-3.5 text-[#0176D3]" />
                  <span>New Contact</span>
                </button>
                <div className="my-1 border-t border-[#ECEBEA]" />
                <button
                  type="button"
                  onClick={() => {
                    setQuickOpen(false);
                    onQuickCreate('activity');
                  }}
                  className="w-full px-3.5 py-2 text-left text-xs font-medium text-[#181818] hover:bg-[#F3F8FE] hover:text-[#0176D3] flex items-center gap-2.5"
                >
                  <CheckSquare className="w-3.5 h-3.5 text-[#0176D3]" />
                  <span>Log Activity / Task</span>
                </button>
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={onRequestReset}
            className="h-9 px-3 bg-white hover:bg-[#F3F3F3] text-[#3E3E3C] border border-[#C9C7C5] text-xs font-semibold rounded inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0176D3]"
            title="Restore the original 56 synthetic B2B records"
          >
            <RotateCcw className="w-3.5 h-3.5 text-[#5C5C5C]" />
            <span>Reset Demo Data</span>
          </button>
        </div>
      </div>

      {/* Lightning Sales Cloud Navigation Bar */}
      <div className="bg-white border-t border-[#ECEBEA] border-b-2 border-b-[#0176D3]">
        <div className="max-w-[1440px] mx-auto px-4 lg:px-6 flex items-center gap-6 overflow-x-auto">
          <div className="text-xs font-bold text-[#032D60] pr-4 border-r border-[#DDDBDA] py-2.5 whitespace-nowrap shrink-0">
            Sales Cloud
          </div>
          <nav className="flex items-center gap-1" aria-label="Main CRM Navigation">
            {NAV_ITEMS.map((item) => {
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  className={`relative px-3.5 py-2.5 text-[13px] font-semibold whitespace-nowrap shrink-0 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0176D3] ${
                    isActive
                      ? 'text-[#0176D3] bg-[#F3F8FE]'
                      : 'text-[#3E3E3C] hover:text-[#0176D3] hover:bg-[#F9F9FA]'
                  }`}
                >
                  {item.label}
                  {isActive && (
                    <span className="absolute bottom-0 left-0 right-0 h-[3px] bg-[#0176D3]" />
                  )}
                </button>
              );
            })}
          </nav>
        </div>
      </div>
    </header>
  );
};
