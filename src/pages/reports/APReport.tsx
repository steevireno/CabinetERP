import { fmt, fmtDate, filterByDate } from './types';
import type { ReportData } from './types';
import { ReportHeader } from './ReportHeader';

interface Props { data: ReportData }

export function APReport({ data }: Props) {
  const { purchaseOrders, expenses, dateRange, company } = data;

  const periodPOs = filterByDate(purchaseOrders, 'issued_date', dateRange.from, dateRange.to);
  const periodExp = filterByDate(expenses, 'expense_date', dateRange.from, dateRange.to);

  const openPOs = periodPOs.filter((po: any) => ['pending', 'sent', 'partial'].includes(po.status));
  const receivedPOs = periodPOs.filter((po: any) => po.status === 'received');

  const totalPOValue = periodPOs.reduce((s: number, po: any) => s + (po.total ?? 0), 0);
  const openPOValue = openPOs.reduce((s: number, po: any) => s + (po.total ?? 0), 0);
  const totalExpenses = periodExp.reduce((s: number, e: any) => s + (e.amount ?? 0), 0);
  const totalAP = openPOValue + totalExpenses;

  const expByVendor = periodPOs.reduce((acc: Record<string, { name: string; total: number; count: number }>, po: any) => {
    const vid = po.vendor_id ?? 'unknown';
    if (!acc[vid]) acc[vid] = { name: po.vendor_name ?? vid, total: 0, count: 0 };
    acc[vid].total += po.total ?? 0;
    acc[vid].count += 1;
    return acc;
  }, {});

  return (
    <div className="max-w-4xl mx-auto bg-white rounded-xl border border-gray-200 shadow-sm p-8 print:shadow-none print:border-none print:rounded-none print:max-w-none">
      <ReportHeader title="Accounts Payable" subtitle="Purchase orders and expenses" company={company} dateRange={dateRange} />

      <div className="grid grid-cols-3 gap-4 mb-8">
        {[
          { label: 'Total PO Value', value: fmt(totalPOValue), color: 'text-blue-700' },
          { label: 'Open POs (Unpaid)', value: fmt(openPOValue), color: 'text-amber-600' },
          { label: 'Period Expenses', value: fmt(totalExpenses), color: 'text-red-600' },
        ].map(({ label, value, color }) => (
          <div key={label} className="bg-gray-50 rounded-lg p-4 border border-gray-100">
            <p className="text-xs text-gray-500 font-semibold uppercase tracking-wide mb-1">{label}</p>
            <p className={`text-xl font-bold ${color}`}>{value}</p>
          </div>
        ))}
      </div>

      <section className="mb-8">
        <h2 className="text-sm font-bold text-gray-500 uppercase tracking-widest mb-3">Purchase Orders</h2>
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-gray-200">
              <th className="text-left py-2 text-xs font-semibold text-gray-500 uppercase">PO #</th>
              <th className="text-left py-2 text-xs font-semibold text-gray-500 uppercase">Issued</th>
              <th className="text-left py-2 text-xs font-semibold text-gray-500 uppercase">Expected</th>
              <th className="text-left py-2 text-xs font-semibold text-gray-500 uppercase">Status</th>
              <th className="text-right py-2 text-xs font-semibold text-gray-500 uppercase">Amount</th>
            </tr>
          </thead>
          <tbody>
            {periodPOs.map((po: any) => (
              <tr key={po.id} className="border-b border-gray-50">
                <td className="py-2 font-medium text-gray-700">{po.po_number}</td>
                <td className="py-2 text-gray-500">{fmtDate(po.issued_date)}</td>
                <td className="py-2 text-gray-500">{fmtDate(po.expected_date)}</td>
                <td className="py-2">
                  <span className={`px-2 py-0.5 rounded text-xs font-medium capitalize ${
                    po.status === 'received' ? 'bg-emerald-100 text-emerald-700' :
                    po.status === 'sent' ? 'bg-blue-100 text-blue-700' :
                    po.status === 'partial' ? 'bg-amber-100 text-amber-700' :
                    'bg-gray-100 text-gray-600'
                  }`}>{po.status}</span>
                </td>
                <td className="py-2 text-right font-medium text-gray-800">{fmt(po.total ?? 0)}</td>
              </tr>
            ))}
            {periodPOs.length === 0 && (
              <tr><td colSpan={5} className="py-4 text-center text-gray-400 italic">No purchase orders in this period</td></tr>
            )}
          </tbody>
          {periodPOs.length > 0 && (
            <tfoot>
              <tr className="border-t-2 border-gray-200">
                <td colSpan={4} className="py-2 font-semibold text-gray-700">Total</td>
                <td className="py-2 text-right font-bold text-gray-900">{fmt(totalPOValue)}</td>
              </tr>
            </tfoot>
          )}
        </table>
      </section>

      <section>
        <h2 className="text-sm font-bold text-gray-500 uppercase tracking-widest mb-3">Expense Entries</h2>
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-gray-200">
              <th className="text-left py-2 text-xs font-semibold text-gray-500 uppercase">Date</th>
              <th className="text-left py-2 text-xs font-semibold text-gray-500 uppercase">Category</th>
              <th className="text-left py-2 text-xs font-semibold text-gray-500 uppercase">Description</th>
              <th className="text-right py-2 text-xs font-semibold text-gray-500 uppercase">Amount</th>
            </tr>
          </thead>
          <tbody>
            {periodExp.map((e: any) => (
              <tr key={e.id} className="border-b border-gray-50">
                <td className="py-2 text-gray-500">{fmtDate(e.expense_date)}</td>
                <td className="py-2 capitalize text-gray-600">{e.category?.replace(/_/g, ' ')}</td>
                <td className="py-2 text-gray-700">{e.description}</td>
                <td className="py-2 text-right font-medium text-gray-800">{fmt(e.amount)}</td>
              </tr>
            ))}
            {periodExp.length === 0 && (
              <tr><td colSpan={4} className="py-4 text-center text-gray-400 italic">No expenses in this period</td></tr>
            )}
          </tbody>
          {periodExp.length > 0 && (
            <tfoot>
              <tr className="border-t-2 border-gray-200">
                <td colSpan={3} className="py-2 font-semibold text-gray-700">Total</td>
                <td className="py-2 text-right font-bold text-gray-900">{fmt(totalExpenses)}</td>
              </tr>
            </tfoot>
          )}
        </table>
      </section>
    </div>
  );
}
