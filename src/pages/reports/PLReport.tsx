import { fmt, fmtDate, filterByDate } from './types';
import type { ReportData } from './types';
import { ReportHeader } from './ReportHeader';

interface Props { data: ReportData }

export function PLReport({ data }: Props) {
  const { invoices, expenses, dateRange, company } = data;

  const periodInv = filterByDate(invoices, 'issue_date', dateRange.from, dateRange.to);
  const periodExp = filterByDate(expenses, 'expense_date', dateRange.from, dateRange.to);

  const paidInv = periodInv.filter((i: any) => i.status === 'paid');
  const totalRevenue = paidInv.reduce((s: number, i: any) => s + (i.total ?? 0), 0);
  const invoicedTotal = periodInv.reduce((s: number, i: any) => s + (i.total ?? 0), 0);

  const expByCategory = periodExp.reduce((acc: Record<string, number>, e: any) => {
    const cat = e.category || 'Other';
    acc[cat] = (acc[cat] ?? 0) + e.amount;
    return acc;
  }, {});

  const totalExpenses = periodExp.reduce((s: number, e: any) => s + (e.amount ?? 0), 0);
  const grossProfit = totalRevenue - totalExpenses;
  const margin = totalRevenue > 0 ? ((grossProfit / totalRevenue) * 100).toFixed(1) : '0.0';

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

  return (
    <div className="max-w-4xl mx-auto bg-white rounded-xl border border-gray-200 shadow-sm p-8 print:shadow-none print:border-none print:rounded-none print:max-w-none">
      <ReportHeader title="Profit & Loss Statement" company={company} dateRange={dateRange} />

      <section className="mb-8">
        <h2 className="text-sm font-bold text-gray-500 uppercase tracking-widest mb-3">Revenue</h2>
        <div className="space-y-1">
          <div className="flex justify-between py-1.5 border-b border-gray-100">
            <span className="text-gray-700">Total Invoiced</span>
            <span className="font-medium text-gray-900">{fmt(invoicedTotal)}</span>
          </div>
          <div className="flex justify-between py-1.5 border-b border-gray-100">
            <span className="text-gray-700">Collected (Paid Invoices)</span>
            <span className="font-medium text-gray-900">{fmt(totalRevenue)}</span>
          </div>
          <div className="flex justify-between py-1.5 border-b border-gray-100">
            <span className="text-gray-500 text-sm">Uncollected</span>
            <span className="text-gray-500 text-sm">{fmt(invoicedTotal - totalRevenue)}</span>
          </div>
        </div>
        <div className="flex justify-between py-2 bg-gray-50 px-3 rounded-lg mt-2 font-semibold">
          <span>Total Revenue (Collected)</span>
          <span className="text-gray-900">{fmt(totalRevenue)}</span>
        </div>
      </section>

      <section className="mb-8">
        <h2 className="text-sm font-bold text-gray-500 uppercase tracking-widest mb-3">Expenses</h2>
        <div className="space-y-1">
          {Object.entries(expByCategory).sort(([, a], [, b]) => b - a).map(([cat, amt]) => (
            <div key={cat} className="flex justify-between py-1.5 border-b border-gray-100">
              <span className="text-gray-700">{CAT_LABELS[cat] ?? cat.replace(/_/g, ' ')}</span>
              <span className="font-medium text-gray-900">{fmt(amt)}</span>
            </div>
          ))}
          {Object.keys(expByCategory).length === 0 && (
            <p className="text-sm text-gray-400 italic py-2">No expenses recorded in this period</p>
          )}
        </div>
        <div className="flex justify-between py-2 bg-gray-50 px-3 rounded-lg mt-2 font-semibold">
          <span>Total Expenses</span>
          <span className="text-gray-900">{fmt(totalExpenses)}</span>
        </div>
      </section>

      <section className="border-t-2 border-gray-900 pt-4">
        <div className="flex justify-between py-2">
          <span className="font-bold text-lg text-gray-900">Net {grossProfit >= 0 ? 'Profit' : 'Loss'}</span>
          <span className={`font-bold text-lg ${grossProfit >= 0 ? 'text-emerald-600' : 'text-red-600'}`}>{fmt(grossProfit)}</span>
        </div>
        <div className="flex justify-between py-1 text-sm text-gray-500">
          <span>Net Margin</span>
          <span className={grossProfit >= 0 ? 'text-emerald-600' : 'text-red-600'}>{margin}%</span>
        </div>
      </section>

      <section className="mt-8 border-t border-gray-200 pt-6">
        <h2 className="text-sm font-bold text-gray-500 uppercase tracking-widest mb-3">Invoice Detail</h2>
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-gray-200">
              <th className="text-left py-2 text-xs font-semibold text-gray-500 uppercase">Invoice #</th>
              <th className="text-left py-2 text-xs font-semibold text-gray-500 uppercase">Client</th>
              <th className="text-left py-2 text-xs font-semibold text-gray-500 uppercase">Date</th>
              <th className="text-left py-2 text-xs font-semibold text-gray-500 uppercase">Status</th>
              <th className="text-right py-2 text-xs font-semibold text-gray-500 uppercase">Total</th>
            </tr>
          </thead>
          <tbody>
            {periodInv.map((inv: any) => (
              <tr key={inv.id} className="border-b border-gray-50">
                <td className="py-2 text-gray-700">{inv.invoice_number}</td>
                <td className="py-2 text-gray-700">{inv.client_name}</td>
                <td className="py-2 text-gray-500">{fmtDate(inv.issue_date)}</td>
                <td className="py-2">
                  <span className={`px-2 py-0.5 rounded text-xs font-medium capitalize ${
                    inv.status === 'paid' ? 'bg-emerald-100 text-emerald-700' :
                    inv.status === 'overdue' ? 'bg-red-100 text-red-700' :
                    'bg-gray-100 text-gray-600'
                  }`}>{inv.status}</span>
                </td>
                <td className="py-2 text-right font-medium text-gray-800">{fmt(inv.total)}</td>
              </tr>
            ))}
            {periodInv.length === 0 && (
              <tr><td colSpan={5} className="py-4 text-center text-gray-400 italic">No invoices in this period</td></tr>
            )}
          </tbody>
        </table>
      </section>
    </div>
  );
}
