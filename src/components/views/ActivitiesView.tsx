import React, { useState, useMemo } from 'react';
import {
  Search,
  Plus,
  Check,
  AlertCircle,
  Edit3,
  Trash2,
  ArrowUpRight,
} from 'lucide-react';
import { useCrm } from '../../context/CrmContext';
import {
  ACTIVITY_TYPES,
  Activity,
  ActivityType,
  SALES_REPS,
  SalesRep,
} from '../../types/crm';
import { formatDisplayDate, isTaskOverdue } from '../../utils/formatters';
import { ActivityModal } from '../modals/ActivityModal';
import { ConfirmDialog } from '../common/ConfirmDialog';

export const ActivitiesView: React.FC = () => {
  const { data, toggleActivityStatus, deleteActivity, navigateToRecord } = useCrm();

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'All' | 'Open' | 'Completed' | 'Overdue'>('All');
  const [typeFilter, setTypeFilter] = useState<ActivityType | 'All'>('All');
  const [ownerFilter, setOwnerFilter] = useState<SalesRep | 'All'>('All');

  const [modalOpen, setModalOpen] = useState(false);
  const [editingActivity, setEditingActivity] = useState<Activity | null>(null);
  const [deletingActivity, setDeletingActivity] = useState<Activity | null>(null);

  const summary = useMemo(() => {
    const openCount = data.activities.filter((a) => a.status === 'Open').length;
    const overdueCount = data.activities.filter((a) => isTaskOverdue(a.dueDate, a.status)).length;
    const completedCount = data.activities.filter((a) => a.status === 'Completed').length;
    return { total: data.activities.length, openCount, overdueCount, completedCount };
  }, [data.activities]);

  const getRelatedRecordInfo = (activity: Activity) => {
    if (activity.relatedType === 'lead') {
      const lead = data.leads.find((l) => l.id === activity.relatedId);
      return {
        label: lead ? `${lead.firstName} ${lead.lastName} (${lead.company})` : 'Lead',
        typeLabel: 'Lead',
        tab: 'leads' as const,
      };
    }
    const opp = data.opportunities.find((o) => o.id === activity.relatedId);
    return {
      label: opp ? opp.name : 'Opportunity',
      typeLabel: 'Opportunity',
      tab: 'opportunities' as const,
    };
  };

  const filteredActivities = useMemo(() => {
    const q = search.trim().toLowerCase();
    return [...data.activities]
      .filter((act) => {
        const overdue = isTaskOverdue(act.dueDate, act.status);
        if (statusFilter === 'Open' && act.status !== 'Open') return false;
        if (statusFilter === 'Completed' && act.status !== 'Completed') return false;
        if (statusFilter === 'Overdue' && !overdue) return false;
        if (typeFilter !== 'All' && act.type !== typeFilter) return false;
        if (ownerFilter !== 'All' && act.owner !== ownerFilter) return false;
        if (!q) return true;
        const related = getRelatedRecordInfo(act);
        return (
          act.subject.toLowerCase().includes(q) ||
          act.notes.toLowerCase().includes(q) ||
          act.owner.toLowerCase().includes(q) ||
          related.label.toLowerCase().includes(q)
        );
      })
      .sort((a, b) => {
        if (a.status !== b.status) return a.status === 'Open' ? -1 : 1;
        return a.dueDate.localeCompare(b.dueDate);
      });
  }, [data.activities, data.leads, data.opportunities, search, statusFilter, typeFilter, ownerFilter]);

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="bg-white border border-[#DDDBDA] rounded-md px-5 py-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <div className="text-[11px] font-semibold text-[#5C5C5C]">Sales Cloud · Activities</div>
          <h1 className="text-lg font-bold text-[#032D60] tracking-tight">
            Activity &amp; Task Logger ({summary.total})
          </h1>
          <div className="mt-0.5 text-xs text-[#5C5C5C] flex flex-wrap items-center gap-2">
            <span>
              Open: <strong className="font-mono-num text-[#032D60]">{summary.openCount}</strong>
            </span>
            <span aria-hidden="true">·</span>
            <span className={summary.overdueCount > 0 ? 'text-[#BA0517] font-semibold' : ''}>
              Overdue: <strong className="font-mono-num">{summary.overdueCount}</strong>
            </span>
            <span aria-hidden="true">·</span>
            <span>
              Completed:{' '}
              <strong className="font-mono-num text-[#2E844A]">{summary.completedCount}</strong>
            </span>
          </div>
        </div>
        <button
          type="button"
          onClick={() => {
            setEditingActivity(null);
            setModalOpen(true);
          }}
          className="px-4 py-2 text-xs font-semibold text-white bg-[#0176D3] hover:bg-[#014486] rounded inline-flex items-center gap-1.5 whitespace-nowrap self-start sm:self-auto transition-colors"
        >
          <Plus className="w-3.5 h-3.5" />
          Log Activity / Task
        </button>
      </div>

      {/* Filters Toolbar */}
      <div className="bg-white border border-[#DDDBDA] rounded-md p-3.5 flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[220px]">
          <Search className="w-4 h-4 text-[#706E6B] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search tasks by subject, related record, or notes..."
            className="w-full h-9 pl-9 pr-3 text-xs bg-[#F9F9FA] border border-[#C9C7C5] rounded focus:bg-white focus:border-[#0176D3] focus:outline-none"
          />
        </div>

        {/* Status Segmented Filter */}
        <div className="inline-flex items-center p-1 bg-[#F3F3F3] border border-[#DDDBDA] rounded">
          {(['All', 'Open', 'Overdue', 'Completed'] as const).map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setStatusFilter(st)}
              className={`px-2.5 py-1 text-xs font-semibold rounded whitespace-nowrap transition-colors ${
                statusFilter === st
                  ? st === 'Overdue'
                    ? 'bg-[#BA0517] text-white'
                    : 'bg-white text-[#0176D3] shadow-xs'
                  : 'text-[#5C5C5C] hover:text-[#181818]'
              }`}
            >
              {st}
            </button>
          ))}
        </div>

        <select
          value={typeFilter}
          onChange={(e) => setTypeFilter(e.target.value as ActivityType | 'All')}
          aria-label="Filter by Activity Type"
          className="h-9 px-2.5 text-xs bg-white border border-[#C9C7C5] rounded focus:border-[#0176D3] focus:outline-none"
        >
          <option value="All">All Types</option>
          {ACTIVITY_TYPES.map((t) => (
            <option key={t} value={t}>
              {t}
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
      </div>

      {/* Activities Table */}
      <div className="bg-white border border-[#DDDBDA] rounded-md overflow-hidden">
        {filteredActivities.length === 0 ? (
          <div className="p-10 text-center">
            <p className="text-sm font-semibold text-[#032D60]">No activities found</p>
            <p className="text-xs text-[#5C5C5C] mt-1">
              Log a call, meeting, email, or follow-up linked to any Lead or Opportunity.
            </p>
            <button
              type="button"
              onClick={() => {
                setEditingActivity(null);
                setModalOpen(true);
              }}
              className="mt-4 px-4 py-2 text-xs font-semibold text-white bg-[#0176D3] hover:bg-[#014486] rounded"
            >
              + Log Activity
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-[#FAF9F8] border-b border-[#DDDBDA] text-[11px] font-semibold text-[#5C5C5C]">
                  <th className="py-2.5 pl-4 pr-2 w-10">Done</th>
                  <th className="py-2.5 px-3">Subject &amp; Notes</th>
                  <th className="py-2.5 px-3">Type</th>
                  <th className="py-2.5 px-3">Related Record</th>
                  <th className="py-2.5 px-3">Due Date</th>
                  <th className="py-2.5 px-3">Priority</th>
                  <th className="py-2.5 px-3">Owner</th>
                  <th className="py-2.5 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#ECEBEA] text-xs">
                {filteredActivities.map((act) => {
                  const overdue = isTaskOverdue(act.dueDate, act.status);
                  const completed = act.status === 'Completed';
                  const related = getRelatedRecordInfo(act);

                  return (
                    <tr
                      key={act.id}
                      className={`transition-colors ${
                        overdue
                          ? 'bg-[#FEF1EE] hover:bg-[#FCE5E0]'
                          : completed
                          ? 'bg-[#FAF9F8]/60 hover:bg-[#FAF9F8]'
                          : 'hover:bg-[#F3F8FE]'
                      }`}
                    >
                      <td className="py-3 pl-4 pr-2 align-top">
                        <button
                          type="button"
                          onClick={() => toggleActivityStatus(act.id)}
                          aria-label={
                            completed
                              ? `Mark "${act.subject}" as Open`
                              : `Mark "${act.subject}" as Completed`
                          }
                          className={`mt-0.5 w-4 h-4 rounded border flex items-center justify-center transition-colors ${
                            completed
                              ? 'bg-[#2E844A] border-[#2E844A] text-white'
                              : overdue
                              ? 'bg-white border-[#BA0517] hover:bg-[#FEF1EE]'
                              : 'bg-white border-[#969492] hover:border-[#0176D3]'
                          }`}
                        >
                          {completed && <Check className="w-3 h-3 stroke-[3]" />}
                        </button>
                      </td>

                      <td className="py-3 px-3 align-top max-w-md">
                        <div
                          className={`font-semibold leading-snug ${
                            completed
                              ? 'line-through text-[#706E6B]'
                              : overdue
                              ? 'text-[#8E030F]'
                              : 'text-[#181818]'
                          }`}
                        >
                          {act.subject}
                        </div>
                        {act.notes && (
                          <div className="mt-0.5 text-[11px] text-[#5C5C5C] line-clamp-2">
                            {act.notes}
                          </div>
                        )}
                      </td>

                      <td className="py-3 px-3 align-top whitespace-nowrap font-medium text-[#3E3E3C]">
                        {act.type}
                      </td>

                      <td className="py-3 px-3 align-top">
                        <button
                          type="button"
                          onClick={() => navigateToRecord(related.tab, act.relatedId)}
                          className="text-left text-[#0176D3] hover:underline font-medium inline-flex items-center gap-1"
                        >
                          <span className="truncate max-w-[200px]">{related.label}</span>
                          <ArrowUpRight className="w-3 h-3 shrink-0" />
                        </button>
                        <div className="text-[11px] text-[#5C5C5C]">{related.typeLabel}</div>
                      </td>

                      <td className="py-3 px-3 align-top whitespace-nowrap">
                        <div
                          className={`font-medium ${
                            overdue
                              ? 'text-[#BA0517] font-bold inline-flex items-center gap-1'
                              : completed
                              ? 'text-[#706E6B]'
                              : 'text-[#181818]'
                          }`}
                        >
                          {overdue && <AlertCircle className="w-3.5 h-3.5 shrink-0" />}
                          <span>{formatDisplayDate(act.dueDate)}</span>
                        </div>
                        {overdue && (
                          <div className="text-[10px] font-bold text-[#BA0517] mt-0.5">
                            Overdue · Action Required
                          </div>
                        )}
                      </td>

                      <td className="py-3 px-3 align-top whitespace-nowrap">
                        <span
                          className={`font-semibold ${
                            act.priority === 'High'
                              ? 'text-[#BA0517]'
                              : act.priority === 'Medium'
                              ? 'text-[#032D60]'
                              : 'text-[#5C5C5C]'
                          }`}
                        >
                          {act.priority}
                        </span>
                      </td>

                      <td className="py-3 px-3 align-top whitespace-nowrap text-[#3E3E3C]">
                        {act.owner}
                      </td>

                      <td className="py-3 px-4 align-top text-right whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => {
                            setEditingActivity(act);
                            setModalOpen(true);
                          }}
                          className="p-1.5 text-[#5C5C5C] hover:text-[#0176D3] rounded"
                          aria-label={`Edit ${act.subject}`}
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeletingActivity(act)}
                          className="p-1.5 text-[#5C5C5C] hover:text-[#BA0517] rounded ml-1"
                          aria-label={`Delete ${act.subject}`}
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Modals */}
      <ActivityModal
        open={modalOpen}
        editingActivity={editingActivity}
        onClose={() => setModalOpen(false)}
      />

      <ConfirmDialog
        open={Boolean(deletingActivity)}
        title="Delete Activity"
        description={
          deletingActivity ? `Delete activity "${deletingActivity.subject}"?` : ''
        }
        confirmLabel="Delete Activity"
        onCancel={() => setDeletingActivity(null)}
        onConfirm={() => {
          if (deletingActivity) {
            deleteActivity(deletingActivity.id);
            setDeletingActivity(null);
          }
        }}
      />
    </div>
  );
};
