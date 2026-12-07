import React, { useState, useMemo, useEffect } from 'react';
import {
  Search,
  Plus,
  Edit3,
  Trash2,
  ArrowRightLeft,
  X,
  Mail,
  Phone,
  MapPin,
  Building2,
  CheckCircle2,
  ExternalLink,
  Calendar,
} from 'lucide-react';
import { useCrm } from '../../context/CrmContext';
import {
  LEAD_PATH_STAGES,
  LEAD_SOURCES,
  LEAD_STATUSES,
  Lead,
  LeadSource,
  LeadStatus,
  SALES_REPS,
  SalesRep,
} from '../../types/crm';
import { formatDisplayDate } from '../../utils/formatters';
import { LightningPath } from '../common/LightningPath';
import { LeadModal } from '../modals/LeadModal';
import { ConvertLeadModal } from '../modals/ConvertLeadModal';
import { ActivityModal } from '../modals/ActivityModal';
import { ConfirmDialog } from '../common/ConfirmDialog';

export const LeadsView: React.FC = () => {
  const {
    data,
    selectedRecord,
    clearSelectedRecord,
    updateLead,
    deleteLead,
    navigateToRecord,
  } = useCrm();

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<LeadStatus | 'All'>('All');
  const [sourceFilter, setSourceFilter] = useState<LeadSource | 'All'>('All');
  const [ownerFilter, setOwnerFilter] = useState<SalesRep | 'All'>('All');

  const [activeLeadId, setActiveLeadId] = useState<string | null>(null);
  const [leadModalOpen, setLeadModalOpen] = useState(false);
  const [editingLead, setEditingLead] = useState<Lead | null>(null);
  const [convertModalLead, setConvertModalLead] = useState<Lead | null>(null);
  const [activityModalOpen, setActivityModalOpen] = useState(false);
  const [deletingLead, setDeletingLead] = useState<Lead | null>(null);

  useEffect(() => {
    if (selectedRecord?.type === 'leads') {
      setActiveLeadId(selectedRecord.id);
      clearSelectedRecord();
    }
  }, [selectedRecord, clearSelectedRecord]);

  const activeLead = useMemo(
    () => data.leads.find((l) => l.id === activeLeadId) ?? null,
    [data.leads, activeLeadId]
  );

  const filteredLeads = useMemo(() => {
    const q = search.trim().toLowerCase();
    return data.leads.filter((lead) => {
      if (statusFilter !== 'All' && lead.status !== statusFilter) return false;
      if (sourceFilter !== 'All' && lead.source !== sourceFilter) return false;
      if (ownerFilter !== 'All' && lead.owner !== ownerFilter) return false;
      if (!q) return true;
      return (
        `${lead.firstName} ${lead.lastName}`.toLowerCase().includes(q) ||
        lead.company.toLowerCase().includes(q) ||
        lead.email.toLowerCase().includes(q) ||
        lead.city.toLowerCase().includes(q)
      );
    });
  }, [data.leads, search, statusFilter, sourceFilter, ownerFilter]);

  const activeLeadActivities = useMemo(() => {
    if (!activeLead) return [];
    return data.activities
      .filter((a) => a.relatedType === 'lead' && a.relatedId === activeLead.id)
      .sort((a, b) => a.dueDate.localeCompare(b.dueDate));
  }, [data.activities, activeLead]);

  const handlePathStageSelect = (stage: (typeof LEAD_PATH_STAGES)[number]) => {
    if (!activeLead) return;
    if (stage === 'Converted') {
      if (activeLead.status !== 'Converted') {
        setConvertModalLead(activeLead);
      }
      return;
    }
    if (activeLead.status === 'Converted') return;
    updateLead(activeLead.id, { status: stage });
  };

  const getStatusTextClass = (status: LeadStatus) => {
    switch (status) {
      case 'Converted':
        return 'text-[#2E844A] font-semibold';
      case 'Qualified':
        return 'text-[#0176D3] font-semibold';
      case 'Contacted':
        return 'text-[#032D60] font-medium';
      case 'Unqualified':
        return 'text-[#BA0517] font-medium';
      default:
        return 'text-[#5C5C5C] font-medium';
    }
  };

  const getScoreTone = (score: number) => {
    if (score >= 80) return { bar: 'bg-[#2E844A]', text: 'text-[#2E844A]' };
    if (score >= 55) return { bar: 'bg-[#0176D3]', text: 'text-[#0176D3]' };
    return { bar: 'bg-[#BA0517]', text: 'text-[#BA0517]' };
  };

  return (
    <div className="space-y-4">
      {/* Object Header */}
      <div className="bg-white border border-[#DDDBDA] rounded-md px-5 py-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <div className="text-[11px] font-semibold text-[#5C5C5C]">Sales Cloud · Leads</div>
          <h1 className="text-lg font-bold text-[#032D60] tracking-tight">
            Lead Management ({filteredLeads.length})
          </h1>
        </div>
        <button
          type="button"
          onClick={() => {
            setEditingLead(null);
            setLeadModalOpen(true);
          }}
          className="px-4 py-2 text-xs font-semibold text-white bg-[#0176D3] hover:bg-[#014486] rounded inline-flex items-center gap-1.5 whitespace-nowrap self-start sm:self-auto transition-colors"
        >
          <Plus className="w-3.5 h-3.5" />
          New Lead
        </button>
      </div>

      {/* Filter Toolbar */}
      <div className="bg-white border border-[#DDDBDA] rounded-md p-3.5 flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[220px]">
          <Search className="w-4 h-4 text-[#706E6B] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Filter leads by name, company, email, or city..."
            className="w-full h-9 pl-9 pr-3 text-xs bg-[#F9F9FA] border border-[#C9C7C5] rounded focus:bg-white focus:border-[#0176D3] focus:outline-none"
          />
        </div>

        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value as LeadStatus | 'All')}
          aria-label="Filter by Lead Status"
          className="h-9 px-2.5 text-xs bg-white border border-[#C9C7C5] rounded focus:border-[#0176D3] focus:outline-none"
        >
          <option value="All">All Statuses</option>
          {LEAD_STATUSES.map((st) => (
            <option key={st} value={st}>
              {st}
            </option>
          ))}
        </select>

        <select
          value={sourceFilter}
          onChange={(e) => setSourceFilter(e.target.value as LeadSource | 'All')}
          aria-label="Filter by Lead Source"
          className="h-9 px-2.5 text-xs bg-white border border-[#C9C7C5] rounded focus:border-[#0176D3] focus:outline-none"
        >
          <option value="All">All Sources</option>
          {LEAD_SOURCES.map((src) => (
            <option key={src} value={src}>
              {src}
            </option>
          ))}
        </select>

        <select
          value={ownerFilter}
          onChange={(e) => setOwnerFilter(e.target.value as SalesRep | 'All')}
          aria-label="Filter by Sales Rep"
          className="h-9 px-2.5 text-xs bg-white border border-[#C9C7C5] rounded focus:border-[#0176D3] focus:outline-none"
        >
          <option value="All">All Sales Reps</option>
          {SALES_REPS.map((rep) => (
            <option key={rep} value={rep}>
              {rep}
            </option>
          ))}
        </select>

        {(search || statusFilter !== 'All' || sourceFilter !== 'All' || ownerFilter !== 'All') && (
          <button
            type="button"
            onClick={() => {
              setSearch('');
              setStatusFilter('All');
              setSourceFilter('All');
              setOwnerFilter('All');
            }}
            className="text-xs font-semibold text-[#0176D3] hover:underline whitespace-nowrap"
          >
            Clear Filters
          </button>
        )}
      </div>

      {/* Leads Data Table */}
      <div className="bg-white border border-[#DDDBDA] rounded-md overflow-hidden">
        {filteredLeads.length === 0 ? (
          <div className="p-10 text-center">
            <p className="text-sm font-semibold text-[#032D60]">No leads match your current filters</p>
            <p className="text-xs text-[#5C5C5C] mt-1">
              Adjust your search criteria or create a new enterprise lead.
            </p>
            <button
              type="button"
              onClick={() => {
                setEditingLead(null);
                setLeadModalOpen(true);
              }}
              className="mt-4 px-4 py-2 text-xs font-semibold text-white bg-[#0176D3] hover:bg-[#014486] rounded"
            >
              + New Lead
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-[#FAF9F8] border-b border-[#DDDBDA] text-[11px] font-semibold text-[#5C5C5C]">
                  <th className="py-2.5 px-4">Lead Name</th>
                  <th className="py-2.5 px-3">Company</th>
                  <th className="py-2.5 px-3">Status</th>
                  <th className="py-2.5 px-3">Source</th>
                  <th className="py-2.5 px-3">Lead Score</th>
                  <th className="py-2.5 px-3">Sales Rep</th>
                  <th className="py-2.5 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#ECEBEA] text-xs">
                {filteredLeads.map((lead) => {
                  const tone = getScoreTone(lead.score);
                  const isConverted = lead.status === 'Converted';
                  return (
                    <tr
                      key={lead.id}
                      onClick={() => setActiveLeadId(lead.id)}
                      className={`cursor-pointer transition-colors ${
                        activeLeadId === lead.id ? 'bg-[#EEF6FD]' : 'hover:bg-[#F3F8FE]'
                      }`}
                    >
                      <td className="py-2.5 px-4">
                        <div className="font-semibold text-[#0176D3]">
                          {lead.firstName} {lead.lastName}
                        </div>
                        <div className="text-[11px] text-[#5C5C5C]">{lead.email}</div>
                      </td>
                      <td className="py-2.5 px-3">
                        <div className="font-medium text-[#181818]">{lead.company}</div>
                        <div className="text-[11px] text-[#5C5C5C]">
                          {lead.industry} · {lead.city}
                        </div>
                      </td>
                      <td className={`py-2.5 px-3 whitespace-nowrap ${getStatusTextClass(lead.status)}`}>
                        {lead.status}
                      </td>
                      <td className="py-2.5 px-3 text-[#3E3E3C] whitespace-nowrap">{lead.source}</td>
                      <td className="py-2.5 px-3 whitespace-nowrap">
                        <div className="flex items-center gap-2">
                          <span className={`font-mono-num font-bold w-7 ${tone.text}`}>
                            {lead.score}
                          </span>
                          <div className="w-16 h-1.5 bg-[#ECEBEA] rounded-full overflow-hidden">
                            <div
                              className={`h-full ${tone.bar}`}
                              style={{ width: `${Math.min(100, Math.max(0, lead.score))}%` }}
                            />
                          </div>
                        </div>
                      </td>
                      <td className="py-2.5 px-3 text-[#3E3E3C] whitespace-nowrap">{lead.owner}</td>
                      <td
                        className="py-2.5 px-4 text-right whitespace-nowrap"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            disabled={isConverted}
                            title={
                              isConverted
                                ? 'This lead has already been converted'
                                : 'Convert lead into Account, Contact & Opportunity'
                            }
                            onClick={() => setConvertModalLead(lead)}
                            className={`px-2.5 py-1 text-[11px] font-semibold rounded border transition-colors ${
                              isConverted
                                ? 'border-[#DDDBDA] text-[#969492] bg-[#F3F3F3] cursor-not-allowed'
                                : 'border-[#0176D3] text-[#0176D3] bg-white hover:bg-[#0176D3] hover:text-white'
                            }`}
                          >
                            {isConverted ? 'Converted' : 'Convert'}
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setEditingLead(lead);
                              setLeadModalOpen(true);
                            }}
                            className="p-1.5 text-[#5C5C5C] hover:text-[#0176D3] hover:bg-[#F3F8FE] rounded"
                            title="Edit Lead"
                            aria-label={`Edit ${lead.firstName} ${lead.lastName}`}
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeletingLead(lead)}
                            className="p-1.5 text-[#5C5C5C] hover:text-[#BA0517] hover:bg-[#FEF1EE] rounded"
                            title="Delete Lead"
                            aria-label={`Delete ${lead.firstName} ${lead.lastName}`}
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Lead Detail Drawer */}
      {activeLead && (
        <div className="fixed inset-0 z-40 flex justify-end bg-black/35">
          <div className="bg-[#F3F3F3] w-full max-w-2xl h-full shadow-2xl border-l border-[#DDDBDA] flex flex-col overflow-hidden">
            {/* Drawer Header */}
            <div className="bg-[#032D60] text-white px-6 py-4 flex items-start justify-between gap-4 shrink-0">
              <div className="min-w-0">
                <div className="text-[11px] text-[#B0D5F5] font-medium">Lead Record</div>
                <h2 className="text-lg font-bold truncate">
                  {activeLead.firstName} {activeLead.lastName}
                </h2>
                <div className="text-xs text-white/80 mt-0.5">
                  {activeLead.title} · {activeLead.company}
                </div>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  disabled={activeLead.status === 'Converted'}
                  title={
                    activeLead.status === 'Converted'
                      ? 'Lead is already converted'
                      : 'Convert Lead into Account, Contact, and Opportunity'
                  }
                  onClick={() => setConvertModalLead(activeLead)}
                  className={`px-3 py-1.5 text-xs font-semibold rounded inline-flex items-center gap-1.5 whitespace-nowrap transition-colors ${
                    activeLead.status === 'Converted'
                      ? 'bg-white/15 text-white/50 cursor-not-allowed'
                      : 'bg-[#0176D3] hover:bg-[#0B5CAB] text-white'
                  }`}
                >
                  <ArrowRightLeft className="w-3.5 h-3.5" />
                  <span>{activeLead.status === 'Converted' ? 'Already Converted' : 'Convert Lead'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setEditingLead(activeLead);
                    setLeadModalOpen(true);
                  }}
                  className="px-3 py-1.5 text-xs font-semibold bg-white/10 hover:bg-white/20 text-white rounded"
                >
                  Edit
                </button>
                <button
                  type="button"
                  onClick={() => setActiveLeadId(null)}
                  className="p-1.5 text-white/80 hover:text-white rounded"
                  aria-label="Close lead detail panel"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Drawer Content */}
            <div className="flex-1 overflow-y-auto p-5 space-y-4">
              {/* Salesforce Lightning Chevron Path */}
              {activeLead.status === 'Unqualified' ? (
                <div className="bg-white border border-[#DDDBDA] rounded-md p-3.5 flex items-center justify-between gap-3">
                  <div className="text-xs text-[#BA0517] font-semibold">
                    Status: Unqualified — Outside current B2B enterprise criteria.
                  </div>
                  <button
                    type="button"
                    onClick={() => updateLead(activeLead.id, { status: 'New' })}
                    className="px-3 py-1.5 text-xs font-semibold text-[#0176D3] border border-[#0176D3] rounded hover:bg-[#F3F8FE]"
                  >
                    Reopen Lead
                  </button>
                </div>
              ) : (
                <LightningPath
                  stages={LEAD_PATH_STAGES}
                  currentStage={activeLead.status as (typeof LEAD_PATH_STAGES)[number]}
                  onSelectStage={handlePathStageSelect}
                  actionLabel="Mark Status as Current"
                  disabledStages={activeLead.status === 'Converted' ? LEAD_PATH_STAGES : []}
                />
              )}

              {/* Converted Banner */}
              {activeLead.status === 'Converted' && (
                <div className="bg-[#ECF7EF] border border-[#2E844A]/35 rounded-md p-3.5 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2 text-xs text-[#1E5B32] font-medium">
                    <CheckCircle2 className="w-4 h-4 shrink-0 text-[#2E844A]" />
                    <span>
                      This lead has been converted. Further conversion is disabled to prevent duplicate records.
                    </span>
                  </div>
                  {activeLead.convertedOpportunityId && (
                    <button
                      type="button"
                      onClick={() => {
                        const oppId = activeLead.convertedOpportunityId!;
                        setActiveLeadId(null);
                        navigateToRecord('opportunities', oppId);
                      }}
                      className="text-xs font-semibold text-[#0176D3] hover:underline inline-flex items-center gap-1 whitespace-nowrap shrink-0"
                    >
                      Open Opportunity
                      <ExternalLink className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              )}

              {/* Lead Details Card */}
              <div className="bg-white border border-[#DDDBDA] rounded-md p-5">
                <h3 className="text-xs font-bold text-[#032D60] pb-3 border-b border-[#ECEBEA]">
                  Lead Information
                </h3>
                <div className="grid grid-cols-2 gap-4 pt-3.5 text-xs">
                  <div>
                    <div className="text-[#5C5C5C]">Company</div>
                    <div className="mt-0.5 font-semibold text-[#181818] flex items-center gap-1.5">
                      <Building2 className="w-3.5 h-3.5 text-[#706E6B]" />
                      {activeLead.company}
                    </div>
                  </div>
                  <div>
                    <div className="text-[#5C5C5C]">Industry & City</div>
                    <div className="mt-0.5 font-semibold text-[#181818] flex items-center gap-1.5">
                      <MapPin className="w-3.5 h-3.5 text-[#706E6B]" />
                      {activeLead.industry} · {activeLead.city}
                    </div>
                  </div>
                  <div>
                    <div className="text-[#5C5C5C]">Email</div>
                    <div className="mt-0.5 font-medium text-[#0176D3] flex items-center gap-1.5">
                      <Mail className="w-3.5 h-3.5 text-[#706E6B]" />
                      {activeLead.email}
                    </div>
                  </div>
                  <div>
                    <div className="text-[#5C5C5C]">Phone</div>
                    <div className="mt-0.5 font-medium text-[#181818] flex items-center gap-1.5">
                      <Phone className="w-3.5 h-3.5 text-[#706E6B]" />
                      {activeLead.phone || '—'}
                    </div>
                  </div>
                  <div>
                    <div className="text-[#5C5C5C]">Lead Source</div>
                    <div className="mt-0.5 font-semibold text-[#181818]">{activeLead.source}</div>
                  </div>
                  <div>
                    <div className="text-[#5C5C5C]">Lead Score</div>
                    <div className="mt-0.5 font-mono-num font-bold text-[#032D60]">
                      {activeLead.score} / 100
                    </div>
                  </div>
                  <div>
                    <div className="text-[#5C5C5C]">Assigned Sales Rep</div>
                    <div className="mt-0.5 font-semibold text-[#181818]">{activeLead.owner}</div>
                  </div>
                  <div>
                    <div className="text-[#5C5C5C]">Created Date</div>
                    <div className="mt-0.5 font-medium text-[#181818]">
                      {formatDisplayDate(activeLead.createdAt)}
                    </div>
                  </div>
                </div>

                {activeLead.notes && (
                  <div className="mt-4 pt-3.5 border-t border-[#ECEBEA]">
                    <div className="text-xs text-[#5C5C5C] mb-1">Qualification Notes</div>
                    <p className="text-xs text-[#181818] leading-relaxed">{activeLead.notes}</p>
                  </div>
                )}
              </div>

              {/* Linked Activities */}
              <div className="bg-white border border-[#DDDBDA] rounded-md overflow-hidden">
                <div className="px-5 py-3 border-b border-[#ECEBEA] flex items-center justify-between">
                  <h3 className="text-xs font-bold text-[#032D60]">
                    Linked Activities ({activeLeadActivities.length})
                  </h3>
                  <button
                    type="button"
                    onClick={() => setActivityModalOpen(true)}
                    className="px-2.5 py-1 text-xs font-semibold text-[#0176D3] border border-[#C9C7C5] rounded hover:bg-[#F3F8FE]"
                  >
                    + Log Activity
                  </button>
                </div>
                {activeLeadActivities.length === 0 ? (
                  <div className="p-5 text-xs text-[#5C5C5C] text-center">
                    No activities logged for this lead yet.
                  </div>
                ) : (
                  <ul className="divide-y divide-[#ECEBEA]">
                    {activeLeadActivities.map((act) => (
                      <li key={act.id} className="px-5 py-3 text-xs flex items-start justify-between gap-3">
                        <div>
                          <div className="font-semibold text-[#181818]">{act.subject}</div>
                          <div className="text-[11px] text-[#5C5C5C] mt-0.5 flex items-center gap-1.5">
                            <span>{act.type}</span>
                            <span>·</span>
                            <Calendar className="w-3 h-3" />
                            <span>{formatDisplayDate(act.dueDate)}</span>
                            <span>·</span>
                            <span>{act.owner}</span>
                          </div>
                        </div>
                        <span
                          className={`text-[11px] font-semibold ${
                            act.status === 'Completed' ? 'text-[#2E844A]' : 'text-[#0176D3]'
                          }`}
                        >
                          {act.status}
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Modals */}
      <LeadModal
        open={leadModalOpen}
        editingLead={editingLead}
        onClose={() => setLeadModalOpen(false)}
        onSaved={(saved) => {
          if (activeLeadId === saved.id) setActiveLeadId(saved.id);
        }}
      />

      <ConvertLeadModal
        open={Boolean(convertModalLead)}
        lead={convertModalLead}
        onClose={() => setConvertModalLead(null)}
      />

      <ActivityModal
        open={activityModalOpen}
        defaultRelatedType="lead"
        defaultRelatedId={activeLead?.id}
        onClose={() => setActivityModalOpen(false)}
      />

      <ConfirmDialog
        open={Boolean(deletingLead)}
        title="Delete Lead"
        description={
          deletingLead
            ? `Are you sure you want to delete ${deletingLead.firstName} ${deletingLead.lastName} (${deletingLead.company})? Linked lead activities will also be removed.`
            : ''
        }
        confirmLabel="Delete Lead"
        onCancel={() => setDeletingLead(null)}
        onConfirm={() => {
          if (deletingLead) {
            if (activeLeadId === deletingLead.id) setActiveLeadId(null);
            deleteLead(deletingLead.id);
            setDeletingLead(null);
          }
        }}
      />
    </div>
  );
};
