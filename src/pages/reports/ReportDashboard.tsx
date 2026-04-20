import { TrendingUp, TrendingDown, DollarSign, Clock, CheckCircle, AlertCircle } from 'lucide-react';
import { fmt, filterByDate } from './types';
import type { ReportData } from './types';

interface Props { data: ReportData }

function KpiCard({ label, value, sub, trend, trendUp }: { label: string; value: string; sub?: string; trend?: string; trendUp?: boolean }) {
  return (
    <div className="bg-white rounded-xl border border-gray-200 p-5 shadow-sm">
      <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-2">{label}</p>
      <p className="text-2xl font-bold text-gray-900">{value}</p>
      {sub && <p className="text-xs text-gray-500 mt-1">{sub}</p>}
      {trend && (
        <div className={`flex items-center gap-1 mt-2 text-xs font-medium ${trendUp ? 'text-emerald-600' : 'text-red-500'}`}>
          {trendUp ? <TrendingUp size={12} /> : <TrendingDown size={12} />}
          {trend}
        </div>
      )}
    </div>
  );
}

export function ReportDashboard({ data }: Props) {
  const { invoices, expenses, projects, shopJobs, dateRange } = data;

  const periodInv = filterByDate(invoices, 'issue_date', dateRange.from, dateRange.to);
  const periodExp = filterByDate(expenses, 'expense_date', dateRange.from, dateRange.to);

  const revenue = periodInv.reduce((s: number, i: any) => s + (i.total ?? 0), 0);
  const collected = periodInv.filter((i: any) => i.status === 'paid').reduce((s: number, i: any) => s + (i.total ?? 0), 0);
  const outstanding = periodInv.filter((i: any) => ['sent', 'partial', 'overdue'].includes(i.status)).reduce((s: number, i: any) => s + (i.balance_due ?? 0), 0);
  const overdue = periodInv.filter((i: any) => i.status === 'overdue').reduce((s: number, i: any) => s + (i.balance_due ?? 0), 0);
  const totalExp = periodExp.reduce((s: number, e: any) => s + (e.amount ?? 0), 0);
  const netProfit = collected - totalExp;
  const margin = collected > 0 ? ((netProfit / collected) * 100).toFixed(1) : '0.0';

  const activeProjects = projects.filter((p: any) => p.status === 'active').length;
  const completedProjects = projects.filter((p: any) => p.status === 'completed').length;

  const jobsDone = shopJobs.filter((j: any) => j.status === 'completed').length;
  const jobsInProg = shopJobs.filter((j: any) => j.status === 'in_progress').length;

  const expByCategory = periodExp.reduce((acc: Record<string, number>, e: any) => {
    acc[e.category] = (acc[e.category] ?? 0) + e.amount;
    return acc;
  }, {});

  const topExpCategories = Object.entries(expByCategory)
    .sort(([, a], [, b]) => b - a)
    .slice(0, 5);

  const invByStatus = invoices.reduce((acc: Record<string, number>, i: any) => {
    acc[i.status] = (acc[i.status] ?? 0) + 1;
    return acc;
  }, {});

  const STATUS_COLORS: Record<string, string> = {
    draft: 'bg-gray-100 text-gray-700',
    sent: 'bg-blue-100 text-blue-700',
    partial: 'bg-amber-100 text-amber-700',
    paid: 'bg-emerald-100 text-emerald-700',
    overdue: 'bg-red-100 text-red-700',
    cancelled: 'bg-gray-100 text-gray-400',
  };

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <KpiCard label="Total Revenue" value={fmt(revenue)} sub={`${periodInv.length} invoices`} />
        <KpiCard label="Net Profit" value={fmt(netProfit)} sub={`${margin}% margin`} trendUp={netProfit >= 0} trend={netProfit >= 0 ? 'Profitable' : 'Operating at loss'} />
        <KpiCard label="Outstanding AR" value={fmt(outstanding)} sub={overdue > 0 ? `${fmt(overdue)} overdue` : 'No overdue'} trendUp={overdue === 0} trend={overdue > 0 ? 'Has overdue invoices' : 'All current'} />
        <KpiCard label="Total Expenses" value={fmt(totalExp)} sub={`${periodExp.length} entries`} />
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <KpiCard label="Active Jobs" value={String(activeProjects)} sub={`${completedProjects} completed`} />
        <KpiCard label="Shop Jobs In Progress" value={String(jobsInProg)} sub={`${jobsDone} completed`} />
        <KpiCard label="Amount Collected" value={fmt(collected)} sub={`of ${fmt(revenue)} invoiced`} />
        <KpiCard label="Collection Rate" value={revenue > 0 ? `${((collected / revenue) * 100).toFixed(0)}%` : 'N/A'} trendUp={collected / revenue > 0.7} />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-xl border border-gray-200 shadow-sm p-5">
          <h3 className="text-sm font-semibold text-gray-700 mb-4">Invoice Status Breakdown</h3>
          <div className="space-y-2">
            {Object.entries(invByStatus).map(([status, count]) => (
              <div key={status} className="flex items-center justify-between">
                <span className={`px-2.5 py-0.5 rounded-full text-xs font-medium capitalize ${STATUS_COLORS[status] ?? 'bg-gray-100 text-gray-700'}`}>
                  {status}
                </span>
                <div className="flex items-center gap-3">
                  <div className="w-32 h-2 bg-gray-100 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-blue-500 rounded-full"
                      style={{ width: `${Math.min(100, (count / invoices.length) * 100)}%` }}
                    />
                  </div>
                  <span className="text-sm font-semibold text-gray-700 w-6 text-right">{count}</span>
                </div>
              </div>
            ))}
            {invoices.length === 0 && <p className="text-sm text-gray-400 italic">No invoices yet</p>}
          </div>
        </div>

        <div className="bg-white rounded-xl border border-gray-200 shadow-sm p-5">
          <h3 className="text-sm font-semibold text-gray-700 mb-4">Top Expense Categories</h3>
          <div className="space-y-3">
            {topExpCategories.length === 0 && <p className="text-sm text-gray-400 italic">No expenses in period</p>}
            {topExpCategories.map(([cat, amt]) => (
              <div key={cat} className="flex items-center gap-3">
                <div className="flex-1">
                  <div className="flex justify-between text-xs mb-1">
                    <span className="font-medium text-gray-700 capitalize">{cat.replace(/_/g, ' ')}</span>
                    <span className="text-gray-500">{fmt(amt)}</span>
                  </div>
                  <div className="w-full h-1.5 bg-gray-100 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-blue-500 rounded-full"
                      style={{ width: `${totalExp > 0 ? Math.min(100, (amt / totalExp) * 100) : 0}%` }}
                    />
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="bg-white rounded-xl border border-gray-200 shadow-sm p-5">
        <h3 className="text-sm font-semibold text-gray-700 mb-4">Project Pipeline</h3>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-gray-100">
                <th className="text-left py-2 text-xs font-semibold text-gray-500 uppercase tracking-wide">Job</th>
                <th className="text-left py-2 text-xs font-semibold text-gray-500 uppercase tracking-wide">Client</th>
                <th className="text-left py-2 text-xs font-semibold text-gray-500 uppercase tracking-wide">Status</th>
                <th className="text-right py-2 text-xs font-semibold text-gray-500 uppercase tracking-wide">Value</th>
              </tr>
            </thead>
            <tbody>
              {projects.slice(0, 8).map((p: any) => (
                <tr key={p.id} className="border-b border-gray-50">
                  <td className="py-2 font-medium text-gray-800">{p.name}</td>
                  <td className="py-2 text-gray-500">{p.client_name || '—'}</td>
                  <td className="py-2">
                    <span className={`px-2 py-0.5 rounded-full text-xs font-medium capitalize ${
                      p.status === 'active' ? 'bg-blue-100 text-blue-700' :
                      p.status === 'completed' ? 'bg-emerald-100 text-emerald-700' :
                      p.status === 'on_hold' ? 'bg-amber-100 text-amber-700' :
                      'bg-gray-100 text-gray-600'
                    }`}>{p.status?.replace(/_/g, ' ')}</span>
                  </td>
                  <td className="py-2 text-right font-medium text-gray-800">{p.sell_price > 0 ? fmt(p.sell_price) : '—'}</td>
                </tr>
              ))}
              {projects.length === 0 && (
                <tr><td colSpan={4} className="py-4 text-center text-gray-400 italic text-sm">No projects found</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
