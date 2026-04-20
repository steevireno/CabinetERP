import { useEffect, useState } from 'react';
import { Plus, Trash2, Download } from 'lucide-react';
import { Modal } from '../../components/ui/Modal';
import { supabase } from '../../lib/supabase';
import type { Invoice, InvoiceLineItem, BomItem, Project } from '../../lib/database.types';

interface LineItem {
  id?: string;
  description: string;
  quantity: string;
  unitPrice: string;
}

interface InvoiceFormState {
  projectId: string;
  clientName: string;
  clientEmail: string;
  invoiceNumber: string;
  issueDate: string;
  dueDate: string;
  taxRate: string;
  notes: string;
  lineItems: LineItem[];
}

interface Props {
  open: boolean;
  onClose: () => void;
  onSaved: (invoice: Invoice) => void;
  companyId: string;
  createdBy: string | undefined;
  projects: Project[];
  editInvoice?: Invoice | null;
}

const defaultForm = (): InvoiceFormState => ({
  projectId: '',
  clientName: '',
  clientEmail: '',
  invoiceNumber: '',
  issueDate: new Date().toISOString().split('T')[0],
  dueDate: '',
  taxRate: '0',
  notes: '',
  lineItems: [{ description: '', quantity: '1', unitPrice: '' }],
});

export function InvoiceModal({ open, onClose, onSaved, companyId, createdBy, projects, editInvoice }: Props) {
  const [form, setForm] = useState<InvoiceFormState>(defaultForm());
  const [bomItems, setBomItems] = useState<BomItem[]>([]);
  const [loadingBom, setLoadingBom] = useState(false);
  const [saving, setSaving] = useState(false);

  const isEdit = !!editInvoice;

  useEffect(() => {
    if (!open) return;
    if (editInvoice) {
      loadEditData();
    } else {
      setForm(defaultForm());
      setBomItems([]);
    }
  }, [open, editInvoice]);

  const loadEditData = async () => {
    if (!editInvoice) return;
    const { data: lineItems } = await supabase
      .from('invoice_line_items')
      .select('*')
      .eq('invoice_id', editInvoice.id)
      .order('created_at');

    setForm({
      projectId: editInvoice.project_id ?? '',
      clientName: editInvoice.client_name,
      clientEmail: editInvoice.client_email ?? '',
      invoiceNumber: editInvoice.invoice_number,
      issueDate: editInvoice.issue_date,
      dueDate: editInvoice.due_date ?? '',
      taxRate: String((editInvoice.tax_rate * 100).toFixed(2)),
      notes: editInvoice.notes ?? '',
      lineItems: (lineItems ?? []).map(li => ({
        id: li.id,
        description: li.description,
        quantity: String(li.quantity),
        unitPrice: String(li.unit_price),
      })),
    });

    if (editInvoice.project_id) {
      fetchBomForProject(editInvoice.project_id);
    }
  };

  const fetchBomForProject = async (projectId: string) => {
    setLoadingBom(true);
    const { data } = await supabase
      .from('bom_items')
      .select('*')
      .eq('project_id', projectId)
      .order('category');
    setBomItems(data ?? []);
    setLoadingBom(false);
  };

  const handleProjectChange = async (projectId: string) => {
    const proj = projects.find(p => p.id === projectId);
    setForm(f => ({
      ...f,
      projectId,
      clientName: proj?.client_name ?? f.clientName,
    }));
    setBomItems([]);
    if (projectId) {
      fetchBomForProject(projectId);
    }
  };

  const importBomItems = () => {
    const bomLineItems: LineItem[] = bomItems.map(b => ({
      description: `${b.description}${b.category ? ` (${b.category})` : ''}`,
      quantity: String(b.quantity),
      unitPrice: String(b.unit_cost),
    }));
    setForm(f => ({
      ...f,
      lineItems: [
        ...f.lineItems.filter(li => li.description.trim()),
        ...bomLineItems,
      ],
    }));
  };

  const subtotal = form.lineItems.reduce(
    (s, li) => s + (parseFloat(li.quantity) || 1) * (parseFloat(li.unitPrice) || 0),
    0
  );
  const taxAmount = subtotal * (parseFloat(form.taxRate) / 100 || 0);
  const total = subtotal + taxAmount;

  const fmt = (v: number) =>
    new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(v);

  const handleSave = async () => {
    if (!form.clientName) return;
    setSaving(true);

    const payload = {
      company_id: companyId,
      project_id: form.projectId || null,
      invoice_number: form.invoiceNumber || `INV-${Date.now()}`,
      client_name: form.clientName,
      client_email: form.clientEmail,
      status: editInvoice?.status ?? 'draft',
      issue_date: form.issueDate,
      due_date: form.dueDate || null,
      subtotal,
      tax_rate: parseFloat(form.taxRate) / 100 || 0,
      tax_amount: taxAmount,
      total,
      balance_due: editInvoice ? total - (editInvoice.amount_paid ?? 0) : total,
      amount_paid: editInvoice?.amount_paid ?? 0,
      notes: form.notes,
      created_by: createdBy,
      updated_at: new Date().toISOString(),
    };

    let invoiceId: string;
    let savedInvoice: Invoice;

    if (isEdit && editInvoice) {
      const { data } = await supabase
        .from('invoices')
        .update(payload)
        .eq('id', editInvoice.id)
        .select()
        .single();
      if (!data) { setSaving(false); return; }
      savedInvoice = data;
      invoiceId = editInvoice.id;

      await supabase.from('invoice_line_items').delete().eq('invoice_id', invoiceId);
    } else {
      const { data } = await supabase.from('invoices').insert(payload).select().single();
      if (!data) { setSaving(false); return; }
      savedInvoice = data;
      invoiceId = data.id;
    }

    const validItems = form.lineItems.filter(li => li.description.trim());
    if (validItems.length > 0) {
      await supabase.from('invoice_line_items').insert(
        validItems.map(li => ({
          invoice_id: invoiceId,
          company_id: companyId,
          description: li.description,
          quantity: parseFloat(li.quantity) || 1,
          unit_price: parseFloat(li.unitPrice) || 0,
          total: (parseFloat(li.quantity) || 1) * (parseFloat(li.unitPrice) || 0),
        }))
      );
    }

    setSaving(false);
    onSaved(savedInvoice);
  };

  const updateItem = (idx: number, field: keyof LineItem, value: string) => {
    setForm(f => ({
      ...f,
      lineItems: f.lineItems.map((li, i) => i === idx ? { ...li, [field]: value } : li),
    }));
  };

  const removeItem = (idx: number) => {
    setForm(f => ({ ...f, lineItems: f.lineItems.filter((_, i) => i !== idx) }));
  };

  const addItem = () => {
    setForm(f => ({ ...f, lineItems: [...f.lineItems, { description: '', quantity: '1', unitPrice: '' }] }));
  };

  return (
    <Modal open={open} onClose={onClose} title={isEdit ? 'Edit Invoice' : 'New Invoice'} size="lg">
      <div className="p-6 space-y-4 max-h-[80vh] overflow-y-auto">
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Invoice Number</label>
            <input
              type="text"
              value={form.invoiceNumber}
              onChange={e => setForm(f => ({ ...f, invoiceNumber: e.target.value }))}
              placeholder={`INV-${Date.now()}`}
              className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Project</label>
            <select
              value={form.projectId}
              onChange={e => handleProjectChange(e.target.value)}
              className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="">No project</option>
              {projects.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
            </select>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Client Name *</label>
            <input
              type="text"
              value={form.clientName}
              onChange={e => setForm(f => ({ ...f, clientName: e.target.value }))}
              className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Client Email</label>
            <input
              type="email"
              value={form.clientEmail}
              onChange={e => setForm(f => ({ ...f, clientEmail: e.target.value }))}
              className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
        </div>

        <div className="grid grid-cols-3 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Issue Date</label>
            <input
              type="date"
              value={form.issueDate}
              onChange={e => setForm(f => ({ ...f, issueDate: e.target.value }))}
              className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Due Date</label>
            <input
              type="date"
              value={form.dueDate}
              onChange={e => setForm(f => ({ ...f, dueDate: e.target.value }))}
              className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Tax Rate (%)</label>
            <input
              type="number"
              value={form.taxRate}
              onChange={e => setForm(f => ({ ...f, taxRate: e.target.value }))}
              className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
        </div>

        <div>
          <div className="flex items-center justify-between mb-2">
            <label className="block text-sm font-medium text-gray-700">Line Items</label>
            {form.projectId && bomItems.length > 0 && (
              <button
                onClick={importBomItems}
                disabled={loadingBom}
                className="flex items-center gap-1.5 text-xs text-emerald-700 bg-emerald-50 border border-emerald-200 px-2.5 py-1 rounded-lg hover:bg-emerald-100 transition-colors disabled:opacity-50"
              >
                <Download size={12} />
                Import BOM ({bomItems.length} items)
              </button>
            )}
            {form.projectId && loadingBom && (
              <span className="text-xs text-gray-400">Loading BOM...</span>
            )}
            {form.projectId && !loadingBom && bomItems.length === 0 && (
              <span className="text-xs text-gray-400">No BOM items for this project</span>
            )}
          </div>

          <div className="space-y-2">
            <div className="grid grid-cols-12 gap-2 px-1">
              <span className="col-span-6 text-xs font-medium text-gray-500">Description</span>
              <span className="col-span-2 text-xs font-medium text-gray-500">Qty</span>
              <span className="col-span-3 text-xs font-medium text-gray-500">Unit Price</span>
              <span className="col-span-1" />
            </div>
            {form.lineItems.map((li, idx) => (
              <div key={idx} className="grid grid-cols-12 gap-2 items-center">
                <input
                  type="text"
                  placeholder="Description"
                  value={li.description}
                  onChange={e => updateItem(idx, 'description', e.target.value)}
                  className="col-span-6 border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
                <input
                  type="number"
                  placeholder="Qty"
                  value={li.quantity}
                  onChange={e => updateItem(idx, 'quantity', e.target.value)}
                  className="col-span-2 border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
                <input
                  type="number"
                  placeholder="Price"
                  value={li.unitPrice}
                  onChange={e => updateItem(idx, 'unitPrice', e.target.value)}
                  className="col-span-3 border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
                <button
                  onClick={() => removeItem(idx)}
                  className="col-span-1 flex items-center justify-center text-gray-300 hover:text-red-500 transition-colors"
                >
                  <Trash2 size={14} />
                </button>
              </div>
            ))}
            <button
              onClick={addItem}
              className="flex items-center gap-1.5 text-xs text-blue-600 hover:text-blue-700 font-medium mt-1"
            >
              <Plus size={13} /> Add line item
            </button>
          </div>

          <div className="mt-4 pt-3 border-t border-gray-100 space-y-1 text-sm">
            <div className="flex justify-between text-gray-500">
              <span>Subtotal</span>
              <span>{fmt(subtotal)}</span>
            </div>
            {parseFloat(form.taxRate) > 0 && (
              <div className="flex justify-between text-gray-500">
                <span>Tax ({form.taxRate}%)</span>
                <span>{fmt(taxAmount)}</span>
              </div>
            )}
            <div className="flex justify-between font-semibold text-gray-900 pt-1 border-t border-gray-100">
              <span>Total</span>
              <span>{fmt(total)}</span>
            </div>
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Notes</label>
          <textarea
            value={form.notes}
            onChange={e => setForm(f => ({ ...f, notes: e.target.value }))}
            rows={2}
            className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none"
          />
        </div>

        <div className="flex justify-end gap-3 pt-2">
          <button
            onClick={onClose}
            className="px-4 py-2 text-sm text-gray-600 border border-gray-200 rounded-lg hover:bg-gray-50"
          >
            Cancel
          </button>
          <button
            onClick={handleSave}
            disabled={!form.clientName || saving}
            className="px-4 py-2 text-sm bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50"
          >
            {saving ? 'Saving...' : isEdit ? 'Save Changes' : 'Create Invoice'}
          </button>
        </div>
      </div>
    </Modal>
  );
}
