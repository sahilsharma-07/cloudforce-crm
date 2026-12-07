import React, { useState, useMemo } from 'react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from 'recharts';
import { Download, BarChart3, Users } from 'lucide-react';
import { useCrm } from '../../context/CrmContext';
import {
  INDUSTRIES,
  Industry,
  LEAD_SOURCES,
  LeadSource,
  OPPORTUNITY_STAGES,
  SALES_REPS,
  STAGE_PROBABILITY,
  SalesRep,
} from '../../types/crm';
import {
  exportToCsv,
  formatLakhs,
  formatPercent,
  getWeightedLakhs,
} from '../../utils/formatters';

export const ReportsView: React.FC = () => {
  const { data, addToast } = useCrm();

  const [activeReport, setActiveReport] = useState<'pipeline' | 'conversion'>('pipeline');

  // Report 1 Filters
  const [pipeRepFilter, setPipeRepFilter] = useState<SalesRep | 'All'>('All');
  const [pipeIndustryFilter, setPipeIndustryFilter] = useState<Industry | 'All'>('All');

  // Report 2 Filters
  const [convSourceFilter, setConvSourceFilter] = useState<LeadSource | 'All'>('All');
  const [convRepFilter, setConvRepFilter] = useState<SalesRep | 'All'>('All');

  // =========================================================================
  // REPORT 1: Sales Pipeline & Weighted Revenue Forecast Report
  // =========================================================================
  const report1 = useMemo(() => {
    const accountMap = new Map(data.accounts.map((a) => [a.id, a]));

    const filteredOpps = data.opportunities.filter((opp) => {
      if (pipeRepFilter !== 'All' && opp.owner !== pipeRepFilter) return false;
      if (pipeIndustryFilter !== 'All') {
        const acc = accountMap.get(opp.accountId);
        if (!acc || acc.industry !== pipeIndustryFilter) return false;
      }
      return true;
    });

    const openOpps = filteredOpps.filter(
      (o) => o.stage !== 'Closed Won' && o.stage !== 'Closed Lost'
    );
    const wonOpps = filteredOpps.filter((o) => o.stage === 'Closed Won');
    const lostOpps = filteredOpps.filter((o) => o.stage === 'Closed Lost');

    const totalOpenPipeline = openOpps.reduce((sum, o) => sum + o.amountLakhs, 0);
    const weightedForecast = openOpps.reduce((sum, o) => sum + getWeightedLakhs(o), 0);
    const closedWonRevenue = wonOpps.reduce((sum, o) => sum + o.amountLakhs, 0);
    const closedCount = wonOpps.length + lostOpps.length;
    const winRate = closedCount > 0 ? (wonOpps.length / closedCount) * 100 : 0;
    const avgDealSize =
      filteredOpps.length > 0
        ? filteredOpps.reduce((sum, o) => sum + o.amountLakhs, 0) / filteredOpps.length
        : 0;

    const totalAllAmount = filteredOpps.reduce((sum, o) => sum + o.amountLakhs, 0);

    const stageRows = OPPORTUNITY_STAGES.map((stage) => {
      const deals = filteredOpps.filter((o) => o.stage === stage);
      const unweighted = Number(deals.reduce((s, o) => s + o.amountLakhs, 0).toFixed(1));
      const weighted = Number(deals.reduce((s, o) => s + getWeightedLakhs(o), 0).toFixed(1));
      const sharePct = totalAllAmount > 0 ? (unweighted / totalAllAmount) * 100 : 0;
      return {
        stage,
        probability: STAGE_PROBABILITY[stage],
        dealCount: deals.length,
        unweighted,
        weighted,
        sharePct,
      };
    });

    return {
      filteredOpps,
      totalOpenPipeline,
      weightedForecast,
      closedWonRevenue,
      winRate,
      avgDealSize,
      stageRows,
    };
  }, [data.opportunities, data.accounts, pipeRepFilter, pipeIndustryFilter]);

  const handleExportReport1Csv = () => {
    const headers = [
      'Stage',
      'Probability (%)',
      'Deal Count',
      'Unweighted Pipeline (INR Lakhs)',
      'Weighted Forecast (INR Lakhs)',
      'Share of Total (%)',
    ];
    const rows = report1.stageRows.map((r) => [
      r.stage,
      r.probability,
      r.dealCount,
      r.unweighted.toFixed(1),
      r.weighted.toFixed(1),
      r.sharePct.toFixed(1),
    ]);
    exportToCsv('cloudforce_pipeline_forecast_report.csv', headers, rows);
    addToast({
      type: 'success',
      title: 'CSV exported',
      description: 'Downloaded cloudforce_pipeline_forecast_report.csv',
    });
  };

  // =========================================================================
  // REPORT 2: Lead Conversion & Sales Rep Performance Report
  // =========================================================================
  const report2 = useMemo(() => {
    const filteredLeads = data.leads.filter((lead) => {
      if (convSourceFilter !== 'All' && lead.source !== convSourceFilter) return false;
      if (convRepFilter !== 'All' && lead.owner !== convRepFilter) return false;
      return true;
    });

    const filteredActivities = data.activities.filter((act) => {
      if (convRepFilter !== 'All' && act.owner !== convRepFilter) return false;
      return true;
    });

    const totalLeads = filteredLeads.length;
    const convertedLeads = filteredLeads.filter((l) => l.status === 'Converted').length;
    const conversionRate = totalLeads > 0 ? (convertedLeads / totalLeads) * 100 : 0;
    const completedActivities = filteredActivities.filter((a) => a.status === 'Completed').length;

    const sourceChartData = LEAD_SOURCES.filter(
      (src) => convSourceFilter === 'All' || convSourceFilter === src
    ).map((source) => {
      const matching = filteredLeads.filter((l) => l.source === source);
      const converted = matching.filter((l) => l.status === 'Converted').length;
      return {
        source,
        totalLeads: matching.length,
        convertedLeads: converted,
      };
    });

    const repsToShow =
      convRepFilter === 'All' ? [...SALES_REPS] : [convRepFilter];

    const leaderboard = repsToShow.map((rep) => {
      const repLeads = filteredLeads.filter((l) => l.owner === rep);
      const repConverted = repLeads.filter((l) => l.status === 'Converted').length;
      const repConvPct = repLeads.length > 0 ? (repConverted / repLeads.length) * 100 : 0;

      const repOpps = data.opportunities.filter((o) => {
        if (o.owner !== rep) return false;
        if (convSourceFilter !== 'All' && o.leadSource !== convSourceFilter) return false;
        return true;
      });
      const closedWonRevenue = repOpps
        .filter((o) => o.stage === 'Closed Won')
        .reduce((s, o) => s + o.amountLakhs, 0);
      const openPipeline = repOpps
        .filter((o) => o.stage !== 'Closed Won' && o.stage !== 'Closed Lost')
        .reduce((s, o) => s + o.amountLakhs, 0);

      const completedTasks = data.activities.filter(
        (a) => a.owner === rep && a.status === 'Completed'
      ).length;

      return {
        rep,
        assignedLeads: repLeads.length,
        convertedLeads: repConverted,
        conversionPct: repConvPct,
        closedWonRevenue,
        openPipeline,
        completedTasks,
      };
    }).sort((a, b) => b.closedWonRevenue - a.closedWonRevenue);

    return {
      totalLeads,
      convertedLeads,
      conversionRate,
      completedActivities,
      sourceChartData,
      leaderboard,
    };
  }, [data.leads, data.opportunities, data.activities, convSourceFilter, convRepFilter]);

  const handleExportReport2Csv = () => {
    const headers = [
      'Sales Rep',
      'Assigned Leads',
      'Converted Leads',
      'Conversion Rate (%)',
      'Closed-Won Revenue (INR Lakhs)',
      'Open Pipeline (INR Lakhs)',
      'Completed Tasks',
    ];
    const rows = report2.leaderboard.map((r) => [
      r.rep,
      r.assignedLeads,
      r.convertedLeads,
      r.conversionPct.toFixed(1),
      r.closedWonRevenue.toFixed(1),
      r.openPipeline.toFixed(1),
      r.completedTasks,
    ]);
    exportToCsv('cloudforce_lead_conversion_rep_report.csv', headers, rows);
    addToast({
      type: 'success',
      title: 'CSV exported',
      description: 'Downloaded cloudforce_lead_conversion_rep_report.csv',
    });
  };

  return (
    <div className="space-y-4">
      {/* Reports Header & Switcher */}
      <div className="bg-white border border-[#DDDBDA] rounded-md px-5 py-4 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
        <div>
          <div className="text-[11px] font-semibold text-[#5C5C5C]">Sales Cloud · Analytics</div>
          <h1 className="text-lg font-bold text-[#032D60] tracking-tight">
            Dynamic Business Reports &amp; Dashboards
          </h1>
          <p className="text-xs text-[#5C5C5C] mt-0.5">
            Live metrics automatically recalculate whenever Leads, Opportunities, or Activities change.
          </p>
        </div>

        <div className="inline-flex items-center p-1 bg-[#F3F3F3] border border-[#DDDBDA] rounded self-start lg:self-auto">
          <button
            type="button"
            onClick={() => setActiveReport('pipeline')}
            className={`px-3.5 py-2 text-xs font-semibold rounded inline-flex items-center gap-1.5 whitespace-nowrap transition-colors ${
              activeReport === 'pipeline'
                ? 'bg-[#0176D3] text-white'
                : 'text-[#3E3E3C] hover:text-[#032D60]'
            }`}
          >
            <BarChart3 className="w-3.5 h-3.5" />
            1. Pipeline &amp; Weighted Forecast
          </button>
          <button
            type="button"
            onClick={() => setActiveReport('conversion')}
            className={`px-3.5 py-2 text-xs font-semibold rounded inline-flex items-center gap-1.5 whitespace-nowrap transition-colors ${
              activeReport === 'conversion'
                ? 'bg-[#0176D3] text-white'
                : 'text-[#3E3E3C] hover:text-[#032D60]'
            }`}
          >
            <Users className="w-3.5 h-3.5" />
            2. Lead Conversion &amp; Rep Performance
          </button>
        </div>
      </div>

      {/* ================================================================= */}
      {/* REPORT 1 VIEW                                                     */}
      {/* ================================================================= */}
      {activeReport === 'pipeline' && (
        <div className="space-y-4">
          {/* Report 1 Title & Filter Bar */}
          <div className="bg-white border border-[#DDDBDA] rounded-md p-4 flex flex-col md:flex-row md:items-center md:justify-between gap-3">
            <div>
              <h2 className="text-sm font-bold text-[#032D60]">
                Sales Pipeline &amp; Weighted Revenue Forecast Report
              </h2>
              <p className="text-xs text-[#5C5C5C]">
                Comparing unweighted stage totals against probability-adjusted weighted forecast
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2.5">
              <select
                value={pipeRepFilter}
                onChange={(e) => setPipeRepFilter(e.target.value as SalesRep | 'All')}
                aria-label="Filter report by Sales Rep"
                className="h-9 px-2.5 text-xs bg-white border border-[#C9C7C5] rounded focus:border-[#0176D3] focus:outline-none"
              >
                <option value="All">All Sales Reps</option>
                {SALES_REPS.map((rep) => (
                  <option key={rep} value={rep}>
                    {rep}
                  </option>
                ))}
              </select>

              <select
                value={pipeIndustryFilter}
                onChange={(e) => setPipeIndustryFilter(e.target.value as Industry | 'All')}
                aria-label="Filter report by Industry"
                className="h-9 px-2.5 text-xs bg-white border border-[#C9C7C5] rounded focus:border-[#0176D3] focus:outline-none"
              >
                <option value="All">All Industries</option>
                {INDUSTRIES.map((ind) => (
                  <option key={ind} value={ind}>
                    {ind}
                  </option>
                ))}
              </select>

              <button
                type="button"
                onClick={handleExportReport1Csv}
                className="h-9 px-3.5 text-xs font-semibold text-[#0176D3] bg-white border border-[#0176D3] hover:bg-[#F3F8FE] rounded inline-flex items-center gap-1.5 whitespace-nowrap transition-colors"
              >
                <Download className="w-3.5 h-3.5" />
                Export CSV
              </button>
            </div>
          </div>

          {/* 5 KPI Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3.5">
            <div className="bg-white border border-[#DDDBDA] rounded-md p-4">
              <div className="text-[11px] font-semibold text-[#5C5C5C]">Total Open Pipeline</div>
              <div className="mt-1.5 text-xl font-bold font-mono-num text-[#032D60]">
                {formatLakhs(report1.totalOpenPipeline)}
              </div>
            </div>
            <div className="bg-white border border-[#DDDBDA] rounded-md p-4">
              <div className="text-[11px] font-semibold text-[#5C5C5C]">Weighted Forecast</div>
              <div className="mt-1.5 text-xl font-bold font-mono-num text-[#0176D3]">
                {formatLakhs(report1.weightedForecast)}
              </div>
            </div>
            <div className="bg-white border border-[#DDDBDA] rounded-md p-4">
              <div className="text-[11px] font-semibold text-[#5C5C5C]">Closed-Won Revenue</div>
              <div className="mt-1.5 text-xl font-bold font-mono-num text-[#2E844A]">
                {formatLakhs(report1.closedWonRevenue)}
              </div>
            </div>
            <div className="bg-white border border-[#DDDBDA] rounded-md p-4">
              <div className="text-[11px] font-semibold text-[#5C5C5C]">Win Rate</div>
              <div className="mt-1.5 text-xl font-bold font-mono-num text-[#032D60]">
                {formatPercent(report1.winRate)}
              </div>
            </div>
            <div className="bg-white border border-[#DDDBDA] rounded-md p-4">
              <div className="text-[11px] font-semibold text-[#5C5C5C]">Average Deal Size</div>
              <div className="mt-1.5 text-xl font-bold font-mono-num text-[#181818]">
                {formatLakhs(report1.avgDealSize)}
              </div>
            </div>
          </div>

          {/* Interactive Grouped Bar Chart */}
          <div className="bg-white border border-[#DDDBDA] rounded-md p-5">
            <div className="mb-3">
              <h3 className="text-sm font-bold text-[#032D60]">
                Unweighted Pipeline vs. Weighted Forecast by Stage (₹ Lakhs)
              </h3>
            </div>
            <div className="h-[320px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={report1.stageRows}
                  margin={{ top: 10, right: 20, left: 8, bottom: 8 }}
                >
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#ECEBEA" />
                  <XAxis
                    dataKey="stage"
                    tick={{ fontSize: 12, fill: '#3E3E3C' }}
                    axisLine={{ stroke: '#DDDBDA' }}
                  />
                  <YAxis
                    tickFormatter={(v) => `₹${v}L`}
                    tick={{ fontSize: 11, fill: '#5C5C5C' }}
                    axisLine={{ stroke: '#DDDBDA' }}
                  />
                  <Tooltip
                    formatter={(value: number, name: string) => [formatLakhs(value), name]}
                    contentStyle={{
                      backgroundColor: '#FFFFFF',
                      borderColor: '#DDDBDA',
                      borderRadius: '6px',
                      fontSize: '12px',
                    }}
                  />
                  <Legend wrapperStyle={{ fontSize: '12px' }} />
                  <Bar
                    dataKey="unweighted"
                    name="Unweighted Pipeline"
                    fill="#032D60"
                    radius={[3, 3, 0, 0]}
                    barSize={26}
                  />
                  <Bar
                    dataKey="weighted"
                    name="Weighted Forecast"
                    fill="#0176D3"
                    radius={[3, 3, 0, 0]}
                    barSize={26}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Live Stage Breakdown Table */}
          <div className="bg-white border border-[#DDDBDA] rounded-md overflow-hidden">
            <div className="px-5 py-3.5 border-b border-[#ECEBEA] flex items-center justify-between">
              <h3 className="text-sm font-bold text-[#032D60]">Stage-by-Stage Forecast Breakdown</h3>
              <span className="text-xs text-[#5C5C5C]">
                {report1.filteredOpps.length} matching opportunities
              </span>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-[#FAF9F8] border-b border-[#DDDBDA] text-[11px] font-semibold text-[#5C5C5C]">
                    <th className="py-2.5 px-4">Opportunity Stage</th>
                    <th className="py-2.5 px-3 text-right">Win Probability</th>
                    <th className="py-2.5 px-3 text-right">Deal Count</th>
                    <th className="py-2.5 px-3 text-right">Unweighted Pipeline</th>
                    <th className="py-2.5 px-3 text-right">Weighted Forecast</th>
                    <th className="py-2.5 px-4 text-right">% of Total Volume</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#ECEBEA] text-xs">
                  {report1.stageRows.map((row) => (
                    <tr key={row.stage} className="hover:bg-[#FAF9F8]">
                      <td className="py-2.5 px-4 font-semibold text-[#032D60]">{row.stage}</td>
                      <td className="py-2.5 px-3 text-right font-mono-num text-[#5C5C5C]">
                        {row.probability}%
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono-num text-[#181818]">
                        {row.dealCount}
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono-num font-semibold text-[#181818]">
                        {formatLakhs(row.unweighted)}
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono-num font-semibold text-[#0176D3]">
                        {formatLakhs(row.weighted)}
                      </td>
                      <td className="py-2.5 px-4 text-right font-mono-num text-[#5C5C5C]">
                        {formatPercent(row.sharePct)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ================================================================= */}
      {/* REPORT 2 VIEW                                                     */}
      {/* ================================================================= */}
      {activeReport === 'conversion' && (
        <div className="space-y-4">
          {/* Report 2 Title & Filter Bar */}
          <div className="bg-white border border-[#DDDBDA] rounded-md p-4 flex flex-col md:flex-row md:items-center md:justify-between gap-3">
            <div>
              <h2 className="text-sm font-bold text-[#032D60]">
                Lead Conversion &amp; Sales Rep Performance Report
              </h2>
              <p className="text-xs text-[#5C5C5C]">
                Lead funnel effectiveness by acquisition source and sales representative leaderboard
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2.5">
              <select
                value={convSourceFilter}
                onChange={(e) => setConvSourceFilter(e.target.value as LeadSource | 'All')}
                aria-label="Filter report by Lead Source"
                className="h-9 px-2.5 text-xs bg-white border border-[#C9C7C5] rounded focus:border-[#0176D3] focus:outline-none"
              >
                <option value="All">All Lead Sources</option>
                {LEAD_SOURCES.map((src) => (
                  <option key={src} value={src}>
                    {src}
                  </option>
                ))}
              </select>

              <select
                value={convRepFilter}
                onChange={(e) => setConvRepFilter(e.target.value as SalesRep | 'All')}
                aria-label="Filter report by Sales Rep"
                className="h-9 px-2.5 text-xs bg-white border border-[#C9C7C5] rounded focus:border-[#0176D3] focus:outline-none"
              >
                <option value="All">All Sales Reps</option>
                {SALES_REPS.map((rep) => (
                  <option key={rep} value={rep}>
                    {rep}
                  </option>
                ))}
              </select>

              <button
                type="button"
                onClick={handleExportReport2Csv}
                className="h-9 px-3.5 text-xs font-semibold text-[#0176D3] bg-white border border-[#0176D3] hover:bg-[#F3F8FE] rounded inline-flex items-center gap-1.5 whitespace-nowrap transition-colors"
              >
                <Download className="w-3.5 h-3.5" />
                Export CSV
              </button>
            </div>
          </div>

          {/* 4 KPI Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white border border-[#DDDBDA] rounded-md p-4">
              <div className="text-[11px] font-semibold text-[#5C5C5C]">Total Leads</div>
              <div className="mt-1.5 text-2xl font-bold font-mono-num text-[#032D60]">
                {report2.totalLeads}
              </div>
            </div>
            <div className="bg-white border border-[#DDDBDA] rounded-md p-4">
              <div className="text-[11px] font-semibold text-[#5C5C5C]">Converted Leads</div>
              <div className="mt-1.5 text-2xl font-bold font-mono-num text-[#2E844A]">
                {report2.convertedLeads}
              </div>
            </div>
            <div className="bg-white border border-[#DDDBDA] rounded-md p-4">
              <div className="text-[11px] font-semibold text-[#5C5C5C]">Overall Conversion Rate</div>
              <div className="mt-1.5 text-2xl font-bold font-mono-num text-[#0176D3]">
                {formatPercent(report2.conversionRate)}
              </div>
            </div>
            <div className="bg-white border border-[#DDDBDA] rounded-md p-4">
              <div className="text-[11px] font-semibold text-[#5C5C5C]">Completed Activities</div>
              <div className="mt-1.5 text-2xl font-bold font-mono-num text-[#181818]">
                {report2.completedActivities}
              </div>
            </div>
          </div>

          {/* Total Leads vs Converted Leads Bar Chart */}
          <div className="bg-white border border-[#DDDBDA] rounded-md p-5">
            <div className="mb-3">
              <h3 className="text-sm font-bold text-[#032D60]">
                Total Leads vs. Converted Leads by Lead Source
              </h3>
            </div>
            <div className="h-[300px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={report2.sourceChartData}
                  margin={{ top: 10, right: 20, left: 0, bottom: 8 }}
                >
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#ECEBEA" />
                  <XAxis
                    dataKey="source"
                    tick={{ fontSize: 12, fill: '#3E3E3C' }}
                    axisLine={{ stroke: '#DDDBDA' }}
                  />
                  <YAxis
                    allowDecimals={false}
                    tick={{ fontSize: 11, fill: '#5C5C5C' }}
                    axisLine={{ stroke: '#DDDBDA' }}
                  />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#FFFFFF',
                      borderColor: '#DDDBDA',
                      borderRadius: '6px',
                      fontSize: '12px',
                    }}
                  />
                  <Legend wrapperStyle={{ fontSize: '12px' }} />
                  <Bar
                    dataKey="totalLeads"
                    name="Total Leads"
                    fill="#0176D3"
                    radius={[3, 3, 0, 0]}
                    barSize={28}
                  />
                  <Bar
                    dataKey="convertedLeads"
                    name="Converted Leads"
                    fill="#2E844A"
                    radius={[3, 3, 0, 0]}
                    barSize={28}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Sales Rep Performance Leaderboard */}
          <div className="bg-white border border-[#DDDBDA] rounded-md overflow-hidden">
            <div className="px-5 py-3.5 border-b border-[#ECEBEA]">
              <h3 className="text-sm font-bold text-[#032D60]">Sales Rep Performance Leaderboard</h3>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-[#FAF9F8] border-b border-[#DDDBDA] text-[11px] font-semibold text-[#5C5C5C]">
                    <th className="py-2.5 px-4">Sales Rep</th>
                    <th className="py-2.5 px-3 text-right">Assigned Leads</th>
                    <th className="py-2.5 px-3 text-right">Converted Leads</th>
                    <th className="py-2.5 px-3 text-right">Conversion %</th>
                    <th className="py-2.5 px-3 text-right">Closed-Won Revenue</th>
                    <th className="py-2.5 px-3 text-right">Open Pipeline</th>
                    <th className="py-2.5 px-4 text-right">Completed Tasks</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#ECEBEA] text-xs">
                  {report2.leaderboard.map((row, idx) => (
                    <tr key={row.rep} className="hover:bg-[#FAF9F8]">
                      <td className="py-3 px-4 font-semibold text-[#032D60]">
                        {idx + 1}. {row.rep}
                      </td>
                      <td className="py-3 px-3 text-right font-mono-num text-[#181818]">
                        {row.assignedLeads}
                      </td>
                      <td className="py-3 px-3 text-right font-mono-num text-[#2E844A] font-semibold">
                        {row.convertedLeads}
                      </td>
                      <td className="py-3 px-3 text-right font-mono-num text-[#0176D3] font-semibold">
                        {formatPercent(row.conversionPct)}
                      </td>
                      <td className="py-3 px-3 text-right font-mono-num font-bold text-[#2E844A] whitespace-nowrap">
                        {formatLakhs(row.closedWonRevenue)}
                      </td>
                      <td className="py-3 px-3 text-right font-mono-num font-semibold text-[#181818] whitespace-nowrap">
                        {formatLakhs(row.openPipeline)}
                      </td>
                      <td className="py-3 px-4 text-right font-mono-num text-[#3E3E3C]">
                        {row.completedTasks}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
