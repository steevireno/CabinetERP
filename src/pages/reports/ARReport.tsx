import { fmt, fmtDate, filterByDate } from './types';
import type { ReportData } from './types';
import { ReportHeader } from './ReportHeader';
import { AlertCircle } from 'lucide-react';

interface Props { data: ReportData }

const STATUS_ORDER = ['overdue', 'partial', 'sent', 'draft', 'paid', 'cancelled'];

export function ARReport({ data }: Props) {
  const { invoices, dateRange, company } = data;

  const open = invoices.filter((i: any) => ['sent', 'partial', 'overdue', 'draft'].includes(i.status));
  const periodInv = filterByDate(invoices, 'issue_date', dateRange.from, dateRange.to);

  const totalOutstanding = open.reduce((s: number, i: any) => s + (i.balance_due ?? 0), 0);
  const totalOverdue = open.filter((i: any) => i.status === 'overdue').reduce((s: number, i: any) => s + (i.balance_due ?? 0), 0);
  const totalPaid = invoices.filter((i: any) => i.status === 'paid').reduce((s: number, i: any) => s + (i.total ?? 0), 0);

  const today = new Date();
  const aging = {
    current: open.filter((i: any) => {
      if (!i.due_date) return true;
      return new Date(i.due_date) >= today;
    }),
    '1-30': open.filter((i: any) => {
      if (!i.due_date) return false;
      const d = (today.getTime() - new Date(i.due_date).getTime()) / 86400000;
      return d > 0 && d <= 30;
    }),
    '31-60': open.filter((i: any) => {
      if (!i.due_date) return false;
      const d = (today.getTime() - new Date(i.due_date).getTime()) / 86400000;
      return d > 30 && d <= 60;
    }),
    '61-90': open.filter((i: any) => {
      if (!i.due_date) return false;
      const d = (today.getTime() - new Date(i.due_date).getTime()) / 86400000;
      return d > 60 && d <= 90;
    }),
    '90+': open.filter((i: any) => {
      if (!i.due_date) return false;
      const d = (today.getTime() - new Date(i.due_date).getTime()) / 86400000;
      return d > 90;
    }),
  };

  const sorted = [...periodInv].sort((a: any, b: any) =>
    STATUS_ORDER.indexOf(a.status) - STATUS_ORDER.indexOf(b.status)
  );

  return (
    <div className="max-w-4xl mx-auto bg-white rounded-xl border border-gray-200 shadow-sm p-8 print:shadow-none print:border-none print:rounded-none print:max-w-none">
      <ReportHeader title="Accounts Receivable" subtitle="Outstanding and collected invoices" company={company} dateRange={dateRange} />

      <div className="grid grid-cols-3 gap-4 mb-8">
        {[
          { label: 'Total Outstanding', value: fmt(totalOutstanding), color: 'text-amber-600' },
          { label: 'Total Overdue', value: fmt(totalOverdue), color: 'text-red-600' },
          { label: 'Total Collected (All Time)', value: fmt(totalPaid), color: 'text-emerald-600' },
        ].map(({ label, value, color }) => (
          <div key={label} className="bg-gray-50 rounded-lg p-4 border border-gray-100">
            <p className="text-xs text-gray-500 font-semibold uppercase tracking-wide mb-1">{label}</p>
            <p className={`text-xl font-bold ${color}`}>{value}</p>
          </div>
        ))}
      </div>

      <section className="mb-8">
        <h2 className="text-sm font-bold text-gray-500 uppercase tracking-widest mb-3">Aging Summary</h2>
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-gray-200">
              {['Current', '1-30 Days', '31-60 Days', '61-90 Days', '90+ Days'].map(h => (
                <th key={h} className="text-right py-2 text-xs font-semibold text-gray-500 uppercase first:text-left">{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            <tr className="border-b border-gray-100">
              {Object.values(aging).map((bucket, i) => (
                <td key={i} className={`py-3 font-semibold ${i === 0 ? 'text-left' : 'text-right'} ${i > 0 && bucket.length > 0 ? 'text-red-600' : 'text-gray-800'}`}>
                  {fmt(bucket.reduce((s: number, inv: any) => s + (inv.balance_due ?? 0), 0))}
                </td>
              ))}
            </tr>
            <tr>
              {Object.values(aging).map((bucket, i) => (
                <td key={i} className={`py-1 text-xs text-gray-400 ${i === 0 ? 'text-left' : 'text-right'}`}>
                  {bucket.length} invoice{bucket.length !== 1 ? 's' : ''}
                </td>
              ))}
            </tr>
          </tbody>
        </table>
      </section>

      <section>
        <h2 className="text-sm font-bold text-gray-500 uppercase tracking-widest mb-3">Invoice Detail</h2>
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-gray-200">
              <th className="text-left py-2 text-xs font-semibold text-gray-500 uppercase">Invoice #</th>
              <th className="text-left py-2 text-xs font-semibold text-gray-500 uppercase">Client</th>
              <th className="text-left py-2 text-xs font-semibold text-gray-500 uppercase">Issued</th>
              <th className="text-left py-2 text-xs font-semibold text-gray-500 uppercase">Due</th>
              <th className="text-left py-2 text-xs font-semibold text-gray-500 uppercase">Status</th>
              <th className="text-right py-2 text-xs font-semibold text-gray-500 uppercase">Total</th>
              <th className="text-right py-2 text-xs font-semibold text-gray-500 uppercase">Balance</th>
            </tr>
          </thead>
          <tbody>
            {sorted.map((inv: any) => (
              <tr key={inv.id} className="border-b border-gray-50">
                <td className="py-2 text-gray-700">{inv.invoice_number}</td>
                <td className="py-2 text-gray-700">{inv.client_name}</td>
                <td className="py-2 text-gray-500">{fmtDate(inv.issue_date)}</td>
                <td className="py-2 text-gray-500">{fmtDate(inv.due_date)}</td>
                <td className="py-2">
                  <span className={`px-2 py-0.5 rounded text-xs font-medium capitalize ${
                    inv.status === 'paid' ? 'bg-emerald-100 text-emerald-700' :
                    inv.status === 'overdue' ? 'bg-red-100 text-red-700' :
                    inv.status === 'partial' ? 'bg-amber-100 text-amber-700' :
                    inv.status === 'sent' ? 'bg-blue-100 text-blue-700' :
                    'bg-gray-100 text-gray-600'
                  }`}>{inv.status}</span>
                </td>
                <td className="py-2 text-right text-gray-700">{fmt(inv.total)}</td>
                <td className={`py-2 text-right font-medium ${inv.balance_due > 0 ? 'text-amber-700' : 'text-emerald-600'}`}>
                  {fmt(inv.balance_due ?? 0)}
                </td>
              </tr>
            ))}
            {sorted.length === 0 && (
              <tr><td colSpan={7} className="py-4 text-center text-gray-400 italic">No invoices in this period</td></tr>
            )}
          </tbody>
          {sorted.length > 0 && (
            <tfoot>
              <tr className="border-t-2 border-gray-200">
                <td colSpan={5} className="py-2 font-semibold text-gray-700">Totals</td>
                <td className="py-2 text-right font-bold text-gray-900">{fmt(sorted.reduce((s: number, i: any) => s + i.total, 0))}</td>
                <td className="py-2 text-right font-bold text-amber-700">{fmt(sorted.reduce((s: number, i: any) => s + (i.balance_due ?? 0), 0))}</td>
              </tr>
            </tfoot>
          )}
        </table>
      </section>
    </div>
  );
}
