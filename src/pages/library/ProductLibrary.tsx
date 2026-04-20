import { useEffect, useState } from 'react';
import { Search, Plus, Pencil, Trash2, BookOpen, Package, Check, X } from 'lucide-react';
import { Layout } from '../../components/layout/Layout';
import { Header } from '../../components/layout/Header';
import { Modal } from '../../components/ui/Modal';
import { useAuth } from '../../context/AuthContext';
import { supabase } from '../../lib/supabase';
import type { AwiCatalogItem, ProductLibraryItem, Vendor } from '../../lib/database.types';

type Tab = 'awi' | 'custom';

type AwiEditRow = {
  sku: string;
  name: string;
  description: string;
  category: string;
  subcategory: string;
  unit: string;
  base_cost: string;
  notes: string;
};

const CATEGORIES = [
  'Base Cabinets', 'Wall Cabinets', 'Tall Cabinets', 'Specialty',
  'Hardware', 'Sheet Goods', 'Countertops', 'Trim & Molding', 'Other',
];

const MANAGER_ROLES = ['owner', 'admin', 'manager'];

interface CustomItemForm {
  sku: string;
  name: string;
  description: string;
  category: string;
  unit: string;
  unit_cost: string;
  markup_pct: string;
  vendor_id: string;
}

const defaultForm = (): CustomItemForm => ({
  sku: '', name: '', description: '', category: '', unit: 'ea',
  unit_cost: '', markup_pct: '0', vendor_id: '',
});

export function ProductLibraryPage() {
  const { company, profile, loading: authLoading } = useAuth();
  const [tab, setTab] = useState<Tab>('awi');
  const [awiItems, setAwiItems] = useState<AwiCatalogItem[]>([]);
  const [customItems, setCustomItems] = useState<ProductLibraryItem[]>([]);
  const [vendors, setVendors] = useState<Vendor[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [filterCategory, setFilterCategory] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [editItem, setEditItem] = useState<ProductLibraryItem | null>(null);
  const [form, setForm] = useState<CustomItemForm>(defaultForm());
  const [saving, setSaving] = useState(false);
  const [deleteConfirm, setDeleteConfirm] = useState<string | null>(null);

  const [editingAwiId, setEditingAwiId] = useState<string | null>(null);
  const [awiEditRow, setAwiEditRow] = useState<AwiEditRow | null>(null);
  const [awiSaving, setAwiSaving] = useState(false);

  const canManage = MANAGER_ROLES.includes(profile?.role ?? '');

  useEffect(() => {
    if (authLoading) return;
    if (!company?.id) { setLoading(false); return; }
    fetchAll();
  }, [company?.id, authLoading]);

  const fetchAll = async () => {
    const [awiRes, customRes, vendorRes] = await Promise.all([
      supabase.from('awi_catalog').select('*').eq('is_active', true).order('category').order('name'),
      supabase.from('product_library').select('*').eq('company_id', company!.id).order('category').order('name'),
      supabase.from('vendors').select('id, name').eq('company_id', company!.id).order('name'),
    ]);
    setAwiItems(awiRes.data ?? []);
    setCustomItems(customRes.data ?? []);
    setVendors(vendorRes.data ?? []);
    setLoading(false);
  };

  const fmt = (v: number) => new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(v);

  const openNew = () => {
    setEditItem(null);
    setForm(defaultForm());
    setShowModal(true);
  };

  const openEdit = (item: ProductLibraryItem) => {
    setEditItem(item);
    setForm({
      sku: item.sku ?? '',
      name: item.name,
      description: item.description ?? '',
      category: item.category ?? '',
      unit: item.unit ?? 'ea',
      unit_cost: String(item.unit_cost),
      markup_pct: String(item.markup_pct ?? 0),
      vendor_id: item.vendor_id ?? '',
    });
    setShowModal(true);
  };

  const handleSave = async () => {
    if (!form.name || !company?.id) return;
    setSaving(true);

    const unitCost = parseFloat(form.unit_cost) || 0;
    const markupPct = parseFloat(form.markup_pct) || 0;
    const sellPrice = unitCost * (1 + markupPct / 100);

    const payload = {
      company_id: company.id,
      sku: form.sku,
      name: form.name,
      description: form.description,
      category: form.category,
      unit: form.unit,
      unit_cost: unitCost,
      markup_pct: markupPct,
      sell_price: sellPrice,
      vendor_id: form.vendor_id || null,
      updated_at: new Date().toISOString(),
    };

    if (editItem) {
      const { data } = await supabase.from('product_library').update(payload).eq('id', editItem.id).select().single();
      if (data) setCustomItems(items => items.map(i => i.id === editItem.id ? data : i));
    } else {
      const { data } = await supabase.from('product_library').insert({ ...payload, created_by: profile?.id }).select().single();
      if (data) setCustomItems(items => [...items, data]);
    }

    setSaving(false);
    setShowModal(false);
    setEditItem(null);
  };

  const handleDelete = async (id: string) => {
    await supabase.from('product_library').delete().eq('id', id);
    setCustomItems(items => items.filter(i => i.id !== id));
    setDeleteConfirm(null);
  };

  const startEditAwi = (item: AwiCatalogItem) => {
    setEditingAwiId(item.id);
    setAwiEditRow({
      sku: item.sku,
      name: item.name,
      description: item.description,
      category: item.category,
      subcategory: item.subcategory,
      unit: item.unit,
      base_cost: String(item.base_cost),
      notes: item.notes,
    });
  };

  const cancelEditAwi = () => { setEditingAwiId(null); setAwiEditRow(null); };

  const saveEditAwi = async (id: string) => {
    if (!awiEditRow) return;
    setAwiSaving(true);
    const { data } = await supabase.from('awi_catalog').update({
      sku: awiEditRow.sku,
      name: awiEditRow.name,
      description: awiEditRow.description,
      category: awiEditRow.category,
      subcategory: awiEditRow.subcategory,
      unit: awiEditRow.unit,
      base_cost: parseFloat(awiEditRow.base_cost) || 0,
      notes: awiEditRow.notes,
    }).eq('id', id).select().single();
    if (data) setAwiItems(items => items.map(i => i.id === id ? data : i));
    setAwiSaving(false);
    setEditingAwiId(null);
    setAwiEditRow(null);
  };

  const setAER = (k: keyof AwiEditRow) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) =>
    setAwiEditRow(r => r ? { ...r, [k]: e.target.value } : r);

  const awiCategories = [...new Set(awiItems.map(i => i.category))].sort();

  const filteredAwi = awiItems.filter(item => {
    const q = search.toLowerCase();
    const matchSearch = !q || item.name.toLowerCase().includes(q) || item.sku.toLowerCase().includes(q) || item.description.toLowerCase().includes(q);
    const matchCat = !filterCategory || item.category === filterCategory;
    return matchSearch && matchCat;
  });

  const filteredCustom = customItems.filter(item => {
    const q = search.toLowerCase();
    const matchSearch = !q || item.name.toLowerCase().includes(q) || (item.sku ?? '').toLowerCase().includes(q) || (item.description ?? '').toLowerCase().includes(q);
    const matchCat = !filterCategory || item.category === filterCategory;
    return matchSearch && matchCat;
  });

  const groupedAwi = filteredAwi.reduce((acc, item) => {
    if (!acc[item.category]) acc[item.category] = [];
    acc[item.category].push(item);
    return acc;
  }, {} as Record<string, AwiCatalogItem[]>);

  const groupedCustom = filteredCustom.reduce((acc, item) => {
    const cat = item.category || 'Uncategorized';
    if (!acc[cat]) acc[cat] = [];
    acc[cat].push(item);
    return acc;
  }, {} as Record<string, ProductLibraryItem[]>);

  const sellPrice = (parseFloat(form.unit_cost) || 0) * (1 + (parseFloat(form.markup_pct) || 0) / 100);

  return (
    <Layout>
      <Header
        title="Product Library"
        subtitle="AWI standard catalog and your custom product library"
        actions={
          tab === 'custom' && canManage ? (
            <button onClick={openNew} className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium px-4 py-2 rounded-lg transition-colors">
              <Plus size={16} /> Add Item
            </button>
          ) : undefined
        }
      />

      <div className="flex-1 overflow-y-auto px-8 py-6">
        <div className="flex items-center gap-4 mb-6">
          <div className="flex gap-1">
            <button
              onClick={() => { setTab('awi'); setFilterCategory(''); setSearch(''); }}
              className={`flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-lg transition-colors ${tab === 'awi' ? 'bg-blue-600 text-white' : 'text-gray-500 hover:text-gray-700 hover:bg-gray-100'}`}
            >
              <BookOpen size={15} /> AWI Standard Library
            </button>
            <button
              onClick={() => { setTab('custom'); setFilterCategory(''); setSearch(''); }}
              className={`flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-lg transition-colors ${tab === 'custom' ? 'bg-blue-600 text-white' : 'text-gray-500 hover:text-gray-700 hover:bg-gray-100'}`}
            >
              <Package size={15} /> Custom Library
              {customItems.length > 0 && (
                <span className={`text-xs px-1.5 py-0.5 rounded-full font-semibold ${tab === 'custom' ? 'bg-blue-500 text-white' : 'bg-gray-200 text-gray-600'}`}>
                  {customItems.length}
                </span>
              )}
            </button>
          </div>

          <div className="flex items-center gap-2 ml-auto">
            <div className="relative">
              <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
              <input
                type="text"
                placeholder="Search..."
                value={search}
                onChange={e => setSearch(e.target.value)}
                className="pl-8 pr-4 py-2 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white w-48"
              />
            </div>
            <select
              value={filterCategory}
              onChange={e => setFilterCategory(e.target.value)}
              className="text-sm border border-gray-200 rounded-lg px-3 py-2 bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="">All Categories</option>
              {(tab === 'awi' ? awiCategories : CATEGORIES).map(c => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
          </div>
        </div>

        {loading ? (
          <div className="flex items-center justify-center h-48">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
          </div>
        ) : tab === 'awi' ? (
          Object.keys(groupedAwi).length === 0 ? (
            <div className="flex flex-col items-center justify-center h-64 text-center">
              <BookOpen size={40} className="text-gray-300 mb-3" />
              <p className="text-gray-500">No items found</p>
            </div>
          ) : (
            <div className="space-y-4">
              {Object.entries(groupedAwi).sort(([a], [b]) => a.localeCompare(b)).map(([category, items]) => (
                <div key={category} className="bg-white rounded-xl border border-gray-200 overflow-hidden">
                  <div className="px-5 py-3 bg-gray-50 border-b border-gray-200 flex items-center justify-between">
                    <div>
                      <p className="text-sm font-semibold text-gray-900">{category}</p>
                      <p className="text-xs text-gray-400">{items.length} item{items.length !== 1 ? 's' : ''}</p>
                    </div>
                    <span className="text-xs text-blue-600 bg-blue-50 border border-blue-100 px-2 py-0.5 rounded-full font-medium">AWI Standard</span>
                  </div>
                  <table className="w-full text-sm">
                    <thead className="bg-gray-50/50">
                      <tr>
                        <th className="text-left px-4 py-2 text-xs font-semibold text-gray-500">SKU</th>
                        <th className="text-left px-4 py-2 text-xs font-semibold text-gray-500">Name</th>
                        <th className="text-left px-4 py-2 text-xs font-semibold text-gray-500">Description</th>
                        <th className="text-left px-4 py-2 text-xs font-semibold text-gray-500">Subcategory</th>
                        <th className="text-center px-3 py-2 text-xs font-semibold text-gray-500">Unit</th>
                        <th className="text-right px-4 py-2 text-xs font-semibold text-gray-500">Base Cost</th>
                        {canManage && <th className="px-4 py-2 w-20"></th>}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-50">
                      {items.map(item => {
                        const isEditing = editingAwiId === item.id && awiEditRow;
                        const inCls = 'border border-gray-200 rounded px-2 py-1 text-xs focus:outline-none focus:ring-2 focus:ring-blue-500 w-full bg-white';
                        return isEditing ? (
                          <tr key={item.id} className="bg-blue-50/60">
                            <td className="px-4 py-2">
                              <input value={awiEditRow.sku} onChange={setAER('sku')} className={inCls} autoFocus />
                            </td>
                            <td className="px-4 py-2">
                              <input value={awiEditRow.name} onChange={setAER('name')} className={inCls} />
                            </td>
                            <td className="px-4 py-2">
                              <input value={awiEditRow.description} onChange={setAER('description')} className={inCls} />
                            </td>
                            <td className="px-4 py-2">
                              <input value={awiEditRow.subcategory} onChange={setAER('subcategory')} className={inCls} />
                            </td>
                            <td className="px-3 py-2">
                              <select value={awiEditRow.unit} onChange={setAER('unit')} className={inCls}>
                                {['ea', 'pr', 'lf', 'sf', 'bd', 'box', 'lb', 'set'].map(u => <option key={u} value={u}>{u}</option>)}
                              </select>
                            </td>
                            <td className="px-4 py-2">
                              <input type="number" min="0" step="0.01" value={awiEditRow.base_cost} onChange={setAER('base_cost')} className={`${inCls} text-right`} />
                            </td>
                            {canManage && (
                              <td className="px-4 py-2">
                                <div className="flex items-center gap-1.5 justify-end">
                                  <button onClick={() => saveEditAwi(item.id)} disabled={awiSaving || !awiEditRow.name} className="p-1.5 bg-emerald-600 text-white rounded hover:bg-emerald-700 disabled:opacity-40 transition-colors"><Check size={12} /></button>
                                  <button onClick={cancelEditAwi} className="p-1.5 bg-gray-200 text-gray-600 rounded hover:bg-gray-300 transition-colors"><X size={12} /></button>
                                </div>
                              </td>
                            )}
                          </tr>
                        ) : (
                          <tr key={item.id} className="hover:bg-gray-50 group">
                            <td className="px-4 py-2.5 font-mono text-xs text-gray-500">{item.sku}</td>
                            <td className="px-4 py-2.5 font-medium text-gray-900">{item.name}</td>
                            <td className="px-4 py-2.5 text-gray-500 text-xs">{item.description}</td>
                            <td className="px-4 py-2.5 text-gray-400 text-xs">{item.subcategory}</td>
                            <td className="px-3 py-2.5 text-center text-xs text-gray-500">{item.unit}</td>
                            <td className="px-4 py-2.5 text-right font-semibold text-gray-900">{fmt(item.base_cost)}</td>
                            {canManage && (
                              <td className="px-4 py-2.5">
                                <div className="flex justify-end opacity-0 group-hover:opacity-100 transition-opacity">
                                  <button onClick={() => startEditAwi(item)} className="p-1.5 text-blue-600 border border-blue-200 rounded hover:bg-blue-50 transition-colors"><Pencil size={11} /></button>
                                </div>
                              </td>
                            )}
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              ))}
            </div>
          )
        ) : (
          Object.keys(groupedCustom).length === 0 ? (
            <div className="flex flex-col items-center justify-center h-64 text-center">
              <Package size={40} className="text-gray-300 mb-3" />
              <p className="text-gray-500">No custom items yet</p>
              {canManage && (
                <p className="text-gray-400 text-sm mt-1">Add your own materials and products to build your library</p>
              )}
            </div>
          ) : (
            <div className="space-y-4">
              {Object.entries(groupedCustom).sort(([a], [b]) => a.localeCompare(b)).map(([category, items]) => (
                <div key={category} className="bg-white rounded-xl border border-gray-200 overflow-hidden">
                  <div className="px-5 py-3 bg-gray-50 border-b border-gray-200 flex items-center justify-between">
                    <div>
                      <p className="text-sm font-semibold text-gray-900">{category || 'Uncategorized'}</p>
                      <p className="text-xs text-gray-400">{items.length} item{items.length !== 1 ? 's' : ''}</p>
                    </div>
                    <span className="text-xs text-emerald-600 bg-emerald-50 border border-emerald-100 px-2 py-0.5 rounded-full font-medium">Custom</span>
                  </div>
                  <table className="w-full text-sm">
                    <thead className="bg-gray-50/50">
                      <tr>
                        <th className="text-left px-4 py-2 text-xs font-semibold text-gray-500">SKU</th>
                        <th className="text-left px-4 py-2 text-xs font-semibold text-gray-500">Name</th>
                        <th className="text-left px-4 py-2 text-xs font-semibold text-gray-500">Description</th>
                        <th className="text-center px-3 py-2 text-xs font-semibold text-gray-500">Unit</th>
                        <th className="text-right px-3 py-2 text-xs font-semibold text-gray-500">Unit Cost</th>
                        <th className="text-right px-3 py-2 text-xs font-semibold text-gray-500">Markup</th>
                        <th className="text-right px-3 py-2 text-xs font-semibold text-gray-500">Sell Price</th>
                        <th className="text-left px-3 py-2 text-xs font-semibold text-gray-500">Vendor</th>
                        {canManage && <th className="text-center px-3 py-2 text-xs font-semibold text-gray-500">Actions</th>}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-50">
                      {items.map(item => (
                        <tr key={item.id} className="hover:bg-gray-50">
                          <td className="px-4 py-2.5 font-mono text-xs text-gray-500">{item.sku || '—'}</td>
                          <td className="px-4 py-2.5 font-medium text-gray-900">{item.name}</td>
                          <td className="px-4 py-2.5 text-gray-500 text-xs">{item.description || '—'}</td>
                          <td className="px-3 py-2.5 text-center text-xs text-gray-500">{item.unit}</td>
                          <td className="px-3 py-2.5 text-right text-gray-700">{fmt(item.unit_cost)}</td>
                          <td className="px-3 py-2.5 text-right text-gray-500 text-xs">{item.markup_pct ?? 0}%</td>
                          <td className="px-3 py-2.5 text-right font-semibold text-emerald-700">{fmt(item.sell_price ?? item.unit_cost)}</td>
                          <td className="px-3 py-2.5 text-gray-500 text-xs">
                            {vendors.find(v => v.id === item.vendor_id)?.name ?? '—'}
                          </td>
                          {canManage && (
                            <td className="px-3 py-2.5">
                              <div className="flex items-center justify-center gap-1">
                                <button
                                  onClick={() => openEdit(item)}
                                  className="p-1.5 text-gray-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                                >
                                  <Pencil size={13} />
                                </button>
                                <button
                                  onClick={() => setDeleteConfirm(item.id)}
                                  className="p-1.5 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                                >
                                  <Trash2 size={13} />
                                </button>
                              </div>
                            </td>
                          )}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ))}
            </div>
          )
        )}
      </div>

      <Modal open={showModal} onClose={() => { setShowModal(false); setEditItem(null); }} title={editItem ? 'Edit Library Item' : 'Add Library Item'} size="md">
        <div className="p-6 space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">SKU</label>
              <input
                type="text"
                value={form.sku}
                onChange={e => setForm(f => ({ ...f, sku: e.target.value }))}
                placeholder="Optional"
                className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Category</label>
              <select
                value={form.category}
                onChange={e => setForm(f => ({ ...f, category: e.target.value }))}
                className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="">Select category...</option>
                {CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Name *</label>
            <input
              type="text"
              value={form.name}
              onChange={e => setForm(f => ({ ...f, name: e.target.value }))}
              className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Description</label>
            <input
              type="text"
              value={form.description}
              onChange={e => setForm(f => ({ ...f, description: e.target.value }))}
              className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
          <div className="grid grid-cols-3 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Unit</label>
              <select
                value={form.unit}
                onChange={e => setForm(f => ({ ...f, unit: e.target.value }))}
                className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                {['ea', 'pr', 'lf', 'sf', 'bd', 'box', 'lb', 'set'].map(u => <option key={u} value={u}>{u}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Unit Cost ($)</label>
              <input
                type="number"
                min="0"
                step="0.01"
                value={form.unit_cost}
                onChange={e => setForm(f => ({ ...f, unit_cost: e.target.value }))}
                className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Markup (%)</label>
              <input
                type="number"
                min="0"
                step="1"
                value={form.markup_pct}
                onChange={e => setForm(f => ({ ...f, markup_pct: e.target.value }))}
                className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
          </div>

          {(parseFloat(form.unit_cost) > 0) && (
            <div className="bg-gray-50 border border-gray-200 rounded-lg px-4 py-3 flex items-center justify-between">
              <span className="text-sm text-gray-600">Sell Price</span>
              <span className="text-sm font-bold text-emerald-700">{fmt(sellPrice)}</span>
            </div>
          )}

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Vendor</label>
            <select
              value={form.vendor_id}
              onChange={e => setForm(f => ({ ...f, vendor_id: e.target.value }))}
              className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="">No vendor</option>
              {vendors.map(v => <option key={v.id} value={v.id}>{v.name}</option>)}
            </select>
          </div>

          <div className="flex justify-end gap-3 pt-2">
            <button onClick={() => { setShowModal(false); setEditItem(null); }} className="px-4 py-2 text-sm text-gray-600 border border-gray-200 rounded-lg hover:bg-gray-50">Cancel</button>
            <button onClick={handleSave} disabled={!form.name || saving} className="px-4 py-2 text-sm bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50">
              {saving ? 'Saving...' : editItem ? 'Save Changes' : 'Add Item'}
            </button>
          </div>
        </div>
      </Modal>

      <Modal open={!!deleteConfirm} onClose={() => setDeleteConfirm(null)} title="Delete Item" size="sm">
        <div className="p-6 space-y-4">
          <p className="text-sm text-gray-600">Are you sure you want to delete this item from your library? This cannot be undone.</p>
          <div className="flex justify-end gap-3">
            <button onClick={() => setDeleteConfirm(null)} className="px-4 py-2 text-sm text-gray-600 border border-gray-200 rounded-lg hover:bg-gray-50">Cancel</button>
            <button onClick={() => deleteConfirm && handleDelete(deleteConfirm)} className="px-4 py-2 text-sm bg-red-600 text-white rounded-lg hover:bg-red-700">Delete</button>
          </div>
        </div>
      </Modal>
    </Layout>
  );
}
