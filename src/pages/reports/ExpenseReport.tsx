import { fmt, fmtDate, filterByDate } from './types';
import type { ReportData } from './types';
import { ReportHeader } from './ReportHeader';

interface Props { data: ReportData }

const CAT_LABELS: Record<string, string> = {
  materials: 'Materials & Supplies',
  labor: 'Labor',
  subcontractor: 'Subcontractors',
  equipment: 'Equipment & Tools',
  overhead: 'Overhead',
  travel: 'Travel',
  marketing: 'Marketing & Advertising',
  utilities: 'Utilities',
  insurance: 'Insurance',
  other: 'Other',
};

export function ExpenseReport({ data }: Props) {
  const { expenses, projects, dateRange, company } = data;

  const periodExp = filterByDate(expenses, 'expense_date', dateRange.from, dateRange.to);
  const projMap: Record<string, any> = {};
  projects.forEach((p: any) => { projMap[p.id] = p; });

  const totalExpenses = periodExp.reduce((s: number, e: any) => s + (e.amount ?? 0), 0);

  const byCategory = periodExp.reduce((acc: Record<string, { items: any[]; total: number }>, e: any) => {
    const cat = e.category ?? 'other';
    if (!acc[cat]) acc[cat] = { items: [], total: 0 };
    acc[cat].items.push(e);
    acc[cat].total += e.amount ?? 0;
    return acc;
  }, {});

  const sorted = Object.entries(byCategory).sort(([, a], [, b]) => b.total - a.total);

  return (
    <div className="max-w-4xl mx-auto bg-white rounded-xl border border-gray-200 shadow-sm p-8 print:shadow-none print:border-none print:rounded-none print:max-w-none">
      <ReportHeader title="Expense Detail Report" subtitle="All expenses by category" company={company} dateRange={dateRange} />

      <div className="grid grid-cols-3 gap-4 mb-8">
        <div className="bg-gray-50 rounded-lg p-4 border border-gray-100">
          <p className="text-xs text-gray-500 font-semibold uppercase tracking-wide mb-1">Total Expenses</p>
          <p className="text-2xl font-bold text-red-600">{fmt(totalExpenses)}</p>
        </div>
        <div className="bg-gray-50 rounded-lg p-4 border border-gray-100">
          <p className="text-xs text-gray-500 font-semibold uppercase tracking-wide mb-1">Number of Entries</p>
          <p className="text-2xl font-bold text-gray-900">{periodExp.length}</p>
        </div>
        <div className="bg-gray-50 rounded-lg p-4 border border-gray-100">
          <p className="text-xs text-gray-500 font-semibold uppercase tracking-wide mb-1">Average Entry</p>
          <p className="text-2xl font-bold text-gray-900">{periodExp.length > 0 ? fmt(totalExpenses / periodExp.length) : '$0'}</p>
        </div>
      </div>

      <section className="mb-8">
        <h2 className="text-sm font-bold text-gray-500 uppercase tracking-widest mb-3">Summary by Category</h2>
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-gray-200">
              <th className="text-left py-2 text-xs font-semibold text-gray-500 uppercase">Category</th>
              <th className="text-right py-2 text-xs font-semibold text-gray-500 uppercase">Entries</th>
              <th className="text-right py-2 text-xs font-semibold text-gray-500 uppercase">Amount</th>
              <th className="text-right py-2 text-xs font-semibold text-gray-500 uppercase">% of Total</th>
            </tr>
          </thead>
          <tbody>
            {sorted.map(([cat, { items, total }]) => (
              <tr key={cat} className="border-b border-gray-50">
                <td className="py-2 text-gray-700 font-medium">{CAT_LABELS[cat] ?? cat.replace(/_/g, ' ')}</td>
                <td className="py-2 text-right text-gray-500">{items.length}</td>
                <td className="py-2 text-right font-medium text-gray-800">{fmt(total)}</td>
                <td className="py-2 text-right text-gray-500">{totalExpenses > 0 ? ((total / totalExpenses) * 100).toFixed(1) : '0'}%</td>
              </tr>
            ))}
            {sorted.length === 0 && (
              <tr><td colSpan={4} className="py-4 text-center text-gray-400 italic">No expenses in this period</td></tr>
            )}
          </tbody>
          {sorted.length > 0 && (
            <tfoot>
              <tr className="border-t-2 border-gray-200">
                <td className="py-2 font-bold text-gray-700">Total</td>
                <td className="py-2 text-right font-bold text-gray-700">{periodExp.length}</td>
                <td className="py-2 text-right font-bold text-gray-900">{fmt(totalExpenses)}</td>
                <td className="py-2 text-right font-bold text-gray-700">100%</td>
              </tr>
            </tfoot>
          )}
        </table>
      </section>

      {sorted.map(([cat, { items }]) => (
        <section key={cat} className="mb-6">
          <h2 className="text-sm font-semibold text-gray-600 mb-2 flex items-center gap-2">
            <span>{CAT_LABELS[cat] ?? cat.replace(/_/g, ' ')}</span>
            <span className="text-xs text-gray-400 font-normal">({items.length} entries)</span>
          </h2>
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-gray-100">
                <th className="text-left py-1.5 text-xs font-medium text-gray-400">Date</th>
                <th className="text-left py-1.5 text-xs font-medium text-gray-400">Description</th>
                <th className="text-left py-1.5 text-xs font-medium text-gray-400">Project</th>
                <th className="text-right py-1.5 text-xs font-medium text-gray-400">Amount</th>
              </tr>
            </thead>
            <tbody>
              {items.map((e: any) => (
                <tr key={e.id} className="border-b border-gray-50">
                  <td className="py-1.5 text-gray-500">{fmtDate(e.expense_date)}</td>
                  <td className="py-1.5 text-gray-700">{e.description}</td>
                  <td className="py-1.5 text-gray-500">{e.project_id ? (projMap[e.project_id]?.name ?? '—') : 'General'}</td>
                  <td className="py-1.5 text-right font-medium text-gray-800">{fmt(e.amount)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      ))}
    </div>
  );
}
