import { fmt, fmtDate } from './types';
import type { ReportData } from './types';
import { ReportHeader } from './ReportHeader';
import { TrendingUp, TrendingDown } from 'lucide-react';

interface Props { data: ReportData }

export function JobProfitabilityReport({ data }: Props) {
  const { projects, invoices, expenses, dateRange, company } = data;

  type JobRow = {
    project: any;
    revenue: number;
    collected: number;
    expenses: number;
    grossProfit: number;
    margin: number;
  };

  const rows: JobRow[] = projects.map((proj: any) => {
    const projInv = invoices.filter((i: any) => i.project_id === proj.id);
    const projExp = expenses.filter((e: any) => e.project_id === proj.id);
    const revenue = projInv.reduce((s: number, i: any) => s + (i.total ?? 0), 0);
    const collected = projInv.filter((i: any) => i.status === 'paid').reduce((s: number, i: any) => s + (i.total ?? 0), 0);
    const exp = projExp.reduce((s: number, e: any) => s + (e.amount ?? 0), 0);
    const grossProfit = collected - exp;
    const margin = collected > 0 ? (grossProfit / collected) * 100 : 0;
    return { project: proj, revenue, collected, expenses: exp, grossProfit, margin };
  });

  const sortedRows = [...rows].sort((a, b) => b.grossProfit - a.grossProfit);

  const totalRevenue = rows.reduce((s, r) => s + r.revenue, 0);
  const totalCollected = rows.reduce((s, r) => s + r.collected, 0);
  const totalExpenses = rows.reduce((s, r) => s + r.expenses, 0);
  const totalProfit = rows.reduce((s, r) => s + r.grossProfit, 0);
  const overallMargin = totalCollected > 0 ? ((totalProfit / totalCollected) * 100).toFixed(1) : '0.0';

  return (
    <div className="max-w-5xl mx-auto bg-white rounded-xl border border-gray-200 shadow-sm p-8 print:shadow-none print:border-none print:rounded-none print:max-w-none">
      <ReportHeader title="Job Profitability Report" subtitle="Revenue, expenses, and margin by project" company={company} dateRange={dateRange} />

      <div className="grid grid-cols-4 gap-4 mb-8">
        {[
          { label: 'Total Invoiced', value: fmt(totalRevenue) },
          { label: 'Total Collected', value: fmt(totalCollected) },
          { label: 'Total Expenses', value: fmt(totalExpenses) },
          { label: 'Net Profit', value: fmt(totalProfit) },
        ].map(({ label, value }) => (
          <div key={label} className="bg-gray-50 rounded-lg p-4 border border-gray-100">
            <p className="text-xs text-gray-500 font-semibold uppercase tracking-wide mb-1">{label}</p>
            <p className="text-xl font-bold text-gray-900">{value}</p>
          </div>
        ))}
      </div>

      <div className="mb-8 bg-gray-50 rounded-lg p-4 border border-gray-100 flex items-center justify-between">
        <div>
          <p className="text-xs text-gray-500 font-semibold uppercase tracking-wide">Overall Net Margin</p>
          <p className={`text-3xl font-bold mt-1 ${totalProfit >= 0 ? 'text-emerald-600' : 'text-red-600'}`}>{overallMargin}%</p>
        </div>
        <div className={`flex items-center gap-2 text-sm font-medium ${totalProfit >= 0 ? 'text-emerald-600' : 'text-red-600'}`}>
          {totalProfit >= 0 ? <TrendingUp size={20} /> : <TrendingDown size={20} />}
          {totalProfit >= 0 ? 'Profitable' : 'Operating at a loss'}
        </div>
      </div>

      <section>
        <h2 className="text-sm font-bold text-gray-500 uppercase tracking-widest mb-3">By Job</h2>
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-gray-200">
              <th className="text-left py-2 text-xs font-semibold text-gray-500 uppercase">Job</th>
              <th className="text-left py-2 text-xs font-semibold text-gray-500 uppercase">Client</th>
              <th className="text-left py-2 text-xs font-semibold text-gray-500 uppercase">Status</th>
              <th className="text-right py-2 text-xs font-semibold text-gray-500 uppercase">Invoiced</th>
              <th className="text-right py-2 text-xs font-semibold text-gray-500 uppercase">Collected</th>
              <th className="text-right py-2 text-xs font-semibold text-gray-500 uppercase">Expenses</th>
              <th className="text-right py-2 text-xs font-semibold text-gray-500 uppercase">Profit</th>
              <th className="text-right py-2 text-xs font-semibold text-gray-500 uppercase">Margin</th>
            </tr>
          </thead>
          <tbody>
            {sortedRows.map(({ project, revenue, collected, expenses, grossProfit, margin }) => (
              <tr key={project.id} className="border-b border-gray-50">
                <td className="py-2 font-medium text-gray-800">{project.name}</td>
                <td className="py-2 text-gray-500">{project.client_name || '—'}</td>
                <td className="py-2">
                  <span className={`px-2 py-0.5 rounded text-xs font-medium capitalize ${
                    project.status === 'active' ? 'bg-blue-100 text-blue-700' :
                    project.status === 'completed' ? 'bg-emerald-100 text-emerald-700' :
                    project.status === 'on_hold' ? 'bg-amber-100 text-amber-700' :
                    'bg-gray-100 text-gray-600'
                  }`}>{project.status?.replace(/_/g, ' ')}</span>
                </td>
                <td className="py-2 text-right text-gray-700">{revenue > 0 ? fmt(revenue) : '—'}</td>
                <td className="py-2 text-right text-gray-700">{collected > 0 ? fmt(collected) : '—'}</td>
                <td className="py-2 text-right text-gray-700">{expenses > 0 ? fmt(expenses) : '—'}</td>
                <td className={`py-2 text-right font-semibold ${grossProfit > 0 ? 'text-emerald-600' : grossProfit < 0 ? 'text-red-600' : 'text-gray-500'}`}>
                  {collected > 0 || expenses > 0 ? fmt(grossProfit) : '—'}
                </td>
                <td className={`py-2 text-right font-semibold ${margin > 20 ? 'text-emerald-600' : margin < 0 ? 'text-red-600' : 'text-amber-600'}`}>
                  {collected > 0 ? `${margin.toFixed(1)}%` : '—'}
                </td>
              </tr>
            ))}
            {sortedRows.length === 0 && (
              <tr><td colSpan={8} className="py-4 text-center text-gray-400 italic">No projects found</td></tr>
            )}
          </tbody>
          {sortedRows.length > 0 && (
            <tfoot>
              <tr className="border-t-2 border-gray-200 bg-gray-50">
                <td colSpan={3} className="py-2 px-3 font-bold text-gray-700">Totals</td>
                <td className="py-2 text-right font-bold text-gray-900">{fmt(totalRevenue)}</td>
                <td className="py-2 text-right font-bold text-gray-900">{fmt(totalCollected)}</td>
                <td className="py-2 text-right font-bold text-gray-900">{fmt(totalExpenses)}</td>
                <td className={`py-2 text-right font-bold ${totalProfit >= 0 ? 'text-emerald-600' : 'text-red-600'}`}>{fmt(totalProfit)}</td>
                <td className={`py-2 text-right font-bold ${totalProfit >= 0 ? 'text-emerald-600' : 'text-red-600'}`}>{overallMargin}%</td>
              </tr>
            </tfoot>
          )}
        </table>
      </section>
    </div>
  );
}
