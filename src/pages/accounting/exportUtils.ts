import type { Invoice, Expense } from '../../lib/database.types';

function downloadFile(content: string, filename: string, mimeType: string) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

function escapeCSV(val: unknown): string {
  if (val === null || val === undefined) return '';
  const s = String(val);
  if (s.includes(',') || s.includes('"') || s.includes('\n')) {
    return `"${s.replace(/"/g, '""')}"`;
  }
  return s;
}

function buildCSVRows(headers: string[], rows: unknown[][]): string {
  const lines = [headers.join(',')];
  for (const row of rows) {
    lines.push(row.map(escapeCSV).join(','));
  }
  return lines.join('\n');
}

const fmtDate = (d: string | null | undefined) => d ? d.split('T')[0] : '';
const fmtAmt = (n: number) => n.toFixed(2);

function buildInvoiceCSV(invoices: Invoice[]): string {
  const headers = [
    'Invoice #', 'Client Name', 'Client Email', 'Status',
    'Issue Date', 'Due Date', 'Paid Date',
    'Subtotal', 'Tax Rate (%)', 'Tax Amount', 'Discount', 'Total', 'Amount Paid', 'Balance Due',
    'Notes',
  ];
  const rows = invoices.map(inv => [
    inv.invoice_number,
    inv.client_name,
    inv.client_email ?? '',
    inv.status,
    fmtDate(inv.issue_date),
    fmtDate(inv.due_date),
    fmtDate(inv.paid_date),
    fmtAmt(inv.subtotal),
    fmtAmt(inv.tax_rate ?? 0),
    fmtAmt(inv.tax_amount ?? 0),
    fmtAmt(inv.discount ?? 0),
    fmtAmt(inv.total),
    fmtAmt(inv.amount_paid ?? 0),
    fmtAmt(inv.balance_due ?? 0),
    inv.notes ?? '',
  ]);
  return buildCSVRows(headers, rows);
}

function buildExpenseCSV(expenses: Expense[]): string {
  const headers = [
    'Date', 'Description', 'Category', 'Amount', 'Notes',
  ];
  const rows = expenses.map(exp => [
    fmtDate(exp.expense_date),
    exp.description,
    exp.category,
    fmtAmt(exp.amount),
    exp.notes ?? '',
  ]);
  return buildCSVRows(headers, rows);
}

export function exportToExcel(
  type: 'invoices' | 'expenses' | 'both',
  invoices: Invoice[],
  expenses: Expense[],
  companyName: string,
) {
  const slug = companyName.replace(/\s+/g, '_').toLowerCase();
  const date = new Date().toISOString().split('T')[0];

  if (type === 'invoices' || type === 'both') {
    downloadFile(buildInvoiceCSV(invoices), `${slug}_invoices_${date}.csv`, 'text/csv;charset=utf-8;');
  }
  if (type === 'expenses' || type === 'both') {
    downloadFile(buildExpenseCSV(expenses), `${slug}_expenses_${date}.csv`, 'text/csv;charset=utf-8;');
  }
}

function buildInvoiceIIF(invoices: Invoice[], companyName: string): string {
  const lines: string[] = [];

  lines.push('!TRNS\tTRNSTYPE\tDATE\tACCNT\tNAME\tAMOUNT\tDOCNUM\tMEMO');
  lines.push('!SPL\tTRNSTYPE\tDATE\tACCNT\tNAME\tAMOUNT\tMEMO');
  lines.push('!ENDTRNS');

  for (const inv of invoices) {
    const date = inv.issue_date ? inv.issue_date.replace(/-/g, '/') : new Date().toLocaleDateString('en-US');
    const amount = inv.total.toFixed(2);
    const balanceNeg = (-inv.total).toFixed(2);

    lines.push(
      `TRNS\tINVOICE\t${date}\tAccounts Receivable\t${inv.client_name}\t${amount}\t${inv.invoice_number}\t${inv.notes ?? ''}`
    );
    lines.push(
      `SPL\tINVOICE\t${date}\tServices\t${inv.client_name}\t${balanceNeg}\t${inv.invoice_number}`
    );
    lines.push('ENDTRNS');
  }

  return lines.join('\n');
}

function buildExpenseIIF(expenses: Expense[], companyName: string): string {
  const lines: string[] = [];

  lines.push('!TRNS\tTRNSTYPE\tDATE\tACCNT\tNAME\tAMOUNT\tMEMO');
  lines.push('!SPL\tTRNSTYPE\tDATE\tACCNT\tNAME\tAMOUNT\tMEMO');
  lines.push('!ENDTRNS');

  const categoryAccountMap: Record<string, string> = {
    materials: 'Materials & Supplies',
    labor: 'Labor Costs',
    equipment: 'Equipment',
    overhead: 'Overhead',
    subcontractor: 'Subcontractor Costs',
    other: 'Other Expenses',
  };

  for (const exp of expenses) {
    const date = exp.expense_date ? exp.expense_date.replace(/-/g, '/') : new Date().toLocaleDateString('en-US');
    const amount = (-exp.amount).toFixed(2);
    const acct = categoryAccountMap[exp.category] ?? 'Other Expenses';

    lines.push(
      `TRNS\tCHECK\t${date}\tChecking\t\t${(-exp.amount).toFixed(2)}\t${exp.description}`
    );
    lines.push(
      `SPL\tCHECK\t${date}\t${acct}\t\t${exp.amount.toFixed(2)}\t${exp.description}`
    );
    lines.push('ENDTRNS');
  }

  return lines.join('\n');
}

export function exportToQBDesktop(
  type: 'invoices' | 'expenses',
  invoices: Invoice[],
  expenses: Expense[],
  companyName: string,
) {
  const slug = companyName.replace(/\s+/g, '_').toLowerCase();
  const date = new Date().toISOString().split('T')[0];

  if (type === 'invoices') {
    downloadFile(
      buildInvoiceIIF(invoices, companyName),
      `${slug}_invoices_${date}.iif`,
      'text/plain;charset=utf-8;',
    );
  } else {
    downloadFile(
      buildExpenseIIF(expenses, companyName),
      `${slug}_expenses_${date}.iif`,
      'text/plain;charset=utf-8;',
    );
  }
}
