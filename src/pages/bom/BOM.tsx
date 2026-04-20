import { useEffect, useState } from 'react';
import { Search, ListChecks, ShoppingCart, X, CheckCircle, Merge, Upload } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { Layout } from '../../components/layout/Layout';
import { Header } from '../../components/layout/Header';
import { Modal } from '../../components/ui/Modal';
import { useAuth } from '../../context/AuthContext';
import { supabase } from '../../lib/supabase';
import type { BomItem, Project, Vendor } from '../../lib/database.types';
import { BOMImportModal } from './BOMImportModal';

interface CreatePOState {
  projectId: string;
  items: BomItem[];
}

const ACCOUNTING_ROLES = ['owner', 'admin', 'manager'];

export function BOMPage() {
  const { company, profile, loading: authLoading } = useAuth();
  const canSeeMarkup = ACCOUNTING_ROLES.includes(profile?.role ?? '');
  const navigate = useNavigate();
  const [bomItems, setBomItems] = useState<BomItem[]>([]);
  const [projects, setProjects] = useState<Project[]>([]);
  const [vendors, setVendors] = useState<Vendor[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [filterProject, setFilterProject] = useState('');
  const [filterStatus, setFilterStatus] = useState('');

  const [showImport, setShowImport] = useState(false);
  const [createPOState, setCreatePOState] = useState<CreatePOState | null>(null);
  const [poVendorId, setPoVendorId] = useState('');
  const [poNumber, setPoNumber] = useState('');
  const [poExpectedDate, setPoExpectedDate] = useState('');
  const [poNotes, setPoNotes] = useState('');
  const [creatingPO, setCreatingPO] = useState(false);
  const [poSuccess, setPoSuccess] = useState('');
  const [poError, setPoError] = useState('');

  useEffect(() => {
    if (authLoading) return;
    if (!company?.id) { setLoading(false); return; }
    Promise.all([
      supabase.from('bom_items').select('*').eq('company_id', company.id).order('created_at', { ascending: false }),
      supabase.from('projects').select('id, name').eq('company_id', company.id),
      supabase.from('vendors').select('id, name').eq('company_id', company.id).order('name'),
    ]).then(([b, p, v]) => {
      setBomItems(b.data ?? []);
      setProjects(p.data ?? []);
      setVendors(v.data ?? []);
      setLoading(false);
    });
  }, [company?.id, authLoading]);

  const updateStatus = async (id: string, status: string) => {
    await supabase.from('bom_items').update({ status }).eq('id', id);
    setBomItems(items => items.map(i => i.id === id ? { ...i, status } : i));
  };

  const hasDuplicates = (items: BomItem[]) => {
    const keys = items.map(i => i.description.trim().toLowerCase());
    return keys.length !== new Set(keys).size;
  };

  const mergeDuplicates = async (projectId: string, items: BomItem[]) => {
    const groups = items.reduce((acc, item) => {
      const key = item.description.trim().toLowerCase();
      if (!acc[key]) acc[key] = [];
      acc[key].push(item);
      return acc;
    }, {} as Record<string, BomItem[]>);

    const toDelete: string[] = [];
    const toUpdate: { id: string; quantity: number; total_cost: number }[] = [];

    for (const group of Object.values(groups)) {
      if (group.length < 2) continue;
      const sorted = [...group].sort((a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime());
      const keeper = sorted[0];
      const mergedQty = group.reduce((s, i) => s + i.quantity, 0);
      const mergedTotal = mergedQty * keeper.unit_cost;
      toUpdate.push({ id: keeper.id, quantity: mergedQty, total_cost: mergedTotal });
      toDelete.push(...sorted.slice(1).map(i => i.id));
    }

    await Promise.all([
      ...toUpdate.map(u => supabase.from('bom_items').update({ quantity: u.quantity, total_cost: u.total_cost }).eq('id', u.id)),
      toDelete.length > 0 ? supabase.from('bom_items').delete().in('id', toDelete) : Promise.resolve(),
    ]);

    setBomItems(prev => {
      const updated = prev.map(i => {
        const u = toUpdate.find(u => u.id === i.id);
        return u ? { ...i, quantity: u.quantity, total_cost: u.total_cost } : i;
      });
      return updated.filter(i => !toDelete.includes(i.id));
    });
  };

  const openCreatePO = async (projectId: string, items: BomItem[]) => {
    const pendingItems = items.filter(i => i.status === 'pending');
    if (pendingItems.length === 0) {
      setPoError('No pending items to order for this project.');
      setTimeout(() => setPoError(''), 5000);
      return;
    }
    const { data: posData } = await supabase
      .from('purchase_orders')
      .select('po_number')
      .eq('company_id', company!.id)
      .order('created_at', { ascending: false })
      .limit(1);
    const lastNum = posData?.[0]?.po_number?.match(/(\d+)$/)?.[1];
    const nextNum = lastNum ? String(parseInt(lastNum) + 1).padStart(4, '0') : '0001';
    const generatedPONumber = `PO-${new Date().getFullYear()}-${nextNum}`;
    setPoNumber(generatedPONumber);
    setPoVendorId('');
    setPoExpectedDate('');
    setPoNotes('');
    setCreatePOState({ projectId, items: pendingItems });
  };

  const submitCreatePO = async () => {
    if (!createPOState || !poVendorId || !poNumber) return;
    setCreatingPO(true);
    setPoError('');

    const subtotal = createPOState.items.reduce((s, i) => s + i.total_cost, 0);

    const { data: po, error: poErr } = await supabase
      .from('purchase_orders')
      .insert({
        company_id: company!.id,
        vendor_id: poVendorId,
        project_id: createPOState.projectId,
        po_number: poNumber,
        issued_date: new Date().toISOString().split('T')[0],
        expected_date: poExpectedDate || null,
        subtotal,
        total: subtotal,
        notes: poNotes,
        status: 'draft',
        created_by: profile?.id,
      })
      .select()
      .single();

    if (poErr || !po) {
      setCreatingPO(false);
      setPoError(`Failed to create PO: ${poErr?.message ?? 'Unknown error'}`);
      return;
    }

    const lineItems = createPOState.items.map(item => ({
      purchase_order_id: po.id,
      company_id: company!.id,
      description: item.description,
      quantity: item.quantity,
      unit: item.unit,
      unit_cost: item.unit_cost,
      total: item.total_cost,
    }));

    const { error: lineErr } = await supabase.from('po_line_items').insert(lineItems);

    if (lineErr) {
      setCreatingPO(false);
      setPoError(`PO created but failed to add line items: ${lineErr.message}`);
      return;
    }

    await Promise.all(
      createPOState.items.map(i =>
        supabase.from('bom_items').update({ status: 'ordered', vendor_id: poVendorId }).eq('id', i.id)
      )
    );

    setBomItems(b =>
      b.map(i =>
        createPOState.items.find(ci => ci.id === i.id)
          ? { ...i, status: 'ordered', vendor_id: poVendorId }
          : i
      )
    );

    setCreatingPO(false);
    setCreatePOState(null);
    setPoSuccess(`${poNumber} created with ${createPOState.items.length} line items.`);
    setTimeout(() => setPoSuccess(''), 7000);
  };

  const fmt = (v: number) => new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(v);

  const filtered = bomItems.filter(i => {
    const q = search.toLowerCase();
    const matchSearch = !q || i.description.toLowerCase().includes(q) || i.category.toLowerCase().includes(q);
    const matchProject = !filterProject || i.project_id === filterProject;
    const matchStatus = !filterStatus || i.status === filterStatus;
    return matchSearch && matchProject && matchStatus;
  });

  const totals = {
    all: bomItems.reduce((s, i) => s + i.total_cost, 0),
    pending: bomItems.filter(i => i.status === 'pending').reduce((s, i) => s + i.total_cost, 0),
    ordered: bomItems.filter(i => i.status === 'ordered').reduce((s, i) => s + i.total_cost, 0),
    received: bomItems.filter(i => i.status === 'received').reduce((s, i) => s + i.total_cost, 0),
  };

  const projectName = (id: string) => projects.find(p => p.id === id)?.name ?? '—';

  const grouped = filtered.reduce((acc, item) => {
    const proj = item.project_id;
    if (!acc[proj]) acc[proj] = [];
    acc[proj].push(item);
    return acc;
  }, {} as Record<string, BomItem[]>);

  const pendingTotal = createPOState?.items.reduce((s, i) => s + i.total_cost, 0) ?? 0;

  return (
    <Layout>
      <Header
        title="Bill of Materials"
        subtitle="View and manage materials across all projects"
        actions={
          <button
            onClick={() => setShowImport(true)}
            className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium px-4 py-2 rounded-lg transition-colors"
          >
            <Upload size={15} /> Import from File
          </button>
        }
      />

      <div className="flex-1 overflow-y-auto px-8 py-6">
        {poSuccess && (
          <div className="mb-4 bg-emerald-50 border border-emerald-200 text-emerald-800 text-sm rounded-xl px-4 py-3 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <CheckCircle size={15} className="text-emerald-500" />
              <span>{poSuccess}</span>
            </div>
            <div className="flex items-center gap-3">
              <button onClick={() => navigate('/purchasing')} className="text-xs text-emerald-700 underline font-medium">View in Purchasing</button>
              <button onClick={() => setPoSuccess('')} className="text-emerald-400 hover:text-emerald-600"><X size={14} /></button>
            </div>
          </div>
        )}
        {poError && (
          <div className="mb-4 bg-red-50 border border-red-200 text-red-700 text-sm rounded-xl px-4 py-3 flex items-center justify-between">
            <span>{poError}</span>
            <button onClick={() => setPoError('')} className="text-red-400 hover:text-red-600 ml-3"><X size={14} /></button>
          </div>
        )}

        <div className="grid grid-cols-4 gap-4 mb-6">
          {[
            { label: 'Total BOM Value', value: fmt(totals.all), color: 'bg-gray-900', text: 'text-white' },
            { label: 'Pending Order', value: fmt(totals.pending), color: 'bg-amber-50', text: 'text-amber-700' },
            { label: 'Ordered', value: fmt(totals.ordered), color: 'bg-blue-50', text: 'text-blue-700' },
            { label: 'Received', value: fmt(totals.received), color: 'bg-emerald-50', text: 'text-emerald-700' },
          ].map(card => (
            <div key={card.label} className={`${card.color} rounded-xl p-4 border border-gray-200`}>
              <p className={`text-xs font-medium ${card.text} opacity-70`}>{card.label}</p>
              <p className={`text-xl font-bold ${card.text} mt-1`}>{card.value}</p>
            </div>
          ))}
        </div>

        <div className="flex items-center gap-3 mb-6">
          <div className="relative flex-1 max-w-md">
            <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
            <input type="text" placeholder="Search materials..." value={search} onChange={e => setSearch(e.target.value)} className="w-full pl-9 pr-4 py-2 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white" />
          </div>
          <select value={filterProject} onChange={e => setFilterProject(e.target.value)} className="text-sm border border-gray-200 rounded-lg px-3 py-2 bg-white focus:outline-none focus:ring-2 focus:ring-blue-500">
            <option value="">All Projects</option>
            {projects.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
          </select>
          <select value={filterStatus} onChange={e => setFilterStatus(e.target.value)} className="text-sm border border-gray-200 rounded-lg px-3 py-2 bg-white focus:outline-none focus:ring-2 focus:ring-blue-500">
            <option value="">All Statuses</option>
            <option value="pending">Pending</option>
            <option value="ordered">Ordered</option>
            <option value="received">Received</option>
          </select>
        </div>

        {loading ? (
          <div className="flex items-center justify-center h-48"><div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div></div>
        ) : filtered.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-64 text-center">
            <ListChecks size={40} className="text-gray-300 mb-3" />
            <p className="text-gray-500">No BOM items found</p>
            <p className="text-gray-400 text-sm mt-1">Run an AI Takeoff to generate your materials list</p>
          </div>
        ) : (
          <div className="space-y-4">
            {Object.entries(grouped).map(([projectId, items]) => {
              const projTotal = items.reduce((s, i) => s + i.total_cost, 0);
              const pendingCount = items.filter(i => i.status === 'pending').length;
              return (
                <div key={projectId} className="bg-white rounded-xl border border-gray-200 overflow-hidden">
                  <div className="px-5 py-3 bg-gray-50 border-b border-gray-200 flex items-center justify-between">
                    <div>
                      <p className="text-sm font-semibold text-gray-900">{projectName(projectId)}</p>
                      <p className="text-xs text-gray-400">{items.length} materials • {pendingCount} pending</p>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-bold text-gray-900">{fmt(projTotal)}</span>
                      {hasDuplicates(items) && (
                        <button
                          className="flex items-center gap-1.5 text-xs bg-amber-500 text-white px-2.5 py-1.5 rounded-lg hover:bg-amber-600 transition-colors"
                          onClick={() => mergeDuplicates(projectId, items)}
                          title="Merge duplicate items by combining their quantities"
                        >
                          <Merge size={12} />
                          Merge Duplicates
                        </button>
                      )}
                      <button
                        className="flex items-center gap-1.5 text-xs bg-blue-600 text-white px-2.5 py-1.5 rounded-lg hover:bg-blue-700 transition-colors disabled:opacity-50"
                        disabled={pendingCount === 0 || creatingPO}
                        onClick={() => openCreatePO(projectId, items)}
                      >
                        <ShoppingCart size={12} />
                        Create PO{pendingCount > 0 ? ` (${pendingCount})` : ''}
                      </button>
                    </div>
                  </div>
                  <table className="w-full text-sm">
                    <thead className="bg-gray-50/50">
                      <tr>
                        <th className="text-left px-4 py-2 text-xs font-semibold text-gray-500">Description</th>
                        <th className="text-left px-4 py-2 text-xs font-semibold text-gray-500">Category</th>
                        <th className="text-right px-3 py-2 text-xs font-semibold text-gray-500">Qty</th>
                        <th className="text-right px-3 py-2 text-xs font-semibold text-gray-500">Unit Cost</th>
                        <th className="text-right px-3 py-2 text-xs font-semibold text-gray-500">Cost Total</th>
                        {canSeeMarkup && <th className="text-right px-3 py-2 text-xs font-semibold text-gray-500">Markup %</th>}
                        {canSeeMarkup && <th className="text-right px-3 py-2 text-xs font-semibold text-gray-500">Sell Total</th>}
                        <th className="text-center px-3 py-2 text-xs font-semibold text-gray-500">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-50">
                      {items.map(item => {
                        const markupPct = (item as BomItem & { markup_pct?: number }).markup_pct ?? 0;
                        const sellTotal = (item as BomItem & { sell_total?: number }).sell_total ?? item.total_cost * (1 + markupPct / 100);
                        return (
                          <tr key={item.id} className="hover:bg-gray-50">
                            <td className="px-4 py-2.5 text-gray-800 font-medium">{item.description}</td>
                            <td className="px-4 py-2.5 text-gray-500 capitalize text-xs">{item.category.replace(/_/g, ' ')}</td>
                            <td className="px-3 py-2.5 text-right text-gray-700">{item.quantity} <span className="text-xs text-gray-400">{item.unit}</span></td>
                            <td className="px-3 py-2.5 text-right text-gray-700">{fmt(item.unit_cost)}</td>
                            <td className="px-3 py-2.5 text-right font-semibold text-gray-900">{fmt(item.total_cost)}</td>
                            {canSeeMarkup && (
                              <td className="px-3 py-2.5 text-right">
                                <input
                                  type="number"
                                  min="0"
                                  step="1"
                                  value={markupPct}
                                  onChange={async e => {
                                    const pct = parseFloat(e.target.value) || 0;
                                    const newSellPrice = item.unit_cost * (1 + pct / 100);
                                    const newSellTotal = item.quantity * newSellPrice;
                                    await supabase.from('bom_items').update({ markup_pct: pct, sell_price: newSellPrice, sell_total: newSellTotal }).eq('id', item.id);
                                    setBomItems(b => b.map(i => i.id === item.id ? { ...i, markup_pct: pct, sell_price: newSellPrice, sell_total: newSellTotal } as typeof i : i));
                                  }}
                                  className="w-16 text-right text-xs border border-gray-200 rounded px-1.5 py-0.5 focus:outline-none focus:ring-1 focus:ring-blue-500"
                                />
                                <span className="text-xs text-gray-400 ml-0.5">%</span>
                              </td>
                            )}
                            {canSeeMarkup && (
                              <td className="px-3 py-2.5 text-right font-semibold text-emerald-700">{fmt(sellTotal)}</td>
                            )}
                            <td className="px-3 py-2.5 text-center">
                              <select
                                value={item.status}
                                onChange={e => updateStatus(item.id, e.target.value)}
                                className={`text-xs px-2 py-1 rounded-full border-0 font-medium cursor-pointer focus:outline-none focus:ring-2 focus:ring-blue-500 ${
                                  item.status === 'received' ? 'bg-emerald-100 text-emerald-700' :
                                  item.status === 'ordered' ? 'bg-blue-100 text-blue-700' :
                                  'bg-amber-100 text-amber-700'
                                }`}
                              >
                                <option value="pending">Pending</option>
                                <option value="ordered">Ordered</option>
                                <option value="received">Received</option>
                              </select>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              );
            })}
          </div>
        )}
      </div>

      <BOMImportModal
        open={showImport}
        onClose={() => setShowImport(false)}
        projects={projects}
        companyId={company?.id ?? ''}
        profileId={profile?.id ?? ''}
        onImported={(count) => {
          setPoSuccess(`${count} item${count !== 1 ? 's' : ''} imported into BOM successfully.`);
          setTimeout(() => setPoSuccess(''), 7000);
          if (company?.id) {
            supabase.from('bom_items').select('*').eq('company_id', company.id).order('created_at', { ascending: false }).then(({ data }) => {
              if (data) setBomItems(data);
            });
          }
        }}
      />

      <Modal open={!!createPOState} onClose={() => setCreatePOState(null)} title="Create Purchase Order" size="md">
        {createPOState && (
          <div className="p-6 space-y-4">
            <div className="bg-blue-50 border border-blue-100 rounded-xl p-3">
              <p className="text-xs text-blue-700 font-medium">
                {createPOState.items.length} pending item{createPOState.items.length !== 1 ? 's' : ''} from{' '}
                <span className="font-bold">{projectName(createPOState.projectId)}</span> —{' '}
                Total: <span className="font-bold">{fmt(pendingTotal)}</span>
              </p>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Vendor *</label>
              {vendors.length === 0 ? (
                <div className="text-sm text-amber-700 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2">
                  No vendors found. <button onClick={() => { setCreatePOState(null); navigate('/purchasing'); }} className="underline font-medium">Add a vendor first.</button>
                </div>
              ) : (
                <select
                  value={poVendorId}
                  onChange={e => setPoVendorId(e.target.value)}
                  className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  <option value="">Select vendor...</option>
                  {vendors.map(v => <option key={v.id} value={v.id}>{v.name}</option>)}
                </select>
              )}
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">PO Number *</label>
              <input
                type="text"
                value={poNumber}
                onChange={e => setPoNumber(e.target.value)}
                className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Expected Delivery Date</label>
              <input
                type="date"
                value={poExpectedDate}
                onChange={e => setPoExpectedDate(e.target.value)}
                className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Notes</label>
              <textarea
                value={poNotes}
                onChange={e => setPoNotes(e.target.value)}
                rows={2}
                className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none"
              />
            </div>

            {poError && (
              <div className="text-sm text-red-700 bg-red-50 border border-red-200 rounded-lg px-3 py-2">{poError}</div>
            )}

            <div className="flex justify-end gap-3 pt-1">
              <button onClick={() => setCreatePOState(null)} className="px-4 py-2 text-sm text-gray-600 border border-gray-200 rounded-lg hover:bg-gray-50">Cancel</button>
              <button
                onClick={submitCreatePO}
                disabled={!poVendorId || !poNumber || creatingPO}
                className="flex items-center gap-2 px-4 py-2 text-sm bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50"
              >
                <ShoppingCart size={14} />
                {creatingPO ? 'Creating...' : 'Create PO'}
              </button>
            </div>
          </div>
        )}
      </Modal>
    </Layout>
  );
}
