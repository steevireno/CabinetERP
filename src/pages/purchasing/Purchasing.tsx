import { useEffect, useState } from 'react';
import { Plus, Search, ShoppingCart, Truck, Mail, Building2, Phone, ChevronDown, ChevronRight, Trash2, Pencil, Check, X } from 'lucide-react';
import { Layout } from '../../components/layout/Layout';
import { Header } from '../../components/layout/Header';
import { Modal } from '../../components/ui/Modal';
import { poStatusBadge } from '../../components/ui/Badge';
import { useAuth } from '../../context/AuthContext';
import { supabase } from '../../lib/supabase';
import type { PurchaseOrder, Vendor, Project, PoLineItem } from '../../lib/database.types';

type Tab = 'purchase_orders' | 'vendors';

type EditingLineItem = {
  id: string | null;
  poId: string;
  description: string;
  quantity: string;
  unit: string;
  unitCost: string;
};

const emptyLineItem = (poId: string): EditingLineItem => ({
  id: null,
  poId,
  description: '',
  quantity: '1',
  unit: 'ea',
  unitCost: '0',
});

export function PurchasingPage() {
  const { company, profile, loading: authLoading } = useAuth();
  const [tab, setTab] = useState<Tab>('purchase_orders');
  const [pos, setPos] = useState<PurchaseOrder[]>([]);
  const [vendors, setVendors] = useState<Vendor[]>([]);
  const [projects, setProjects] = useState<Project[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [showNewPO, setShowNewPO] = useState(false);
  const [showNewVendor, setShowNewVendor] = useState(false);
  const [expandedPO, setExpandedPO] = useState<string | null>(null);
  const [poLineItems, setPoLineItems] = useState<Record<string, PoLineItem[]>>({});
  const [editingLineItem, setEditingLineItem] = useState<EditingLineItem | null>(null);

  const [poForm, setPoForm] = useState({ vendorId: '', projectId: '', poNumber: '', issuedDate: new Date().toISOString().split('T')[0], expectedDate: '', notes: '' });
  const [poError, setPoError] = useState('');
  const [vendorForm, setVendorForm] = useState({ name: '', contactName: '', email: '', phone: '', address: '', city: '', state: '', zip: '', accountNumber: '', paymentTerms: 'net30', notes: '' });
  const [editingVendor, setEditingVendor] = useState<Vendor | null>(null);
  const [editVendorForm, setEditVendorForm] = useState({ name: '', contactName: '', email: '', phone: '', address: '', city: '', state: '', zip: '', accountNumber: '', paymentTerms: 'net30', notes: '', isActive: true });

  const setPO = (k: keyof typeof poForm) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => setPoForm(f => ({ ...f, [k]: e.target.value }));
  const setVF = (k: keyof typeof vendorForm) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => setVendorForm(f => ({ ...f, [k]: e.target.value }));
  const setEVF = (k: keyof typeof editVendorForm) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => setEditVendorForm(f => ({ ...f, [k]: e.target.value }));
  const setLI = (k: keyof EditingLineItem) => (e: React.ChangeEvent<HTMLInputElement>) => setEditingLineItem(li => li ? { ...li, [k]: e.target.value } : li);

  useEffect(() => {
    if (authLoading) return;
    if (!company?.id) { setLoading(false); return; }
    fetchAll();
  }, [company?.id, authLoading]);

  const fetchAll = async () => {
    const [posRes, vendorRes, projRes] = await Promise.all([
      supabase.from('purchase_orders').select('*').eq('company_id', company!.id).order('created_at', { ascending: false }),
      supabase.from('vendors').select('*').eq('company_id', company!.id).order('name'),
      supabase.from('projects').select('id, name').eq('company_id', company!.id),
    ]);
    setPos(posRes.data ?? []);
    setVendors(vendorRes.data ?? []);
    setProjects(projRes.data ?? []);
    setLoading(false);
  };

  const recalcPOTotal = async (poId: string, items: PoLineItem[]) => {
    const total = items.reduce((sum, i) => sum + i.total, 0);
    await supabase.from('purchase_orders').update({ total }).eq('id', poId);
    setPos(p => p.map(po => po.id === poId ? { ...po, total } : po));
  };

  const createPO = async () => {
    setPoError('');
    const { data, error } = await supabase.from('purchase_orders').insert({
      company_id: company!.id,
      vendor_id: poForm.vendorId,
      project_id: poForm.projectId || null,
      po_number: poForm.poNumber,
      issued_date: poForm.issuedDate,
      expected_date: poForm.expectedDate || null,
      notes: poForm.notes,
      status: 'draft',
      created_by: profile?.id,
    }).select().single();
    if (error) { setPoError(error.message); return; }
    if (data) { setPos(p => [data, ...p]); setShowNewPO(false); setPoError(''); }
  };

  const createVendor = async () => {
    const { data } = await supabase.from('vendors').insert({
      company_id: company!.id,
      name: vendorForm.name,
      contact_name: vendorForm.contactName,
      email: vendorForm.email,
      phone: vendorForm.phone,
      address: vendorForm.address,
      city: vendorForm.city,
      state: vendorForm.state,
      zip: vendorForm.zip,
      account_number: vendorForm.accountNumber,
      payment_terms: vendorForm.paymentTerms,
      notes: vendorForm.notes,
    }).select().single();
    if (data) { setVendors(v => [...v, data].sort((a, b) => a.name.localeCompare(b.name))); setShowNewVendor(false); }
  };

  const deletePO = async (po: PurchaseOrder) => {
    if (!confirm(`Delete ${po.po_number}? This cannot be undone.`)) return;
    await supabase.from('po_line_items').delete().eq('purchase_order_id', po.id);
    const { error } = await supabase.from('purchase_orders').delete().eq('id', po.id);
    if (!error) {
      setPos(p => p.filter(i => i.id !== po.id));
      if (expandedPO === po.id) setExpandedPO(null);
    }
  };

  const deleteVendor = async (v: Vendor) => {
    if (!confirm(`Delete vendor "${v.name}"? This cannot be undone.`)) return;
    const { error } = await supabase.from('vendors').delete().eq('id', v.id);
    if (!error) setVendors(vs => vs.filter(i => i.id !== v.id));
  };

  const openEditVendor = (v: Vendor) => {
    setEditingVendor(v);
    setEditVendorForm({
      name: v.name ?? '',
      contactName: v.contact_name ?? '',
      email: v.email ?? '',
      phone: v.phone ?? '',
      address: v.address ?? '',
      city: v.city ?? '',
      state: v.state ?? '',
      zip: v.zip ?? '',
      accountNumber: v.account_number ?? '',
      paymentTerms: v.payment_terms ?? 'net30',
      notes: v.notes ?? '',
      isActive: v.is_active ?? true,
    });
  };

  const saveVendor = async () => {
    if (!editingVendor) return;
    const { data, error } = await supabase.from('vendors').update({
      name: editVendorForm.name,
      contact_name: editVendorForm.contactName,
      email: editVendorForm.email,
      phone: editVendorForm.phone,
      address: editVendorForm.address,
      city: editVendorForm.city,
      state: editVendorForm.state,
      zip: editVendorForm.zip,
      account_number: editVendorForm.accountNumber,
      payment_terms: editVendorForm.paymentTerms,
      notes: editVendorForm.notes,
      is_active: editVendorForm.isActive,
    }).eq('id', editingVendor.id).select().single();
    if (!error && data) {
      setVendors(vs => vs.map(v => v.id === data.id ? data : v).sort((a, b) => a.name.localeCompare(b.name)));
      setEditingVendor(null);
    }
  };

  const sendPOEmail = async (po: PurchaseOrder) => {
    const vendor = vendors.find(v => v.id === po.vendor_id);
    if (!vendor?.email) { alert('Vendor has no email address.'); return; }
    await supabase.from('purchase_orders').update({ status: 'sent', email_sent_at: new Date().toISOString() }).eq('id', po.id);
    setPos(p => p.map(item => item.id === po.id ? { ...item, status: 'sent', email_sent_at: new Date().toISOString() } : item));
    alert(`PO ${po.po_number} sent to ${vendor.email}`);
  };

  const togglePO = async (id: string) => {
    if (expandedPO === id) { setExpandedPO(null); setEditingLineItem(null); return; }
    setExpandedPO(id);
    setEditingLineItem(null);
    if (!poLineItems[id]) {
      const { data } = await supabase.from('po_line_items').select('*').eq('purchase_order_id', id).order('created_at');
      setPoLineItems(p => ({ ...p, [id]: data ?? [] }));
    }
  };

  const startAddLineItem = (poId: string) => {
    setEditingLineItem(emptyLineItem(poId));
  };

  const startEditLineItem = (item: PoLineItem) => {
    setEditingLineItem({
      id: item.id,
      poId: item.purchase_order_id,
      description: item.description,
      quantity: String(item.quantity),
      unit: item.unit,
      unitCost: String(item.unit_cost),
    });
  };

  const cancelLineItemEdit = () => setEditingLineItem(null);

  const saveLineItem = async () => {
    if (!editingLineItem) return;
    const qty = parseFloat(editingLineItem.quantity) || 0;
    const cost = parseFloat(editingLineItem.unitCost) || 0;
    const total = qty * cost;

    if (editingLineItem.id) {
      const { data } = await supabase.from('po_line_items').update({
        description: editingLineItem.description,
        quantity: qty,
        unit: editingLineItem.unit,
        unit_cost: cost,
        total,
      }).eq('id', editingLineItem.id).select().single();
      if (data) {
        const updated = (poLineItems[editingLineItem.poId] ?? []).map(i => i.id === data.id ? data : i);
        setPoLineItems(p => ({ ...p, [editingLineItem.poId]: updated }));
        await recalcPOTotal(editingLineItem.poId, updated);
      }
    } else {
      const { data } = await supabase.from('po_line_items').insert({
        company_id: company!.id,
        purchase_order_id: editingLineItem.poId,
        description: editingLineItem.description,
        quantity: qty,
        unit: editingLineItem.unit,
        unit_cost: cost,
        total,
      }).select().single();
      if (data) {
        const updated = [...(poLineItems[editingLineItem.poId] ?? []), data];
        setPoLineItems(p => ({ ...p, [editingLineItem.poId]: updated }));
        await recalcPOTotal(editingLineItem.poId, updated);
      }
    }
    setEditingLineItem(null);
  };

  const deleteLineItem = async (item: PoLineItem) => {
    await supabase.from('po_line_items').delete().eq('id', item.id);
    const updated = (poLineItems[item.purchase_order_id] ?? []).filter(i => i.id !== item.id);
    setPoLineItems(p => ({ ...p, [item.purchase_order_id]: updated }));
    await recalcPOTotal(item.purchase_order_id, updated);
  };

  const fmt = (v: number) => new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(v);
  const vendorName = (id: string) => vendors.find(v => v.id === id)?.name ?? '—';
  const projectName = (id: string | null) => id ? (projects.find(p => p.id === id)?.name ?? '—') : '—';

  const filteredPOs = pos.filter(p => {
    const q = search.toLowerCase();
    return !q || p.po_number.toLowerCase().includes(q) || vendorName(p.vendor_id).toLowerCase().includes(q);
  });
  const filteredVendors = vendors.filter(v => {
    const q = search.toLowerCase();
    return !q || v.name.toLowerCase().includes(q) || (v.contact_name ?? '').toLowerCase().includes(q);
  });

  const nextPONumber = `PO-${new Date().getFullYear()}-${String(pos.length + 1).padStart(4, '0')}`;

  const inputCls = 'border border-gray-200 rounded px-2 py-1 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 w-full';

  return (
    <Layout>
      <Header
        title="Purchasing"
        subtitle="Manage vendors and purchase orders"
        actions={
          <button
            onClick={() => {
              if (tab === 'purchase_orders') {
                setPoForm(f => ({ ...f, vendorId: '', projectId: '', poNumber: nextPONumber, issuedDate: new Date().toISOString().split('T')[0], expectedDate: '', notes: '' }));
                setPoError('');
                setShowNewPO(true);
              } else {
                setShowNewVendor(true);
              }
            }}
            className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium px-4 py-2 rounded-lg transition-colors"
          >
            <Plus size={16} /> {tab === 'purchase_orders' ? 'New PO' : 'New Vendor'}
          </button>
        }
      />

      <div className="flex-1 overflow-y-auto px-8 py-6">
        <div className="flex items-center gap-3 mb-6">
          <div className="flex bg-gray-100 rounded-lg p-1">
            <button onClick={() => setTab('purchase_orders')} className={`px-4 py-1.5 text-sm font-medium rounded-md transition-all ${tab === 'purchase_orders' ? 'bg-white text-gray-900 shadow-sm' : 'text-gray-500 hover:text-gray-700'}`}>Purchase Orders</button>
            <button onClick={() => setTab('vendors')} className={`px-4 py-1.5 text-sm font-medium rounded-md transition-all ${tab === 'vendors' ? 'bg-white text-gray-900 shadow-sm' : 'text-gray-500 hover:text-gray-700'}`}>Vendors</button>
          </div>
          <div className="relative flex-1 max-w-md">
            <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
            <input type="text" placeholder={tab === 'purchase_orders' ? 'Search POs...' : 'Search vendors...'} value={search} onChange={e => setSearch(e.target.value)} className="w-full pl-9 pr-4 py-2 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white" />
          </div>
        </div>

        {loading ? (
          <div className="flex items-center justify-center h-48"><div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div></div>
        ) : tab === 'purchase_orders' ? (
          <div className="space-y-3">
            {filteredPOs.length === 0 ? (
              <div className="flex flex-col items-center justify-center h-64 text-center">
                <ShoppingCart size={40} className="text-gray-300 mb-3" />
                <p className="text-gray-500">No purchase orders yet</p>
              </div>
            ) : filteredPOs.map(po => (
              <div key={po.id} className="bg-white rounded-xl border border-gray-200 overflow-hidden">
                <div className="px-5 py-4 flex items-center gap-4 cursor-pointer hover:bg-gray-50 transition-colors" onClick={() => togglePO(po.id)}>
                  <button className="text-gray-400">{expandedPO === po.id ? <ChevronDown size={16} /> : <ChevronRight size={16} />}</button>
                  <div className="flex-1 grid grid-cols-5 gap-4 items-center">
                    <div>
                      <p className="text-sm font-semibold text-gray-900">{po.po_number}</p>
                      <p className="text-xs text-gray-400">{new Date(po.issued_date).toLocaleDateString()}</p>
                    </div>
                    <div>
                      <p className="text-sm text-gray-700 font-medium">{vendorName(po.vendor_id)}</p>
                      <p className="text-xs text-gray-400">{projectName(po.project_id)}</p>
                    </div>
                    <div className="text-center">{poStatusBadge(po.status)}</div>
                    <div className="text-right">
                      <p className="text-sm font-bold text-gray-900">{fmt(po.total)}</p>
                      {po.expected_date && <p className="text-xs text-gray-400">Exp: {new Date(po.expected_date).toLocaleDateString()}</p>}
                    </div>
                    <div className="flex justify-end gap-2" onClick={e => e.stopPropagation()}>
                      {po.status === 'draft' && (
                        <button onClick={() => sendPOEmail(po)} className="flex items-center gap-1 text-xs bg-blue-600 text-white px-2.5 py-1.5 rounded-lg hover:bg-blue-700">
                          <Mail size={11} /> Send
                        </button>
                      )}
                      {po.status === 'sent' && (
                        <button
                          onClick={async () => {
                            await supabase.from('purchase_orders').update({ status: 'received' }).eq('id', po.id);
                            setPos(p => p.map(i => i.id === po.id ? { ...i, status: 'received' } : i));
                          }}
                          className="flex items-center gap-1 text-xs bg-emerald-600 text-white px-2.5 py-1.5 rounded-lg hover:bg-emerald-700"
                        >
                          <Truck size={11} /> Mark Received
                        </button>
                      )}
                      <button onClick={() => deletePO(po)} className="flex items-center gap-1 text-xs text-red-600 border border-red-200 px-2.5 py-1.5 rounded-lg hover:bg-red-50 transition-colors">
                        <Trash2 size={11} /> Delete
                      </button>
                    </div>
                  </div>
                </div>

                {expandedPO === po.id && (
                  <div className="border-t border-gray-100 bg-gray-50/50">
                    <table className="w-full text-sm">
                      <thead>
                        <tr className="border-b border-gray-100">
                          <th className="text-left px-5 py-2.5 text-xs font-semibold text-gray-500">Description</th>
                          <th className="text-right px-3 py-2.5 text-xs font-semibold text-gray-500 w-24">Qty</th>
                          <th className="text-left px-3 py-2.5 text-xs font-semibold text-gray-500 w-20">Unit</th>
                          <th className="text-right px-3 py-2.5 text-xs font-semibold text-gray-500 w-28">Unit Cost</th>
                          <th className="text-right px-3 py-2.5 text-xs font-semibold text-gray-500 w-28">Total</th>
                          <th className="px-5 py-2.5 w-24"></th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-gray-100">
                        {(poLineItems[po.id] ?? []).map(item => (
                          editingLineItem?.id === item.id ? (
                            <tr key={item.id} className="bg-blue-50/60">
                              <td className="px-5 py-2">
                                <input type="text" value={editingLineItem.description} onChange={setLI('description')} className={inputCls} placeholder="Description" autoFocus />
                              </td>
                              <td className="px-3 py-2">
                                <input type="number" value={editingLineItem.quantity} onChange={setLI('quantity')} className={`${inputCls} text-right`} min="0" step="any" />
                              </td>
                              <td className="px-3 py-2">
                                <input type="text" value={editingLineItem.unit} onChange={setLI('unit')} className={inputCls} placeholder="ea" />
                              </td>
                              <td className="px-3 py-2">
                                <input type="number" value={editingLineItem.unitCost} onChange={setLI('unitCost')} className={`${inputCls} text-right`} min="0" step="any" />
                              </td>
                              <td className="px-3 py-2 text-right text-gray-500 text-xs">
                                {fmt((parseFloat(editingLineItem.quantity) || 0) * (parseFloat(editingLineItem.unitCost) || 0))}
                              </td>
                              <td className="px-5 py-2">
                                <div className="flex items-center justify-end gap-1.5">
                                  <button onClick={saveLineItem} className="p-1.5 bg-emerald-600 text-white rounded hover:bg-emerald-700 transition-colors"><Check size={12} /></button>
                                  <button onClick={cancelLineItemEdit} className="p-1.5 bg-gray-200 text-gray-600 rounded hover:bg-gray-300 transition-colors"><X size={12} /></button>
                                </div>
                              </td>
                            </tr>
                          ) : (
                            <tr key={item.id} className="hover:bg-white/80 transition-colors group">
                              <td className="px-5 py-2.5 text-gray-700">{item.description}</td>
                              <td className="px-3 py-2.5 text-right text-gray-600">{item.quantity}</td>
                              <td className="px-3 py-2.5 text-gray-500">{item.unit}</td>
                              <td className="px-3 py-2.5 text-right text-gray-600">{fmt(item.unit_cost)}</td>
                              <td className="px-3 py-2.5 text-right font-medium text-gray-900">{fmt(item.total)}</td>
                              <td className="px-5 py-2.5">
                                <div className="flex items-center justify-end gap-1.5 opacity-0 group-hover:opacity-100 transition-opacity">
                                  <button onClick={() => startEditLineItem(item)} className="p-1.5 text-blue-600 border border-blue-200 rounded hover:bg-blue-50 transition-colors"><Pencil size={11} /></button>
                                  <button onClick={() => deleteLineItem(item)} className="p-1.5 text-red-500 border border-red-200 rounded hover:bg-red-50 transition-colors"><Trash2 size={11} /></button>
                                </div>
                              </td>
                            </tr>
                          )
                        ))}

                        {editingLineItem && editingLineItem.id === null && editingLineItem.poId === po.id && (
                          <tr className="bg-blue-50/60">
                            <td className="px-5 py-2">
                              <input type="text" value={editingLineItem.description} onChange={setLI('description')} className={inputCls} placeholder="Description" autoFocus />
                            </td>
                            <td className="px-3 py-2">
                              <input type="number" value={editingLineItem.quantity} onChange={setLI('quantity')} className={`${inputCls} text-right`} min="0" step="any" />
                            </td>
                            <td className="px-3 py-2">
                              <input type="text" value={editingLineItem.unit} onChange={setLI('unit')} className={inputCls} placeholder="ea" />
                            </td>
                            <td className="px-3 py-2">
                              <input type="number" value={editingLineItem.unitCost} onChange={setLI('unitCost')} className={`${inputCls} text-right`} min="0" step="any" />
                            </td>
                            <td className="px-3 py-2 text-right text-gray-500 text-xs">
                              {fmt((parseFloat(editingLineItem.quantity) || 0) * (parseFloat(editingLineItem.unitCost) || 0))}
                            </td>
                            <td className="px-5 py-2">
                              <div className="flex items-center justify-end gap-1.5">
                                <button onClick={saveLineItem} disabled={!editingLineItem.description} className="p-1.5 bg-emerald-600 text-white rounded hover:bg-emerald-700 transition-colors disabled:opacity-40"><Check size={12} /></button>
                                <button onClick={cancelLineItemEdit} className="p-1.5 bg-gray-200 text-gray-600 rounded hover:bg-gray-300 transition-colors"><X size={12} /></button>
                              </div>
                            </td>
                          </tr>
                        )}
                      </tbody>
                    </table>

                    <div className="flex items-center justify-between px-5 py-3 border-t border-gray-100">
                      <button
                        onClick={() => startAddLineItem(po.id)}
                        disabled={editingLineItem !== null}
                        className="flex items-center gap-1.5 text-xs text-blue-600 font-medium hover:text-blue-700 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
                      >
                        <Plus size={13} /> Add Line Item
                      </button>
                      {po.notes && <p className="text-xs text-gray-400 italic">Note: {po.notes}</p>}
                      <p className="text-xs text-gray-400">
                        Total: <span className="font-semibold text-gray-700">{fmt(po.total)}</span>
                      </p>
                    </div>
                  </div>
                )}
              </div>
            ))}
          </div>
        ) : (
          <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
            <table className="w-full text-sm">
              <thead className="bg-gray-50 border-b border-gray-200">
                <tr>
                  <th className="text-left px-5 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wide">Vendor</th>
                  <th className="text-left px-5 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wide">Contact</th>
                  <th className="text-left px-5 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wide">Email</th>
                  <th className="text-left px-5 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wide">Phone</th>
                  <th className="text-left px-5 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wide">Terms</th>
                  <th className="text-left px-5 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wide">Acct #</th>
                  <th className="text-left px-5 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wide">Status</th>
                  <th className="text-center px-5 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wide">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {filteredVendors.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="px-5 py-14 text-center">
                      <Building2 size={32} className="text-gray-200 mx-auto mb-3" />
                      <p className="text-sm font-medium text-gray-400">No vendors yet</p>
                      <p className="text-xs text-gray-300 mt-1">Add a vendor to get started</p>
                    </td>
                  </tr>
                ) : filteredVendors.map(v => (
                  <tr key={v.id} className="hover:bg-gray-50 transition-colors">
                    <td className="px-5 py-3.5">
                      <div className="flex items-center gap-2.5">
                        <div className="w-7 h-7 bg-blue-50 rounded-lg flex items-center justify-center flex-shrink-0">
                          <Building2 size={13} className="text-blue-500" />
                        </div>
                        <span className="font-semibold text-gray-900">{v.name}</span>
                      </div>
                    </td>
                    <td className="px-5 py-3.5 text-sm text-gray-600">{v.contact_name || <span className="text-gray-300">—</span>}</td>
                    <td className="px-5 py-3.5">
                      {v.email ? (
                        <a href={`mailto:${v.email}`} className="text-sm text-blue-600 hover:underline flex items-center gap-1">
                          <Mail size={11} />{v.email}
                        </a>
                      ) : <span className="text-gray-300 text-sm">—</span>}
                    </td>
                    <td className="px-5 py-3.5 text-sm text-gray-600">
                      {v.phone ? (
                        <span className="flex items-center gap-1"><Phone size={11} className="text-gray-400" />{v.phone}</span>
                      ) : <span className="text-gray-300">—</span>}
                    </td>
                    <td className="px-5 py-3.5">
                      <span className="text-xs bg-gray-100 text-gray-600 px-2 py-1 rounded-md font-medium capitalize">{v.payment_terms || '—'}</span>
                    </td>
                    <td className="px-5 py-3.5 text-sm text-gray-500">{v.account_number || <span className="text-gray-300">—</span>}</td>
                    <td className="px-5 py-3.5">
                      {v.is_active
                        ? <span className="text-xs bg-emerald-50 text-emerald-700 border border-emerald-200 px-2 py-0.5 rounded-full font-medium">Active</span>
                        : <span className="text-xs bg-gray-100 text-gray-500 border border-gray-200 px-2 py-0.5 rounded-full font-medium">Inactive</span>}
                    </td>
                    <td className="px-5 py-3.5">
                      <div className="flex items-center justify-center gap-2">
                        <button onClick={() => openEditVendor(v)} className="flex items-center gap-1 text-xs text-blue-600 border border-blue-200 px-2.5 py-1.5 rounded-lg hover:bg-blue-50 transition-colors">
                          <Pencil size={11} /> Edit
                        </button>
                        <button onClick={() => deleteVendor(v)} className="flex items-center gap-1 text-xs text-red-500 border border-red-200 px-2.5 py-1.5 rounded-lg hover:bg-red-50 transition-colors">
                          <Trash2 size={11} /> Delete
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <Modal open={showNewPO} onClose={() => setShowNewPO(false)} title="New Purchase Order" size="md">
        <div className="p-6 space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Vendor *</label>
            <select value={poForm.vendorId} onChange={setPO('vendorId')} className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500">
              <option value="">Select vendor...</option>
              {vendors.map(v => <option key={v.id} value={v.id}>{v.name}</option>)}
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Project</label>
            <select value={poForm.projectId} onChange={setPO('projectId')} className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500">
              <option value="">No project</option>
              {projects.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">PO Number *</label>
            <input type="text" value={poForm.poNumber} onChange={setPO('poNumber')} className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Issue Date</label>
              <input type="date" value={poForm.issuedDate} onChange={setPO('issuedDate')} className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Expected Date</label>
              <input type="date" value={poForm.expectedDate} onChange={setPO('expectedDate')} className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
            </div>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Notes</label>
            <textarea value={poForm.notes} onChange={setPO('notes')} rows={2} className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none" />
          </div>
          {poError && (
            <div className="text-sm text-red-700 bg-red-50 border border-red-200 rounded-lg px-3 py-2">{poError}</div>
          )}
          <div className="flex justify-end gap-3">
            <button onClick={() => setShowNewPO(false)} className="px-4 py-2 text-sm text-gray-600 border border-gray-200 rounded-lg hover:bg-gray-50">Cancel</button>
            <button onClick={createPO} disabled={!poForm.vendorId || !poForm.poNumber} className="px-4 py-2 text-sm bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50">Create PO</button>
          </div>
        </div>
      </Modal>

      <Modal open={showNewVendor} onClose={() => setShowNewVendor(false)} title="New Vendor" size="lg">
        <div className="p-6 space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Company Name *</label>
            <input type="text" value={vendorForm.name} onChange={setVF('name')} className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" placeholder="e.g., Arauco North America" />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Contact Name</label>
              <input type="text" value={vendorForm.contactName} onChange={setVF('contactName')} className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Email</label>
              <input type="email" value={vendorForm.email} onChange={setVF('email')} className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Phone</label>
              <input type="tel" value={vendorForm.phone} onChange={setVF('phone')} className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Account Number</label>
              <input type="text" value={vendorForm.accountNumber} onChange={setVF('accountNumber')} className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
            </div>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Address</label>
            <input type="text" value={vendorForm.address} onChange={setVF('address')} className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
          </div>
          <div className="grid grid-cols-3 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">City</label>
              <input type="text" value={vendorForm.city} onChange={setVF('city')} className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">State</label>
              <input type="text" value={vendorForm.state} onChange={setVF('state')} className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">ZIP</label>
              <input type="text" value={vendorForm.zip} onChange={setVF('zip')} className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
            </div>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Payment Terms</label>
            <select value={vendorForm.paymentTerms} onChange={setVF('paymentTerms')} className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500">
              <option value="cod">COD</option>
              <option value="net15">Net 15</option>
              <option value="net30">Net 30</option>
              <option value="net45">Net 45</option>
              <option value="net60">Net 60</option>
              <option value="2_10_net30">2/10 Net 30</option>
            </select>
          </div>
          <div className="flex justify-end gap-3">
            <button onClick={() => setShowNewVendor(false)} className="px-4 py-2 text-sm text-gray-600 border border-gray-200 rounded-lg hover:bg-gray-50">Cancel</button>
            <button onClick={createVendor} disabled={!vendorForm.name} className="px-4 py-2 text-sm bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50">Add Vendor</button>
          </div>
        </div>
      </Modal>

      <Modal open={!!editingVendor} onClose={() => setEditingVendor(null)} title="Edit Vendor" size="lg">
        <div className="p-6 space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Company Name *</label>
            <input type="text" value={editVendorForm.name} onChange={setEVF('name')} className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Contact Name</label>
              <input type="text" value={editVendorForm.contactName} onChange={setEVF('contactName')} className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Email</label>
              <input type="email" value={editVendorForm.email} onChange={setEVF('email')} className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Phone</label>
              <input type="tel" value={editVendorForm.phone} onChange={setEVF('phone')} className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Account Number</label>
              <input type="text" value={editVendorForm.accountNumber} onChange={setEVF('accountNumber')} className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
            </div>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Address</label>
            <input type="text" value={editVendorForm.address} onChange={setEVF('address')} className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
          </div>
          <div className="grid grid-cols-3 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">City</label>
              <input type="text" value={editVendorForm.city} onChange={setEVF('city')} className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">State</label>
              <input type="text" value={editVendorForm.state} onChange={setEVF('state')} className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">ZIP</label>
              <input type="text" value={editVendorForm.zip} onChange={setEVF('zip')} className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Payment Terms</label>
              <select value={editVendorForm.paymentTerms} onChange={setEVF('paymentTerms')} className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500">
                <option value="cod">COD</option>
                <option value="net15">Net 15</option>
                <option value="net30">Net 30</option>
                <option value="net45">Net 45</option>
                <option value="net60">Net 60</option>
                <option value="2_10_net30">2/10 Net 30</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Status</label>
              <select value={editVendorForm.isActive ? 'active' : 'inactive'} onChange={e => setEditVendorForm(f => ({ ...f, isActive: e.target.value === 'active' }))} className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500">
                <option value="active">Active</option>
                <option value="inactive">Inactive</option>
              </select>
            </div>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Notes</label>
            <textarea value={editVendorForm.notes} onChange={setEVF('notes')} rows={2} className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none" />
          </div>
          <div className="flex justify-end gap-3">
            <button onClick={() => setEditingVendor(null)} className="px-4 py-2 text-sm text-gray-600 border border-gray-200 rounded-lg hover:bg-gray-50">Cancel</button>
            <button onClick={saveVendor} disabled={!editVendorForm.name} className="px-4 py-2 text-sm bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50">Save Changes</button>
          </div>
        </div>
      </Modal>
    </Layout>
  );
}
