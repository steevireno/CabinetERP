import type { Company } from '../../lib/database.types';

export type ReportType = 'dashboard' | 'pl' | 'ar' | 'ap' | 'production' | 'expenses' | 'job_profitability' | 'custom';

export interface ReportData {
  invoices: any[];
  expenses: any[];
  projects: any[];
  purchaseOrders: any[];
  shopJobs: any[];
  dateRange: { from: string; to: string };
  company: Company;
}

export const fmt = (v: number) =>
  new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(v);

export const fmtDate = (d: string | null) =>
  d ? new Date(d).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) : '—';

export function filterByDate<T extends { created_at?: string; issue_date?: string; expense_date?: string }>(
  items: T[],
  dateField: keyof T,
  from: string,
  to: string
): T[] {
  const f = new Date(from);
  const t = new Date(to);
  t.setHours(23, 59, 59, 999);
  return items.filter(item => {
    const raw = item[dateField] as string | undefined;
    if (!raw) return false;
    const d = new Date(raw);
    return d >= f && d <= t;
  });
}
