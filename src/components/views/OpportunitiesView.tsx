import React, { useState, useMemo, useEffect } from 'react';
import {
  Search,
  Plus,
  LayoutGrid,
  List,
  ChevronLeft,
  ChevronRight,
  Edit3,
  Trash2,
  X,
  Building2,
  Calendar,
  TrendingUp,
} from 'lucide-react';
import { useCrm } from '../../context/CrmContext';
import {
  OPPORTUNITY_STAGES,
  Opportunity,
  OpportunityStage,
  SALES_REPS,
  STAGE_PROBABILITY,
  SalesRep,
} from '../../types/crm';
import { formatDisplayDate, formatLakhs, formatLakhsShort, getWeightedLakhs } from '../../utils/formatters';
import { LightningPath } from '../common/LightningPath';
import { OpportunityModal } from '../modals/OpportunityModal';
import { ActivityModal } from '../modals/ActivityModal';
import { ConfirmDialog } from '../common/ConfirmDialog';

export const OpportunitiesView: React.FC = () => {
  const {
    data,
    selectedRecord,
    clearSelectedRecord,
    updateOpportunityStage,
    deleteOpportunity,
    navigateToRecord,
  } = useCrm();

  const [viewMode, setViewMode] = useState<'kanban' | 'list'>('kanban');
  const [search, setSearch] = useState('');
  const [ownerFilter, setOwnerFilter] = useState<SalesRep | 'All'>('All');
  const [stageFilter, setStageFilter] = useState<OpportunityStage | 'All'>('All');

  const [activeOppId, setActiveOppId] = useState<string | null>(null);
  const [oppModalOpen, setOppModalOpen] = useState(false);
  const [editingOpp, setEditingOpp] = useState<Opportunity | null>(null);
  const [activityModalOpen, setActivityModalOpen] = useState(false);
  const [deletingOpp, setDeletingOpp] = useState<Opportunity | null>(null);

  useEffect(() => {
    if (selectedRecord?.type === 'opportunities') {
      setActiveOppId(selectedRecord.id);
      clearSelectedRecord();
    }
  }, [selectedRecord, clearSelectedRecord]);

  const activeOpp = useMemo(
    () => data.opportunities.find((o) => o.id === activeOppId) ?? null,
    [data.opportunities, activeOppId]
  );

  const filteredOpps = useMemo(() => {
    const q = search.trim().toLowerCase();
    return data.opportunities.filter((opp) => {
      if (ownerFilter !== 'All' && opp.owner !== ownerFilter) return false;
      if (stageFilter !== 'All' && opp.stage !== stageFilter) return false;
      if (!q) return true;
      const acc = data.accounts.find((a) => a.id === opp.accountId);
      return (
        opp.name.toLowerCase().includes(q) ||
        opp.stage.toLowerCase().includes(q) ||
        opp.owner.toLowerCase().includes(q) ||
        (acc?.name.toLowerCase().includes(q) ?? false)
      );
    });
  }, [data.opportunities, data.accounts, search, ownerFilter, stageFilter]);

  const activeOppActivities = useMemo(() => {
    if (!activeOpp) return [];
    return data.activities
      .filter((a) => a.relatedType === 'opportunity' && a.relatedId === activeOpp.id)
      .sort((a, b) => a.dueDate.localeCompare(b.dueDate));
  }, [data.activities, activeOpp]);

  const summaryTotals = useMemo(() => {
    const open = filteredOpps.filter((o) => o.stage !== 'Closed Won' && o.stage !== 'Closed Lost');
    const totalPipeline = open.reduce((s, o) => s + o.amountLakhs, 0);
    const weighted = open.reduce((s, o) => s + getWeightedLakhs(o), 0);
    return { totalPipeline, weighted, count: filteredOpps.length };
  }, [filteredOpps]);

  const getAccountName = (accountId: string) =>
    data.accounts.find((a) => a.id === accountId)?.name ?? 'Unknown Account';

  const shiftStage = (opp: Opportunity, direction: -1 | 1) => {
    const idx = OPPORTUNITY_STAGES.indexOf(opp.stage);
    const nextIdx = idx + direction;
    if (nextIdx >= 0 && nextIdx < OPPORTUNITY_STAGES.length) {
      updateOpportunityStage(opp.id, OPPORTUNITY_STAGES[nextIdx]);
    }
  };

  const getStageHeaderAccent = (stage: OpportunityStage) => {
    switch (stage) {
      case 'Closed Won':
        return 'border-t-2 border-t-[#2E844A]';
      case 'Closed Lost':
        return 'border-t-2 border-t-[#BA0517]';
      case 'Negotiation':
        return 'border-t-2 border-t-[#032D60]';
      default:
        return 'border-t-2 border-t-[#0176D3]';
    }
  };

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="bg-white border border-[#DDDBDA] rounded-md px-5 py-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <div className="text-[11px] font-semibold text-[#5C5C5C]">Sales Cloud · Opportunities</div>
          <h1 className="text-lg font-bold text-[#032D60] tracking-tight">
            Opportunity Pipeline ({summaryTotals.count})
          </h1>
          <div className="mt-0.5 text-xs text-[#5C5C5C] flex flex-wrap items-center gap-2">
            <span>
              Open Pipeline:{' '}
              <strong className="font-mono-num text-[#032D60]">
                {formatLakhs(summaryTotals.totalPipeline)}
              </strong>
            </span>
            <span aria-hidden="true">·</span>
            <span>
              Weighted Forecast:{' '}
              <strong className="font-mono-num text-[#0176D3]">
                {formatLakhs(summaryTotals.weighted)}
              </strong>
            </span>
          </div>
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          {/* Kanban / List Toggle */}
          <div className="inline-flex items-center p-1 bg-[#F3F3F3] border border-[#DDDBDA] rounded">
            <button
              type="button"
              onClick={() => setViewMode('kanban')}
              className={`px-3 py-1.5 text-xs font-semibold rounded inline-flex items-center gap-1.5 whitespace-nowrap transition-colors ${
                viewMode === 'kanban'
                  ? 'bg-white text-[#0176D3] shadow-xs'
                  : 'text-[#5C5C5C] hover:text-[#181818]'
              }`}
            >
              <LayoutGrid className="w-3.5 h-3.5" />
              Kanban Board
            </button>
            <button
              type="button"
              onClick={() => setViewMode('list')}
              className={`px-3 py-1.5 text-xs font-semibold rounded inline-flex items-center gap-1.5 whitespace-nowrap transition-colors ${
                viewMode === 'list'
                  ? 'bg-white text-[#0176D3] shadow-xs'
                  : 'text-[#5C5C5C] hover:text-[#181818]'
              }`}
            >
              <List className="w-3.5 h-3.5" />
              List View
            </button>
          </div>

          <button
            type="button"
            onClick={() => {
              setEditingOpp(null);
              setOppModalOpen(true);
            }}
            className="px-4 py-2 text-xs font-semibold text-white bg-[#0176D3] hover:bg-[#014486] rounded inline-flex items-center gap-1.5 whitespace-nowrap transition-colors"
          >
            <Plus className="w-3.5 h-3.5" />
            New Opportunity
          </button>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="bg-white border border-[#DDDBDA] rounded-md p-3.5 flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[220px]">
          <Search className="w-4 h-4 text-[#706E6B] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Filter opportunities by deal name, account, or owner..."
            className="w-full h-9 pl-9 pr-3 text-xs bg-[#F9F9FA] border border-[#C9C7C5] rounded focus:bg-white focus:border-[#0176D3] focus:outline-none"
          />
        </div>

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

        {viewMode === 'list' && (
          <select
            value={stageFilter}
            onChange={(e) => setStageFilter(e.target.value as OpportunityStage | 'All')}
            aria-label="Filter by Stage"
            className="h-9 px-2.5 text-xs bg-white border border-[#C9C7C5] rounded focus:border-[#0176D3] focus:outline-none"
          >
            <option value="All">All Stages</option>
            {OPPORTUNITY_STAGES.map((st) => (
              <option key={st} value={st}>
                {st} ({STAGE_PROBABILITY[st]}%)
              </option>
            ))}
          </select>
        )}

        {(search || ownerFilter !== 'All' || stageFilter !== 'All') && (
          <button
            type="button"
            onClick={() => {
              setSearch('');
              setOwnerFilter('All');
              setStageFilter('All');
            }}
            className="text-xs font-semibold text-[#0176D3] hover:underline whitespace-nowrap"
          >
            Clear Filters
          </button>
        )}
      </div>

      {/* KANBAN BOARD VIEW */}
      {viewMode === 'kanban' ? (
        <div className="overflow-x-auto pb-2">
          <div className="grid grid-cols-6 gap-3 min-w-[1260px]">
            {OPPORTUNITY_STAGES.map((stage, stageIdx) => {
              const stageOpps = filteredOpps.filter((o) => o.stage === stage);
              const stageSubtotal = stageOpps.reduce((sum, o) => sum + o.amountLakhs, 0);
              const stageWeighted = stageOpps.reduce((sum, o) => sum + getWeightedLakhs(o), 0);

              return (
                <div
                  key={stage}
                  className={`bg-[#ECEBEA]/70 border border-[#DDDBDA] rounded-md flex flex-col min-h-[500px] ${getStageHeaderAccent(
                    stage
                  )}`}
                >
                  {/* Column Header */}
                  <div className="p-3 bg-white border-b border-[#DDDBDA]">
                    <div className="flex items-center justify-between gap-1">
                      <h2 className="text-xs font-bold text-[#032D60] truncate" title={stage}>
                        {stage}
                      </h2>
                      <span className="text-[11px] font-mono-num text-[#5C5C5C] shrink-0">
                        {STAGE_PROBABILITY[stage]}%
                      </span>
                    </div>
                    <div className="mt-1.5 flex items-baseline justify-between gap-1">
                      <span className="text-sm font-bold font-mono-num text-[#0176D3]">
                        {formatLakhsShort(stageSubtotal)}
                      </span>
                      <span className="text-[11px] text-[#5C5C5C]">
                        {stageOpps.length} {stageOpps.length === 1 ? 'deal' : 'deals'}
                      </span>
                    </div>
                    <div className="mt-0.5 text-[10px] font-mono-num text-[#706E6B]">
                      Wtd: {formatLakhsShort(stageWeighted)}
                    </div>
                  </div>

                  {/* Cards */}
                  <div className="p-2.5 space-y-2.5 flex-1">
                    {stageOpps.length === 0 ? (
                      <div className="py-8 px-2 text-center text-[11px] text-[#706E6B]">
                        No opportunities in {stage}
                      </div>
                    ) : (
                      stageOpps.map((opp) => (
                        <div
                          key={opp.id}
                          onClick={() => setActiveOppId(opp.id)}
                          className="bg-white border border-[#DDDBDA] hover:border-[#0176D3] rounded p-3 shadow-[0_1px_2px_rgba(0,0,0,0.03)] cursor-pointer transition-colors"
                        >
                          <div className="text-xs font-bold text-[#0176D3] leading-snug line-clamp-2">
                            {opp.name}
                          </div>
                          <div className="mt-1 text-[11px] text-[#5C5C5C] truncate">
                            {getAccountName(opp.accountId)}
                          </div>

                          <div className="mt-2.5 flex items-baseline justify-between">
                            <span className="text-xs font-bold font-mono-num text-[#181818]">
                              {formatLakhs(opp.amountLakhs)}
                            </span>
                            <span className="text-[10px] font-mono-num text-[#5C5C5C]">
                              Wtd {formatLakhsShort(getWeightedLakhs(opp))}
                            </span>
                          </div>

                          <div className="mt-1.5 text-[11px] text-[#5C5C5C] flex items-center justify-between">
                            <span className="truncate">{opp.owner}</span>
                            <span className="shrink-0">{formatDisplayDate(opp.closeDate)}</span>
                          </div>

                          {/* Quick Stage Controls */}
                          <div
                            className="mt-2.5 pt-2 border-t border-[#ECEBEA] flex items-center justify-between gap-1"
                            onClick={(e) => e.stopPropagation()}
                          >
                            <button
                              type="button"
                              disabled={stageIdx === 0}
                              onClick={() => shiftStage(opp, -1)}
                              title="Move to previous stage"
                              aria-label="Move to previous stage"
                              className="p-1 rounded border border-[#DDDBDA] text-[#5C5C5C] hover:text-[#0176D3] hover:border-[#0176D3] disabled:opacity-35 disabled:cursor-not-allowed"
                            >
                              <ChevronLeft className="w-3 h-3" />
                            </button>

                            <select
                              value={opp.stage}
                              aria-label={`Change stage for ${opp.name}`}
                              onChange={(e) =>
                                updateOpportunityStage(opp.id, e.target.value as OpportunityStage)
                              }
                              className="flex-1 min-w-0 h-6 px-1 text-[10px] font-medium bg-[#FAF9F8] border border-[#DDDBDA] rounded text-[#3E3E3C] focus:border-[#0176D3] focus:outline-none"
                            >
                              {OPPORTUNITY_STAGES.map((st) => (
                                <option key={st} value={st}>
                                  {st}
                                </option>
                              ))}
                            </select>

                            <button
                              type="button"
                              disabled={stageIdx === OPPORTUNITY_STAGES.length - 1}
                              onClick={() => shiftStage(opp, 1)}
                              title="Advance to next stage"
                              aria-label="Advance to next stage"
                              className="p-1 rounded border border-[#DDDBDA] text-[#5C5C5C] hover:text-[#0176D3] hover:border-[#0176D3] disabled:opacity-35 disabled:cursor-not-allowed"
                            >
                              <ChevronRight className="w-3 h-3" />
                            </button>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      ) : (
        /* LIST VIEW */
        <div className="bg-white border border-[#DDDBDA] rounded-md overflow-hidden">
          {filteredOpps.length === 0 ? (
            <div className="p-10 text-center text-xs text-[#5C5C5C]">
              No opportunities match your filters.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-[#FAF9F8] border-b border-[#DDDBDA] text-[11px] font-semibold text-[#5C5C5C]">
                    <th className="py-2.5 px-4">Opportunity Name</th>
                    <th className="py-2.5 px-3">Account</th>
                    <th className="py-2.5 px-3">Stage</th>
                    <th className="py-2.5 px-3 text-right">Amount</th>
                    <th className="py-2.5 px-3 text-right">Prob.</th>
                    <th className="py-2.5 px-3 text-right">Weighted Value</th>
                    <th className="py-2.5 px-3">Close Date</th>
                    <th className="py-2.5 px-3">Owner</th>
                    <th className="py-2.5 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#ECEBEA] text-xs">
                  {filteredOpps.map((opp) => (
                    <tr
                      key={opp.id}
                      onClick={() => setActiveOppId(opp.id)}
                      className="hover:bg-[#F3F8FE] cursor-pointer transition-colors"
                    >
                      <td className="py-2.5 px-4 font-semibold text-[#0176D3]">{opp.name}</td>
                      <td className="py-2.5 px-3 text-[#181818]">{getAccountName(opp.accountId)}</td>
                      <td className="py-2.5 px-3" onClick={(e) => e.stopPropagation()}>
                        <select
                          value={opp.stage}
                          aria-label={`Stage for ${opp.name}`}
                          onChange={(e) =>
                            updateOpportunityStage(opp.id, e.target.value as OpportunityStage)
                          }
                          className="h-7 px-2 text-xs bg-white border border-[#C9C7C5] rounded focus:border-[#0176D3] focus:outline-none"
                        >
                          {OPPORTUNITY_STAGES.map((st) => (
                            <option key={st} value={st}>
                              {st}
                            </option>
                          ))}
                        </select>
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono-num font-semibold text-[#181818] whitespace-nowrap">
                        {formatLakhs(opp.amountLakhs)}
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono-num text-[#5C5C5C] whitespace-nowrap">
                        {opp.probability}%
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono-num font-semibold text-[#0176D3] whitespace-nowrap">
                        {formatLakhs(getWeightedLakhs(opp))}
                      </td>
                      <td className="py-2.5 px-3 text-[#5C5C5C] whitespace-nowrap">
                        {formatDisplayDate(opp.closeDate)}
                      </td>
                      <td className="py-2.5 px-3 text-[#3E3E3C] whitespace-nowrap">{opp.owner}</td>
                      <td
                        className="py-2.5 px-4 text-right whitespace-nowrap"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <button
                          type="button"
                          onClick={() => {
                            setEditingOpp(opp);
                            setOppModalOpen(true);
                          }}
                          className="p-1.5 text-[#5C5C5C] hover:text-[#0176D3] rounded"
                          aria-label={`Edit ${opp.name}`}
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeletingOpp(opp)}
                          className="p-1.5 text-[#5C5C5C] hover:text-[#BA0517] rounded ml-1"
                          aria-label={`Delete ${opp.name}`}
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
      )}

      {/* Opportunity Detail Drawer with Interactive Lightning Chevron Path */}
      {activeOpp && (
        <div className="fixed inset-0 z-40 flex justify-end bg-black/35">
          <div className="bg-[#F3F3F3] w-full max-w-3xl h-full shadow-2xl border-l border-[#DDDBDA] flex flex-col overflow-hidden">
            {/* Drawer Header */}
            <div className="bg-[#032D60] text-white px-6 py-4 flex items-start justify-between gap-4 shrink-0">
              <div className="min-w-0">
                <div className="text-[11px] text-[#B0D5F5] font-medium">Opportunity Record</div>
                <h2 className="text-lg font-bold leading-snug">{activeOpp.name}</h2>
                <button
                  type="button"
                  onClick={() => {
                    const accId = activeOpp.accountId;
                    setActiveOppId(null);
                    navigateToRecord('accounts', accId);
                  }}
                  className="mt-0.5 text-xs text-[#7CC4FA] hover:underline inline-flex items-center gap-1"
                >
                  <Building2 className="w-3.5 h-3.5" />
                  {getAccountName(activeOpp.accountId)}
                </button>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    setEditingOpp(activeOpp);
                    setOppModalOpen(true);
                  }}
                  className="px-3 py-1.5 text-xs font-semibold bg-white/10 hover:bg-white/20 text-white rounded"
                >
                  Edit
                </button>
                <button
                  type="button"
                  onClick={() => setDeletingOpp(activeOpp)}
                  className="p-1.5 bg-white/10 hover:bg-[#BA0517] text-white rounded"
                  aria-label="Delete opportunity"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setActiveOppId(null)}
                  className="p-1.5 text-white/80 hover:text-white rounded"
                  aria-label="Close opportunity detail panel"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Drawer Body */}
            <div className="flex-1 overflow-y-auto p-5 space-y-4">
              {/* Interactive 6-Stage Chevron Path */}
              <LightningPath
                stages={OPPORTUNITY_STAGES}
                currentStage={activeOpp.stage}
                onSelectStage={(nextStage) => updateOpportunityStage(activeOpp.id, nextStage)}
                actionLabel="Mark Stage as Current"
                isClosedLost={activeOpp.stage === 'Closed Lost'}
              />

              {/* Highlight KPI Strip */}
              <div className="grid grid-cols-2 sm:grid-cols-4 bg-white border border-[#DDDBDA] rounded-md divide-y sm:divide-y-0 sm:divide-x divide-[#ECEBEA]">
                <div className="p-4">
                  <div className="text-[11px] text-[#5C5C5C]">Deal Amount</div>
                  <div className="mt-1 text-base font-bold font-mono-num text-[#032D60]">
                    {formatLakhs(activeOpp.amountLakhs)}
                  </div>
                </div>
                <div className="p-4">
                  <div className="text-[11px] text-[#5C5C5C]">Win Probability</div>
                  <div className="mt-1 text-base font-bold font-mono-num text-[#181818]">
                    {activeOpp.probability}%
                  </div>
                </div>
                <div className="p-4">
                  <div className="text-[11px] text-[#5C5C5C]">Weighted Forecast</div>
                  <div className="mt-1 text-base font-bold font-mono-num text-[#0176D3] inline-flex items-center gap-1">
                    <TrendingUp className="w-3.5 h-3.5" />
                    {formatLakhs(getWeightedLakhs(activeOpp))}
                  </div>
                </div>
                <div className="p-4">
                  <div className="text-[11px] text-[#5C5C5C]">Expected Close</div>
                  <div className="mt-1 text-sm font-semibold text-[#181818]">
                    {formatDisplayDate(activeOpp.closeDate)}
                  </div>
                </div>
              </div>

              {/* Details Card */}
              <div className="bg-white border border-[#DDDBDA] rounded-md p-5">
                <h3 className="text-xs font-bold text-[#032D60] pb-3 border-b border-[#ECEBEA]">
                  Opportunity Details
                </h3>
                <div className="grid grid-cols-2 gap-4 pt-3.5 text-xs">
                  <div>
                    <div className="text-[#5C5C5C]">Opportunity Owner</div>
                    <div className="mt-0.5 font-semibold text-[#181818]">{activeOpp.owner}</div>
                  </div>
                  <div>
                    <div className="text-[#5C5C5C]">Lead Source</div>
                    <div className="mt-0.5 font-semibold text-[#181818]">{activeOpp.leadSource}</div>
                  </div>
                  <div className="col-span-2">
                    <div className="text-[#5C5C5C]">Next Step</div>
                    <div className="mt-0.5 font-medium text-[#181818]">
                      {activeOpp.nextStep || '—'}
                    </div>
                  </div>
                  <div className="col-span-2">
                    <div className="text-[#5C5C5C]">Description</div>
                    <p className="mt-0.5 text-[#181818] leading-relaxed">
                      {activeOpp.description || 'No description provided.'}
                    </p>
                  </div>
                </div>
              </div>

              {/* Linked Activities */}
              <div className="bg-white border border-[#DDDBDA] rounded-md overflow-hidden">
                <div className="px-5 py-3 border-b border-[#ECEBEA] flex items-center justify-between">
                  <h3 className="text-xs font-bold text-[#032D60]">
                    Linked Activities ({activeOppActivities.length})
                  </h3>
                  <button
                    type="button"
                    onClick={() => setActivityModalOpen(true)}
                    className="px-2.5 py-1 text-xs font-semibold text-[#0176D3] border border-[#C9C7C5] rounded hover:bg-[#F3F8FE]"
                  >
                    + Log Activity
                  </button>
                </div>
                {activeOppActivities.length === 0 ? (
                  <div className="p-5 text-xs text-[#5C5C5C] text-center">
                    No activities logged for this opportunity yet.
                  </div>
                ) : (
                  <ul className="divide-y divide-[#ECEBEA]">
                    {activeOppActivities.map((act) => (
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
      <OpportunityModal
        open={oppModalOpen}
        editingOpportunity={editingOpp}
        onClose={() => setOppModalOpen(false)}
      />

      <ActivityModal
        open={activityModalOpen}
        defaultRelatedType="opportunity"
        defaultRelatedId={activeOpp?.id}
        onClose={() => setActivityModalOpen(false)}
      />

      <ConfirmDialog
        open={Boolean(deletingOpp)}
        title="Delete Opportunity"
        description={
          deletingOpp
            ? `Are you sure you want to delete "${deletingOpp.name}" (${formatLakhs(
                deletingOpp.amountLakhs
              )})?`
            : ''
        }
        confirmLabel="Delete Opportunity"
        onCancel={() => setDeletingOpp(null)}
        onConfirm={() => {
          if (deletingOpp) {
            if (activeOppId === deletingOpp.id) setActiveOppId(null);
            deleteOpportunity(deletingOpp.id);
            setDeletingOpp(null);
          }
        }}
      />
    </div>
  );
};
