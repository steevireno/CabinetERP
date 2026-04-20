import { useEffect, useState } from 'react';
import { Plus, DollarSign, TrendingUp, TrendingDown, Receipt, ShoppingBag, Pencil, Link2 } from 'lucide-react';
import { Layout } from '../../components/layout/Layout';
import { Header } from '../../components/layout/Header';
import { Modal } from '../../components/ui/Modal';
import { invoiceStatusBadge } from '../../components/ui/Badge';
import { InvoiceModal } from './InvoiceModal';
import { AccountingIntegrationsModal } from './AccountingIntegrationsModal';
import { useAuth } from '../../context/AuthContext';
import { supabase } from '../../lib/supabase';
import type { Invoice, Expense, Project } from '../../lib/database.types';

type Tab = 'overview' | 'invoices' | 'expenses';

export function AccountingPage() {
  const { company, profile, loading: authLoading } = useAuth();
  const [tab, setTab] = useState<Tab>('overview');
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [projects, setProjects] = useState<Project[]>([]);
  const [loading, setLoading] = useState(true);
  const [showInvoiceModal, setShowInvoiceModal] = useState(false);
  const [editInvoice, setEditInvoice] = useState<Invoice | null>(null);
  const [showNewExpense, setShowNewExpense] = useState(false);
  const [showIntegrations, setShowIntegrations] = useState(false);

  const [expForm, setExpForm] = useState({
    projectId: '', category: 'materials', description: '', amount: '',
    expenseDate: new Date().toISOString().split('T')[0], notes: '',
  });

  useEffect(() => {
    if (authLoading) return;
    if (!company?.id) { setLoading(false); return; }
    fetchAll();
  }, [company?.id, authLoading]);

  const fetchAll = async () => {
    const [invRes, expRes, projRes] = await Promise.all([
      supabase.from('invoices').select('*').eq('company_id', company!.id).order('created_at', { ascending: false }),
      supabase.from('expenses').select('*').eq('company_id', company!.id).order('expense_date', { ascending: false }),
      supabase.from('projects').select('id, name, client_name').eq('company_id', company!.id),
    ]);
    setInvoices(invRes.data ?? []);
    setExpenses(expRes.data ?? []);
    setProjects(projRes.data ?? []);
    setLoading(false);
  };

  const fmt = (v: number) => new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(v);
  const projName = (id: string | null) => id ? (projects.find(p => p.id === id)?.name ?? '—') : '—';

  const totals = {
    invoiced: invoices.reduce((s, i) => s + i.total, 0),
    paid: invoices.filter(i => i.status === 'paid').reduce((s, i) => s + i.total, 0),
    outstanding: invoices.filter(i => ['sent', 'partial', 'overdue'].includes(i.status)).reduce((s, i) => s + i.balance_due, 0),
    expenses: expenses.reduce((s, e) => s + e.amount, 0),
  };

  const netProfit = totals.paid - totals.expenses;

  const handleInvoiceSaved = (invoice: Invoice) => {
    if (editInvoice) {
      setInvoices(inv => inv.map(i => i.id === invoice.id ? invoice : i));
    } else {
      setInvoices(inv => [invoice, ...inv]);
    }
    setShowInvoiceModal(false);
    setEditInvoice(null);
  };

  const openEdit = (invoice: Invoice) => {
    setEditInvoice(invoice);
    setShowInvoiceModal(true);
  };

  const openNew = () => {
    setEditInvoice(null);
    setShowInvoiceModal(true);
  };

  const createExpense = async () => {
    const { data } = await supabase.from('expenses').insert({
      company_id: company!.id,
      project_id: expForm.projectId || null,
      category: expForm.category,
      description: expForm.description,
      amount: parseFloat(expForm.amount) || 0,
      expense_date: expForm.expenseDate,
      notes: expForm.notes,
      created_by: profile?.id,
    }).select().single();
    if (data) { setExpenses(e => [data, ...e]); setShowNewExpense(false); }
  };

  const updateInvoiceStatus = async (id: string, status: string) => {
    const updates: Partial<Invoice> = { status };
    if (status === 'paid') updates.paid_date = new Date().toISOString().split('T')[0];
    await supabase.from('invoices').update(updates).eq('id', id);
    setInvoices(inv => inv.map(i => i.id === id ? { ...i, ...updates } : i));
  };

  const expenseCategories = ['materials', 'labor', 'equipment', 'overhead', 'subcontractor', 'other'];

  const expenseByCategory = expenseCategories.reduce((acc, cat) => {
    acc[cat] = expenses.filter(e => e.category === cat).reduce((s, e) => s + e.amount, 0);
    return acc;
  }, {} as Record<string, number>);

  const monthlyData = invoices
    .filter(i => i.status === 'paid')
    .reduce((acc, i) => {
      const month = i.issue_date.slice(0, 7);
      acc[month] = (acc[month] ?? 0) + i.total;
      return acc;
    }, {} as Record<string, number>);

  return (
    <Layout>
      <Header
        title="Accounting"
        subtitle="Invoices, expenses, and financial overview"
        actions={
          <div className="flex items-center gap-2">
            <button
              onClick={() => setShowIntegrations(true)}
              className="flex items-center gap-1.5 border border-gray-200 text-gray-700 text-sm px-3 py-2 rounded-lg hover:bg-gray-50 transition-colors"
            >
              <Link2 size={15} /> Integrations
            </button>
            <button onClick={() => setShowNewExpense(true)} className="flex items-center gap-1.5 border border-gray-200 text-gray-700 text-sm px-3 py-2 rounded-lg hover:bg-gray-50">
              <ShoppingBag size={15} /> Log Expense
            </button>
            <button onClick={openNew} className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium px-4 py-2 rounded-lg transition-colors">
              <Plus size={16} /> New Invoice
            </button>
          </div>
        }
      />

      <div className="flex-1 overflow-y-auto px-8 py-6">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
          <div className="bg-white rounded-xl border border-gray-200 p-4 shadow-sm">
            <div className="flex items-center gap-2 mb-1">
              <DollarSign size={16} className="text-blue-500" />
              <span className="text-xs text-gray-500 font-medium">Total Invoiced</span>
            </div>
            <p className="text-2xl font-bold text-gray-900">{fmt(totals.invoiced)}</p>
          </div>
          <div className="bg-emerald-50 rounded-xl border border-emerald-100 p-4 shadow-sm">
            <div className="flex items-center gap-2 mb-1">
              <TrendingUp size={16} className="text-emerald-500" />
              <span className="text-xs text-emerald-600 font-medium">Revenue Collected</span>
            </div>
            <p className="text-2xl font-bold text-emerald-700">{fmt(totals.paid)}</p>
          </div>
          <div className="bg-amber-50 rounded-xl border border-amber-100 p-4 shadow-sm">
            <div className="flex items-center gap-2 mb-1">
              <Receipt size={16} className="text-amber-500" />
              <span className="text-xs text-amber-600 font-medium">Outstanding</span>
            </div>
            <p className="text-2xl font-bold text-amber-700">{fmt(totals.outstanding)}</p>
          </div>
          <div className={`rounded-xl border p-4 shadow-sm ${netProfit >= 0 ? 'bg-blue-50 border-blue-100' : 'bg-red-50 border-red-100'}`}>
            <div className="flex items-center gap-2 mb-1">
              {netProfit >= 0 ? <TrendingUp size={16} className="text-blue-500" /> : <TrendingDown size={16} className="text-red-500" />}
              <span className={`text-xs font-medium ${netProfit >= 0 ? 'text-blue-600' : 'text-red-600'}`}>Net P&L</span>
            </div>
            <p className={`text-2xl font-bold ${netProfit >= 0 ? 'text-blue-700' : 'text-red-700'}`}>{fmt(netProfit)}</p>
          </div>
        </div>

        <div className="flex gap-1 mb-6">
          {(['overview', 'invoices', 'expenses'] as Tab[]).map(t => (
            <button
              key={t}
              onClick={() => setTab(t)}
              className={`px-4 py-1.5 text-sm font-medium rounded-lg transition-colors capitalize ${tab === t ? 'bg-blue-600 text-white' : 'text-gray-500 hover:text-gray-700 hover:bg-gray-100'}`}
            >
              {t}
            </button>
          ))}
        </div>

        {loading ? (
          <div className="flex items-center justify-center h-48"><div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div></div>
        ) : tab === 'overview' ? (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="bg-white rounded-xl border border-gray-200 p-6">
              <h3 className="font-semibold text-gray-900 mb-4">Revenue by Month</h3>
              {Object.keys(monthlyData).length === 0 ? (
                <p className="text-gray-400 text-sm">No paid invoices yet</p>
              ) : (
                <div className="space-y-2">
                  {Object.entries(monthlyData).sort(([a], [b]) => b.localeCompare(a)).slice(0, 6).map(([month, value]) => (
                    <div key={month} className="flex items-center gap-3">
                      <span className="text-xs text-gray-500 w-16">{new Date(month + '-01').toLocaleDateString('en-US', { month: 'short', year: '2-digit' })}</span>
                      <div className="flex-1 bg-gray-100 rounded-full h-2 overflow-hidden">
                        <div className="bg-emerald-500 h-full rounded-full" style={{ width: `${(value / Math.max(...Object.values(monthlyData))) * 100}%` }} />
                      </div>
                      <span className="text-xs font-semibold text-gray-700 w-20 text-right">{fmt(value)}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
            <div className="bg-white rounded-xl border border-gray-200 p-6">
              <h3 className="font-semibold text-gray-900 mb-4">Expenses by Category</h3>
              {totals.expenses === 0 ? (
                <p className="text-gray-400 text-sm">No expenses logged yet</p>
              ) : (
                <div className="space-y-2">
                  {Object.entries(expenseByCategory).filter(([, v]) => v > 0).sort(([, a], [, b]) => b - a).map(([cat, val]) => (
                    <div key={cat} className="flex items-center gap-3">
                      <span className="text-xs text-gray-500 w-24 capitalize">{cat}</span>
                      <div className="flex-1 bg-gray-100 rounded-full h-2 overflow-hidden">
                        <div className="bg-red-400 h-full rounded-full" style={{ width: `${(val / totals.expenses) * 100}%` }} />
                      </div>
                      <span className="text-xs font-semibold text-gray-700 w-20 text-right">{fmt(val)}</span>
                    </div>
                  ))}
                  <div className="pt-2 border-t border-gray-100 flex justify-between">
                    <span className="text-xs font-semibold text-gray-700">Total Expenses</span>
                    <span className="text-xs font-bold text-red-600">{fmt(totals.expenses)}</span>
                  </div>
                </div>
              )}
            </div>
          </div>
        ) : tab === 'invoices' ? (
          <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
            <table className="w-full text-sm">
              <thead className="bg-gray-50 border-b border-gray-200">
                <tr>
                  <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500">Invoice #</th>
                  <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500">Client</th>
                  <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500">Project</th>
                  <th className="text-center px-4 py-3 text-xs font-semibold text-gray-500">Status</th>
                  <th className="text-right px-4 py-3 text-xs font-semibold text-gray-500">Total</th>
                  <th className="text-right px-4 py-3 text-xs font-semibold text-gray-500">Balance</th>
                  <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500">Due</th>
                  <th className="text-center px-4 py-3 text-xs font-semibold text-gray-500">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {invoices.length === 0 ? (
                  <tr><td colSpan={8} className="px-4 py-12 text-center text-gray-400">No invoices yet</td></tr>
                ) : invoices.map(inv => (
                  <tr key={inv.id} className="hover:bg-gray-50">
                    <td className="px-4 py-3 font-semibold text-gray-900">{inv.invoice_number}</td>
                    <td className="px-4 py-3 text-gray-700">{inv.client_name}</td>
                    <td className="px-4 py-3 text-gray-500 text-xs">{projName(inv.project_id)}</td>
                    <td className="px-4 py-3 text-center">{invoiceStatusBadge(inv.status)}</td>
                    <td className="px-4 py-3 text-right font-semibold text-gray-900">{fmt(inv.total)}</td>
                    <td className="px-4 py-3 text-right text-gray-600">{fmt(inv.balance_due)}</td>
                    <td className="px-4 py-3 text-gray-500 text-xs">{inv.due_date ? new Date(inv.due_date).toLocaleDateString() : '—'}</td>
                    <td className="px-4 py-3">
                      <div className="flex items-center justify-center gap-1.5">
                        <button
                          onClick={() => openEdit(inv)}
                          className="flex items-center gap-1 text-xs text-gray-500 border border-gray-200 px-2 py-1 rounded-lg hover:bg-gray-100 transition-colors"
                        >
                          <Pencil size={11} /> Edit
                        </button>
                        {inv.status === 'draft' && (
                          <button onClick={() => updateInvoiceStatus(inv.id, 'sent')} className="text-xs bg-blue-50 text-blue-600 px-2 py-1 rounded-lg hover:bg-blue-100">Send</button>
                        )}
                        {inv.status === 'sent' && (
                          <button onClick={() => updateInvoiceStatus(inv.id, 'paid')} className="text-xs bg-emerald-50 text-emerald-600 px-2 py-1 rounded-lg hover:bg-emerald-100">Mark Paid</button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
            <table className="w-full text-sm">
              <thead className="bg-gray-50 border-b border-gray-200">
                <tr>
                  <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500">Date</th>
                  <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500">Description</th>
                  <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500">Project</th>
                  <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500">Category</th>
                  <th className="text-right px-4 py-3 text-xs font-semibold text-gray-500">Amount</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {expenses.length === 0 ? (
                  <tr><td colSpan={5} className="px-4 py-12 text-center text-gray-400">No expenses yet</td></tr>
                ) : expenses.map(exp => (
                  <tr key={exp.id} className="hover:bg-gray-50">
                    <td className="px-4 py-3 text-gray-500 text-xs">{new Date(exp.expense_date).toLocaleDateString()}</td>
                    <td className="px-4 py-3 text-gray-800 font-medium">{exp.description}</td>
                    <td className="px-4 py-3 text-gray-500 text-xs">{projName(exp.project_id)}</td>
                    <td className="px-4 py-3">
                      <span className="text-xs bg-gray-100 text-gray-600 px-2 py-0.5 rounded-full capitalize">{exp.category}</span>
                    </td>
                    <td className="px-4 py-3 text-right font-semibold text-red-600">{fmt(exp.amount)}</td>
                  </tr>
                ))}
              </tbody>
              {expenses.length > 0 && (
                <tfoot className="bg-gray-50 border-t border-gray-200">
                  <tr>
                    <td colSpan={4} className="px-4 py-3 text-sm font-semibold text-gray-700 text-right">Total:</td>
                    <td className="px-4 py-3 text-right text-sm font-bold text-red-600">{fmt(totals.expenses)}</td>
                  </tr>
                </tfoot>
              )}
            </table>
          </div>
        )}
      </div>

      <InvoiceModal
        open={showInvoiceModal}
        onClose={() => { setShowInvoiceModal(false); setEditInvoice(null); }}
        onSaved={handleInvoiceSaved}
        companyId={company?.id ?? ''}
        createdBy={profile?.id}
        projects={projects}
        editInvoice={editInvoice}
      />

      <AccountingIntegrationsModal
        open={showIntegrations}
        onClose={() => setShowIntegrations(false)}
        invoices={invoices}
        expenses={expenses}
        companyName={company?.name ?? 'company'}
      />

      <Modal open={showNewExpense} onClose={() => setShowNewExpense(false)} title="Log Expense" size="md">
        <div className="p-6 space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Description *</label>
            <input type="text" value={expForm.description} onChange={e => setExpForm(f => ({ ...f, description: e.target.value }))} className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Amount ($) *</label>
              <input type="number" value={expForm.amount} onChange={e => setExpForm(f => ({ ...f, amount: e.target.value }))} className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Category</label>
              <select value={expForm.category} onChange={e => setExpForm(f => ({ ...f, category: e.target.value }))} className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500">
                {expenseCategories.map(c => <option key={c} value={c} className="capitalize">{c}</option>)}
              </select>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Date</label>
              <input type="date" value={expForm.expenseDate} onChange={e => setExpForm(f => ({ ...f, expenseDate: e.target.value }))} className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Project</label>
              <select value={expForm.projectId} onChange={e => setExpForm(f => ({ ...f, projectId: e.target.value }))} className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500">
                <option value="">No project</option>
                {projects.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
              </select>
            </div>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Notes</label>
            <input type="text" value={expForm.notes} onChange={e => setExpForm(f => ({ ...f, notes: e.target.value }))} className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
          </div>
          <div className="flex justify-end gap-3">
            <button onClick={() => setShowNewExpense(false)} className="px-4 py-2 text-sm text-gray-600 border border-gray-200 rounded-lg hover:bg-gray-50">Cancel</button>
            <button onClick={createExpense} disabled={!expForm.description || !expForm.amount} className="px-4 py-2 text-sm bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50">Log Expense</button>
          </div>
        </div>
      </Modal>
    </Layout>
  );
}
