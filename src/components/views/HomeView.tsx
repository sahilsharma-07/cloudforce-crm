import React, { useMemo } from 'react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  Cell,
} from 'recharts';
import { ArrowRight, Plus, AlertCircle, Check } from 'lucide-react';
import { useCrm } from '../../context/CrmContext';
import { OPPORTUNITY_STAGES, OpportunityStage, SALES_REPS } from '../../types/crm';
import {
  formatDisplayDate,
  formatLakhs,
  formatLakhsShort,
  formatPercent,
  getWeightedLakhs,
  isTaskDueToday,
  isTaskOverdue,
} from '../../utils/formatters';

interface HomeViewProps {
  onQuickCreate: (entity: 'lead' | 'account' | 'contact' | 'opportunity' | 'activity') => void;
}

const STAGE_COLORS: Record<OpportunityStage, string> = {
  Prospecting: '#5EB4FF',
  Qualification: '#0176D3',
  'Proposal/Quote': '#0B5CAB',
  Negotiation: '#032D60',
  'Closed Won': '#2E844A',
  'Closed Lost': '#969492',
};

export const HomeView: React.FC<HomeViewProps> = ({ onQuickCreate }) => {
  const { data, setActiveTab, navigateToRecord, toggleActivityStatus } = useCrm();

  const metrics = useMemo(() => {
    const openOpps = data.opportunities.filter(
      (o) => o.stage !== 'Closed Won' && o.stage !== 'Closed Lost'
    );
    const wonOpps = data.opportunities.filter((o) => o.stage === 'Closed Won');
    const lostOpps = data.opportunities.filter((o) => o.stage === 'Closed Lost');

    const totalOpenPipeline = openOpps.reduce((sum, o) => sum + o.amountLakhs, 0);
    const weightedForecast = openOpps.reduce((sum, o) => sum + getWeightedLakhs(o), 0);
    const closedWonRevenue = wonOpps.reduce((sum, o) => sum + o.amountLakhs, 0);
    const closedTotal = wonOpps.length + lostOpps.length;
    const winRate = closedTotal > 0 ? (wonOpps.length / closedTotal) * 100 : 0;

    const totalLeads = data.leads.length;
    const convertedLeads = data.leads.filter((l) => l.status === 'Converted').length;
    const conversionRate = totalLeads > 0 ? (convertedLeads / totalLeads) * 100 : 0;

    return {
      totalOpenPipeline,
      openDealsCount: openOpps.length,
      weightedForecast,
      closedWonRevenue,
      wonDealsCount: wonOpps.length,
      winRate,
      totalLeads,
      convertedLeads,
      conversionRate,
    };
  }, [data]);

  const funnelData = useMemo(() => {
    const openStages: OpportunityStage[] = [
      'Prospecting',
      'Qualification',
      'Proposal/Quote',
      'Negotiation',
      'Closed Won',
    ];
    return openStages.map((stage) => {
      const matching = data.opportunities.filter((o) => o.stage === stage);
      const amount = matching.reduce((sum, o) => sum + o.amountLakhs, 0);
      const weighted = matching.reduce((sum, o) => sum + getWeightedLakhs(o), 0);
      return {
        stage,
        count: matching.length,
        amount: Number(amount.toFixed(1)),
        weighted: Number(weighted.toFixed(1)),
        color: STAGE_COLORS[stage],
      };
    });
  }, [data.opportunities]);

  const priorityTasks = useMemo(() => {
    return [...data.activities]
      .filter((a) => a.status === 'Open')
      .sort((a, b) => a.dueDate.localeCompare(b.dueDate))
      .slice(0, 6);
  }, [data.activities]);

  const recentDeals = useMemo(() => {
    return [...data.opportunities]
      .sort((a, b) => b.amountLakhs - a.amountLakhs)
      .slice(0, 6);
  }, [data.opportunities]);

  const repHighlights = useMemo(() => {
    return SALES_REPS.map((rep) => {
      const won = data.opportunities
        .filter((o) => o.owner === rep && o.stage === 'Closed Won')
        .reduce((s, o) => s + o.amountLakhs, 0);
      const open = data.opportunities
        .filter((o) => o.owner === rep && o.stage !== 'Closed Won' && o.stage !== 'Closed Lost')
        .reduce((s, o) => s + o.amountLakhs, 0);
      return { rep, won, open };
    }).sort((a, b) => b.won - a.won);
  }, [data.opportunities]);

  const getRelatedLabel = (relatedType: 'lead' | 'opportunity', relatedId: string) => {
    if (relatedType === 'lead') {
      const lead = data.leads.find((l) => l.id === relatedId);
      return lead ? `${lead.firstName} ${lead.lastName} · ${lead.company}` : 'Lead';
    }
    const opp = data.opportunities.find((o) => o.id === relatedId);
    return opp ? opp.name : 'Opportunity';
  };

  return (
    <div className="space-y-5">
      {/* Executive Header Strip */}
      <div className="bg-white border border-[#DDDBDA] rounded-md px-5 py-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-lg font-bold text-[#032D60] tracking-tight">
            Sales Cloud Executive Home
          </h1>
          <p className="text-xs text-[#5C5C5C] mt-0.5">
            Live B2B pipeline overview across {data.accounts.length} enterprise accounts ·{' '}
            {data.opportunities.length} opportunities · {data.leads.length} leads
          </p>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => onQuickCreate('lead')}
            className="px-3.5 py-2 text-xs font-semibold text-[#0176D3] bg-white border border-[#0176D3] rounded hover:bg-[#F3F8FE] transition-colors whitespace-nowrap"
          >
            + New Lead
          </button>
          <button
            type="button"
            onClick={() => onQuickCreate('opportunity')}
            className="px-3.5 py-2 text-xs font-semibold text-white bg-[#0176D3] hover:bg-[#014486] rounded transition-colors whitespace-nowrap"
          >
            + New Opportunity
          </button>
        </div>
      </div>

      {/* 4 Executive KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-[#DDDBDA] rounded-md p-4">
          <div className="text-xs font-semibold text-[#5C5C5C]">Total Open Pipeline</div>
          <div className="mt-1.5 text-2xl font-bold font-mono-num text-[#032D60]">
            {formatLakhs(metrics.totalOpenPipeline)}
          </div>
          <div className="mt-1.5 text-xs text-[#5C5C5C]">
            {metrics.openDealsCount} active open deals
          </div>
        </div>

        <div className="bg-white border border-[#DDDBDA] rounded-md p-4">
          <div className="text-xs font-semibold text-[#5C5C5C]">Weighted Forecast</div>
          <div className="mt-1.5 text-2xl font-bold font-mono-num text-[#0176D3]">
            {formatLakhs(metrics.weightedForecast)}
          </div>
          <div className="mt-1.5 text-xs text-[#5C5C5C]">
            Probability-adjusted open pipeline
          </div>
        </div>

        <div className="bg-white border border-[#DDDBDA] rounded-md p-4">
          <div className="text-xs font-semibold text-[#5C5C5C]">Closed-Won Revenue</div>
          <div className="mt-1.5 text-2xl font-bold font-mono-num text-[#2E844A]">
            {formatLakhs(metrics.closedWonRevenue)}
          </div>
          <div className="mt-1.5 text-xs text-[#5C5C5C]">
            {metrics.wonDealsCount} deals won · {formatPercent(metrics.winRate)} win rate
          </div>
        </div>

        <div className="bg-white border border-[#DDDBDA] rounded-md p-4">
          <div className="text-xs font-semibold text-[#5C5C5C]">Lead Conversion Rate</div>
          <div className="mt-1.5 text-2xl font-bold font-mono-num text-[#032D60]">
            {formatPercent(metrics.conversionRate)}
          </div>
          <div className="mt-1.5 text-xs text-[#5C5C5C]">
            {metrics.convertedLeads} of {metrics.totalLeads} leads converted
          </div>
        </div>
      </div>

      {/* Main 12-Column Dashboard Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Left 7 Columns: Pipeline Funnel + Recent Deals */}
        <div className="lg:col-span-7 space-y-5">
          {/* Pipeline Funnel Chart */}
          <div className="bg-white border border-[#DDDBDA] rounded-md overflow-hidden">
            <div className="px-5 py-3.5 border-b border-[#ECEBEA] flex items-center justify-between">
              <div>
                <h2 className="text-sm font-bold text-[#032D60]">Sales Pipeline by Stage</h2>
                <p className="text-xs text-[#5C5C5C]">Unweighted deal volume across active stages (₹ Lakhs)</p>
              </div>
              <button
                type="button"
                onClick={() => setActiveTab('reports')}
                className="text-xs font-semibold text-[#0176D3] hover:underline inline-flex items-center gap-1 whitespace-nowrap"
              >
                Full Forecast Report
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="p-4 h-[270px]">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={funnelData}
                  layout="vertical"
                  margin={{ top: 6, right: 28, left: 16, bottom: 6 }}
                >
                  <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#ECEBEA" />
                  <XAxis
                    type="number"
                    tickFormatter={(v) => `₹${v}L`}
                    tick={{ fontSize: 11, fill: '#5C5C5C' }}
                    axisLine={{ stroke: '#DDDBDA' }}
                  />
                  <YAxis
                    type="category"
                    dataKey="stage"
                    width={108}
                    tick={{ fontSize: 12, fill: '#181818', fontWeight: 500 }}
                    axisLine={{ stroke: '#DDDBDA' }}
                  />
                  <Tooltip
                    formatter={(value: number, name: string) => [
                      formatLakhs(value),
                      name === 'amount' ? 'Stage Pipeline' : 'Weighted Forecast',
                    ]}
                    contentStyle={{
                      backgroundColor: '#FFFFFF',
                      borderColor: '#DDDBDA',
                      borderRadius: '6px',
                      fontSize: '12px',
                    }}
                  />
                  <Bar dataKey="amount" radius={[0, 4, 4, 0]} barSize={22}>
                    {funnelData.map((entry) => (
                      <Cell key={entry.stage} fill={entry.color} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Recent Deals Feed */}
          <div className="bg-white border border-[#DDDBDA] rounded-md overflow-hidden">
            <div className="px-5 py-3.5 border-b border-[#ECEBEA] flex items-center justify-between">
              <h2 className="text-sm font-bold text-[#032D60]">Key Deals in Pipeline</h2>
              <button
                type="button"
                onClick={() => setActiveTab('opportunities')}
                className="text-xs font-semibold text-[#0176D3] hover:underline inline-flex items-center gap-1 whitespace-nowrap"
              >
                View Pipeline Board
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-[#FAF9F8] border-b border-[#DDDBDA] text-[11px] font-semibold text-[#5C5C5C]">
                    <th className="py-2.5 px-4">Opportunity</th>
                    <th className="py-2.5 px-3">Stage</th>
                    <th className="py-2.5 px-3">Owner</th>
                    <th className="py-2.5 px-4 text-right">Amount</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#ECEBEA] text-xs">
                  {recentDeals.map((opp) => {
                    const acc = data.accounts.find((a) => a.id === opp.accountId);
                    const stageTone =
                      opp.stage === 'Closed Won'
                        ? 'text-[#2E844A] font-semibold'
                        : opp.stage === 'Closed Lost'
                        ? 'text-[#BA0517] font-semibold'
                        : 'text-[#032D60] font-medium';
                    return (
                      <tr
                        key={opp.id}
                        onClick={() => navigateToRecord('opportunities', opp.id)}
                        className="hover:bg-[#F3F8FE] cursor-pointer transition-colors"
                      >
                        <td className="py-2.5 px-4">
                          <div className="font-semibold text-[#0176D3]">{opp.name}</div>
                          <div className="text-[11px] text-[#5C5C5C]">
                            {acc?.name ?? 'Account'} · Close {formatDisplayDate(opp.closeDate)}
                          </div>
                        </td>
                        <td className={`py-2.5 px-3 whitespace-nowrap ${stageTone}`}>
                          {opp.stage} · {opp.probability}%
                        </td>
                        <td className="py-2.5 px-3 text-[#3E3E3C] whitespace-nowrap">{opp.owner}</td>
                        <td className="py-2.5 px-4 text-right font-mono-num font-semibold text-[#181818] whitespace-nowrap">
                          {formatLakhs(opp.amountLakhs)}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        {/* Right 5 Columns: Today's Open Tasks + Sales Rep Snapshot */}
        <div className="lg:col-span-5 space-y-5">
          {/* Today's & Upcoming Open Tasks */}
          <div className="bg-white border border-[#DDDBDA] rounded-md overflow-hidden">
            <div className="px-5 py-3.5 border-b border-[#ECEBEA] flex items-center justify-between gap-2">
              <div>
                <h2 className="text-sm font-bold text-[#032D60]">Today&apos;s Open Tasks</h2>
                <p className="text-xs text-[#5C5C5C]">Check off completed calls, emails, and meetings</p>
              </div>
              <button
                type="button"
                onClick={() => onQuickCreate('activity')}
                className="px-2.5 py-1.5 text-xs font-semibold text-[#0176D3] border border-[#C9C7C5] rounded hover:bg-[#F3F8FE] inline-flex items-center gap-1 whitespace-nowrap"
              >
                <Plus className="w-3.5 h-3.5" />
                Log Task
              </button>
            </div>

            {priorityTasks.length === 0 ? (
              <div className="p-6 text-center text-xs text-[#5C5C5C]">
                All open tasks are completed. Log a new activity to keep deals moving.
              </div>
            ) : (
              <ul className="divide-y divide-[#ECEBEA]">
                {priorityTasks.map((task) => {
                  const overdue = isTaskOverdue(task.dueDate, task.status);
                  const today = isTaskDueToday(task.dueDate);
                  return (
                    <li
                      key={task.id}
                      className={`px-4 py-3 flex items-start gap-3 transition-colors ${
                        overdue ? 'bg-[#FEF1EE]/70' : 'hover:bg-[#FAF9F8]'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => toggleActivityStatus(task.id)}
                        aria-label={`Mark "${task.subject}" as completed`}
                        className="mt-0.5 w-4 h-4 rounded border border-[#969492] bg-white hover:border-[#0176D3] flex items-center justify-center shrink-0 transition-colors"
                      >
                        {task.status === 'Completed' && <Check className="w-3 h-3 text-[#2E844A]" />}
                      </button>

                      <div className="flex-1 min-w-0">
                        <div className="text-xs font-semibold text-[#181818] leading-snug">
                          {task.subject}
                        </div>
                        <div className="mt-1 text-[11px] text-[#5C5C5C] truncate">
                          {task.type} · {getRelatedLabel(task.relatedType, task.relatedId)}
                        </div>
                        <div className="mt-1 flex items-center gap-2 text-[11px]">
                          <span
                            className={`font-medium ${
                              overdue
                                ? 'text-[#BA0517] font-semibold inline-flex items-center gap-1'
                                : today
                                ? 'text-[#0176D3] font-semibold'
                                : 'text-[#5C5C5C]'
                            }`}
                          >
                            {overdue && <AlertCircle className="w-3 h-3" />}
                            {overdue
                              ? `Overdue · ${formatDisplayDate(task.dueDate)}`
                              : today
                              ? `Due Today · ${formatDisplayDate(task.dueDate)}`
                              : `Due ${formatDisplayDate(task.dueDate)}`}
                          </span>
                          <span aria-hidden="true" className="text-[#C9C7C5]">
                            ·
                          </span>
                          <span className="text-[#5C5C5C]">{task.owner}</span>
                          <span aria-hidden="true" className="text-[#C9C7C5]">
                            ·
                          </span>
                          <span
                            className={
                              task.priority === 'High'
                                ? 'text-[#BA0517] font-semibold'
                                : 'text-[#5C5C5C]'
                            }
                          >
                            {task.priority} Priority
                          </span>
                        </div>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}

            <div className="px-4 py-2.5 bg-[#FAF9F8] border-t border-[#ECEBEA] text-right">
              <button
                type="button"
                onClick={() => setActiveTab('activities')}
                className="text-xs font-semibold text-[#0176D3] hover:underline inline-flex items-center gap-1"
              >
                View All Activities
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {/* Sales Rep Performance Snapshot */}
          <div className="bg-white border border-[#DDDBDA] rounded-md overflow-hidden">
            <div className="px-5 py-3.5 border-b border-[#ECEBEA] flex items-center justify-between">
              <h2 className="text-sm font-bold text-[#032D60]">Sales Rep Snapshot</h2>
              <button
                type="button"
                onClick={() => setActiveTab('reports')}
                className="text-xs font-semibold text-[#0176D3] hover:underline"
              >
                Leaderboard
              </button>
            </div>
            <div className="divide-y divide-[#ECEBEA]">
              {repHighlights.map((item) => (
                <div key={item.rep} className="px-5 py-3 flex items-center justify-between gap-3 text-xs">
                  <div>
                    <div className="font-semibold text-[#181818]">{item.rep}</div>
                    <div className="text-[11px] text-[#5C5C5C]">
                      Open Pipeline: <span className="font-mono-num">{formatLakhsShort(item.open)}</span>
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="font-mono-num font-bold text-[#2E844A]">
                      {formatLakhs(item.won)}
                    </div>
                    <div className="text-[11px] text-[#5C5C5C]">Closed Won</div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
