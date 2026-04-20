import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { ArrowLeft, Scan, ListChecks, Factory, Receipt, CreditCard as Edit2, Save, X, Trash2, AlertTriangle } from 'lucide-react';
import { Layout } from '../../components/layout/Layout';
import { projectStatusBadge } from '../../components/ui/Badge';
import { Modal } from '../../components/ui/Modal';
import { useAuth } from '../../context/AuthContext';
import { supabase } from '../../lib/supabase';
import type { Project, Takeoff, BomItem, ShopJob } from '../../lib/database.types';

const STATUS_OPTIONS = ['estimating','approved','in_production','quality_check','delivered','invoiced','completed','cancelled'];

export function ProjectDetail() {
  const { id } = useParams<{ id: string }>();
  const { company, profile, loading: authLoading } = useAuth();
  const navigate = useNavigate();
  const [project, setProject] = useState<Project | null>(null);
  const [takeoffs, setTakeoffs] = useState<Takeoff[]>([]);
  const [bom, setBom] = useState<BomItem[]>([]);
  const [shopJobs, setShopJobs] = useState<ShopJob[]>([]);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState(false);
  const [editForm, setEditForm] = useState<Partial<Project>>({});
  const [tab, setTab] = useState<'overview' | 'takeoffs' | 'bom' | 'shop' | 'financials'>('overview');
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const isAdmin = profile?.role === 'owner' || profile?.role === 'admin';

  useEffect(() => {
    if (authLoading) return;
    if (!id || !company?.id) { setLoading(false); return; }
    fetchData();
  }, [id, company?.id, authLoading]);

  const fetchData = async () => {
    const [proj, to, bom, shop] = await Promise.all([
      supabase.from('projects').select('*').eq('id', id!).maybeSingle(),
      supabase.from('takeoffs').select('*').eq('project_id', id!).order('created_at', { ascending: false }),
      supabase.from('bom_items').select('*').eq('project_id', id!),
      supabase.from('shop_jobs').select('*').eq('project_id', id!),
    ]);
    setProject(proj.data);
    setEditForm(proj.data ?? {});
    setTakeoffs(to.data ?? []);
    setBom(bom.data ?? []);
    setShopJobs(shop.data ?? []);
    setLoading(false);
  };

  const handleSave = async () => {
    if (!project) return;
    const wasInProduction = project.status === 'in_production';
    const nowInProduction = editForm.status === 'in_production';
    const nowCancelled = editForm.status === 'cancelled' && project.status !== 'cancelled';

    await supabase.from('projects').update({ ...editForm, updated_at: new Date().toISOString() }).eq('id', project.id);
    setProject(p => p ? { ...p, ...editForm } : p);
    setEditing(false);

    if (nowCancelled) {
      await supabase.from('bom_items').delete().eq('project_id', project.id);
      setBom([]);
    }

    if (!wasInProduction && nowInProduction) {
      const { data: existing } = await supabase
        .from('shop_jobs')
        .select('id')
        .eq('project_id', project.id)
        .maybeSingle();

      if (!existing) {
        const { data: firstStage } = await supabase
          .from('shop_stages')
          .select('id')
          .eq('company_id', company!.id)
          .order('sort_order')
          .limit(1)
          .maybeSingle();

        const { data: newJob } = await supabase.from('shop_jobs').insert({
          company_id: company!.id,
          project_id: project.id,
          name: project.name,
          description: project.client_name ? `Client: ${project.client_name}` : '',
          status: 'queued',
          stage_id: firstStage?.id ?? null,
          estimated_hours: 0,
        }).select().single();

        if (newJob) {
          setShopJobs(j => [...j, newJob]);
        }
      }
    }
  };

  const handleDelete = async () => {
    if (!project) return;
    setDeleting(true);
    await Promise.all([
      supabase.from('bom_items').delete().eq('project_id', project.id),
      supabase.from('shop_jobs').delete().eq('project_id', project.id),
      supabase.from('takeoff_items').delete().in(
        'takeoff_id',
        (await supabase.from('takeoffs').select('id').eq('project_id', project.id)).data?.map(t => t.id) ?? []
      ),
    ]);
    await supabase.from('takeoffs').delete().eq('project_id', project.id);
    await supabase.from('purchase_orders').update({ project_id: null }).eq('project_id', project.id);
    await supabase.from('expenses').delete().eq('project_id', project.id);
    await supabase.from('invoices').delete().eq('project_id', project.id);
    await supabase.from('projects').delete().eq('id', project.id);
    navigate('/projects', { replace: true, state: { deletedAt: Date.now() } });
  };

  const fmt = (v: number) => new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(v);

  if (loading) return (
    <Layout>
      <div className="flex-1 flex items-center justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
      </div>
    </Layout>
  );

  if (!project) return (
    <Layout>
      <div className="flex-1 flex items-center justify-center text-gray-500">Project not found.</div>
    </Layout>
  );

  const profit = project.sell_price - project.actual_cost;
  const margin = project.sell_price > 0 ? (profit / project.sell_price) * 100 : 0;
  const bomTotal = bom.reduce((s, b) => s + b.total_cost, 0);

  const tabs = [
    { id: 'overview', label: 'Overview' },
    { id: 'takeoffs', label: `Takeoffs (${takeoffs.length})` },
    { id: 'bom', label: `BOM (${bom.length})` },
    { id: 'shop', label: `Shop (${shopJobs.length})` },
    { id: 'financials', label: 'Financials' },
  ];

  return (
    <Layout>
      <div className="flex-1 overflow-y-auto">
        <div className="bg-white border-b border-gray-200 px-8 py-4">
          <button onClick={() => navigate('/projects')} className="flex items-center gap-2 text-sm text-gray-500 hover:text-gray-700 mb-3 transition-colors">
            <ArrowLeft size={15} /> Back to Jobs
          </button>
          <div className="flex items-start justify-between gap-4">
            <div className="flex-1 min-w-0">
              {editing ? (
                <input
                  type="text"
                  value={editForm.name ?? ''}
                  onChange={e => setEditForm(f => ({ ...f, name: e.target.value }))}
                  className="text-2xl font-bold text-gray-900 border-b-2 border-blue-500 outline-none w-full"
                />
              ) : (
                <h1 className="text-2xl font-bold text-gray-900 truncate">{project.name}</h1>
              )}
              <div className="flex items-center gap-3 mt-2">
                {projectStatusBadge(editing ? (editForm.status ?? project.status) : project.status)}
                {project.client_name && <span className="text-sm text-gray-500">{project.client_name}</span>}
                {project.due_date && <span className="text-sm text-gray-400">Due: {new Date(project.due_date).toLocaleDateString()}</span>}
              </div>
            </div>
            <div className="flex items-center gap-2 flex-shrink-0">
              {editing ? (
                <>
                  <button onClick={handleSave} className="flex items-center gap-1.5 bg-blue-600 text-white text-sm px-3 py-1.5 rounded-lg hover:bg-blue-700">
                    <Save size={14} /> Save
                  </button>
                  <button onClick={() => setEditing(false)} className="flex items-center gap-1.5 text-gray-600 border border-gray-200 text-sm px-3 py-1.5 rounded-lg hover:bg-gray-50">
                    <X size={14} /> Cancel
                  </button>
                </>
              ) : (
                <>
                  <button onClick={() => setEditing(true)} className="flex items-center gap-1.5 text-gray-600 border border-gray-200 text-sm px-3 py-1.5 rounded-lg hover:bg-gray-50">
                    <Edit2 size={14} /> Edit
                  </button>
                  {isAdmin && (
                    <button
                      onClick={() => setShowDeleteConfirm(true)}
                      className="flex items-center gap-1.5 text-red-600 border border-red-200 text-sm px-3 py-1.5 rounded-lg hover:bg-red-50 transition-colors"
                    >
                      <Trash2 size={14} /> Delete Job
                    </button>
                  )}
                </>
              )}
            </div>
          </div>
          <div className="flex gap-1 mt-4 border-t border-gray-100 pt-3">
            {tabs.map(t => (
              <button
                key={t.id}
                onClick={() => setTab(t.id as typeof tab)}
                className={`px-4 py-1.5 text-sm font-medium rounded-lg transition-colors ${
                  tab === t.id ? 'bg-blue-600 text-white' : 'text-gray-500 hover:text-gray-700 hover:bg-gray-100'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>
        </div>

        <div className="px-8 py-6">
          {tab === 'overview' && (
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              <div className="lg:col-span-2 space-y-4">
                <div className="bg-white rounded-xl border border-gray-200 p-6">
                  <h3 className="font-semibold text-gray-900 mb-4">Job Details</h3>
                  {editing ? (
                    <div className="space-y-3">
                      <div className="grid grid-cols-2 gap-3">
                        <div>
                          <label className="text-xs text-gray-500 mb-1 block">Status</label>
                          <select value={editForm.status} onChange={e => setEditForm(f => ({ ...f, status: e.target.value }))} className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500">
                            {STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace(/_/g, ' ')}</option>)}
                          </select>
                        </div>
                        <div>
                          <label className="text-xs text-gray-500 mb-1 block">Client Name</label>
                          <input value={editForm.client_name ?? ''} onChange={e => setEditForm(f => ({ ...f, client_name: e.target.value }))} className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
                        </div>
                      </div>
                      <div className="grid grid-cols-2 gap-3">
                        <div>
                          <label className="text-xs text-gray-500 mb-1 block">Sell Price ($)</label>
                          <input type="number" value={editForm.sell_price ?? ''} onChange={e => setEditForm(f => ({ ...f, sell_price: parseFloat(e.target.value) || 0 }))} className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
                        </div>
                        <div>
                          <label className="text-xs text-gray-500 mb-1 block">Actual Cost ($)</label>
                          <input type="number" value={editForm.actual_cost ?? ''} onChange={e => setEditForm(f => ({ ...f, actual_cost: parseFloat(e.target.value) || 0 }))} className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
                        </div>
                      </div>
                      <div>
                        <label className="text-xs text-gray-500 mb-1 block">Notes</label>
                        <textarea value={editForm.notes ?? ''} onChange={e => setEditForm(f => ({ ...f, notes: e.target.value }))} rows={3} className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none" />
                      </div>
                    </div>
                  ) : (
                    <div className="grid grid-cols-2 gap-4">
                      {[
                        { label: 'Client', value: project.client_name || '—' },
                        { label: 'Email', value: project.client_email || '—' },
                        { label: 'Phone', value: project.client_phone || '—' },
                        { label: 'Address', value: project.client_address || '—' },
                        { label: 'Start Date', value: project.start_date ? new Date(project.start_date).toLocaleDateString() : '—' },
                        { label: 'Due Date', value: project.due_date ? new Date(project.due_date).toLocaleDateString() : '—' },
                      ].map(field => (
                        <div key={field.label}>
                          <p className="text-xs text-gray-400">{field.label}</p>
                          <p className="text-sm text-gray-800 mt-0.5">{field.value}</p>
                        </div>
                      ))}
                      {project.notes && (
                        <div className="col-span-2">
                          <p className="text-xs text-gray-400">Notes</p>
                          <p className="text-sm text-gray-800 mt-0.5">{project.notes}</p>
                        </div>
                      )}
                    </div>
                  )}
                </div>

                <div className="grid grid-cols-3 gap-4">
                  <button onClick={() => navigate('/takeoff')} className="bg-blue-50 border-2 border-dashed border-blue-200 rounded-xl p-4 text-center hover:bg-blue-100 hover:border-blue-300 transition-all group">
                    <Scan size={24} className="text-blue-400 mx-auto mb-2 group-hover:text-blue-500" />
                    <p className="text-sm font-medium text-blue-600">AI Takeoff</p>
                    <p className="text-xs text-gray-400 mt-1">Upload blueprints</p>
                  </button>
                  <button onClick={() => setTab('bom')} className="bg-emerald-50 border-2 border-dashed border-emerald-200 rounded-xl p-4 text-center hover:bg-emerald-100 hover:border-emerald-300 transition-all group">
                    <ListChecks size={24} className="text-emerald-400 mx-auto mb-2 group-hover:text-emerald-500" />
                    <p className="text-sm font-medium text-emerald-600">BOM ({bom.length})</p>
                    <p className="text-xs text-gray-400 mt-1">Materials list</p>
                  </button>
                  <button onClick={() => setTab('shop')} className="bg-orange-50 border-2 border-dashed border-orange-200 rounded-xl p-4 text-center hover:bg-orange-100 hover:border-orange-300 transition-all group">
                    <Factory size={24} className="text-orange-400 mx-auto mb-2 group-hover:text-orange-500" />
                    <p className="text-sm font-medium text-orange-600">Shop ({shopJobs.length})</p>
                    <p className="text-xs text-gray-400 mt-1">Production jobs</p>
                  </button>
                </div>
              </div>

              <div className="space-y-4">
                <div className="bg-white rounded-xl border border-gray-200 p-5">
                  <h3 className="font-semibold text-gray-900 mb-4">Financials</h3>
                  <div className="space-y-3">
                    <div className="flex justify-between items-center">
                      <span className="text-sm text-gray-500">Sell Price</span>
                      <span className="text-sm font-semibold text-gray-900">{fmt(project.sell_price)}</span>
                    </div>
                    <div className="flex justify-between items-center">
                      <span className="text-sm text-gray-500">Actual Cost</span>
                      <span className="text-sm font-semibold text-gray-900">{fmt(project.actual_cost)}</span>
                    </div>
                    <div className="flex justify-between items-center">
                      <span className="text-sm text-gray-500">BOM Total</span>
                      <span className="text-sm font-semibold text-gray-700">{fmt(bomTotal)}</span>
                    </div>
                    <hr className="border-gray-100" />
                    <div className="flex justify-between items-center">
                      <span className="text-sm font-semibold text-gray-700">Profit</span>
                      <span className={`text-sm font-bold ${profit >= 0 ? 'text-emerald-600' : 'text-red-600'}`}>{fmt(profit)}</span>
                    </div>
                    <div className="flex justify-between items-center">
                      <span className="text-sm text-gray-500">Margin</span>
                      <span className={`text-sm font-semibold ${margin >= 0 ? 'text-emerald-600' : 'text-red-600'}`}>{margin.toFixed(1)}%</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {tab === 'takeoffs' && (
            <div className="space-y-4">
              <div className="flex justify-between items-center">
                <h3 className="font-semibold text-gray-900">Takeoffs</h3>
                <button onClick={() => navigate('/takeoff')} className="flex items-center gap-2 bg-blue-600 text-white text-sm px-3 py-1.5 rounded-lg hover:bg-blue-700">
                  <Scan size={14} /> New Takeoff
                </button>
              </div>
              {takeoffs.length === 0 ? (
                <div className="bg-white rounded-xl border-2 border-dashed border-gray-200 p-12 text-center">
                  <Scan size={32} className="text-gray-300 mx-auto mb-3" />
                  <p className="text-gray-500">No takeoffs yet</p>
                  <p className="text-gray-400 text-sm mt-1">Upload a blueprint for AI analysis</p>
                </div>
              ) : (
                <div className="grid gap-3">
                  {takeoffs.map(t => (
                    <div key={t.id} className="bg-white rounded-xl border border-gray-200 p-4 flex items-center justify-between">
                      <div>
                        <p className="font-medium text-gray-900 text-sm">{t.name}</p>
                        <p className="text-xs text-gray-400">{t.file_name} • {new Date(t.created_at).toLocaleDateString()}</p>
                      </div>
                      <div className="flex items-center gap-3">
                        <span className={`text-xs px-2 py-1 rounded-full font-medium ${
                          t.status === 'complete' ? 'bg-emerald-100 text-emerald-700' :
                          t.status === 'processing' ? 'bg-amber-100 text-amber-700' :
                          t.status === 'failed' ? 'bg-red-100 text-red-700' :
                          'bg-gray-100 text-gray-600'
                        }`}>{t.status}</span>
                        {t.ai_confidence > 0 && <span className="text-xs text-gray-500">{t.ai_confidence}% confidence</span>}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {tab === 'bom' && (
            <div className="space-y-4">
              <h3 className="font-semibold text-gray-900">Bill of Materials</h3>
              {bom.length === 0 ? (
                <div className="bg-white rounded-xl border-2 border-dashed border-gray-200 p-12 text-center">
                  <ListChecks size={32} className="text-gray-300 mx-auto mb-3" />
                  <p className="text-gray-500">No BOM items yet</p>
                  <p className="text-gray-400 text-sm mt-1">Run an AI takeoff to generate your materials list</p>
                </div>
              ) : (
                <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
                  <table className="w-full text-sm">
                    <thead className="bg-gray-50 border-b border-gray-200">
                      <tr>
                        <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500">Description</th>
                        <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500">Category</th>
                        <th className="text-right px-4 py-3 text-xs font-semibold text-gray-500">Qty</th>
                        <th className="text-right px-4 py-3 text-xs font-semibold text-gray-500">Unit Cost</th>
                        <th className="text-right px-4 py-3 text-xs font-semibold text-gray-500">Total</th>
                        <th className="text-center px-4 py-3 text-xs font-semibold text-gray-500">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100">
                      {bom.map(item => (
                        <tr key={item.id} className="hover:bg-gray-50">
                          <td className="px-4 py-3 text-gray-800">{item.description}</td>
                          <td className="px-4 py-3 text-gray-500 capitalize">{item.category}</td>
                          <td className="px-4 py-3 text-right text-gray-700">{item.quantity} {item.unit}</td>
                          <td className="px-4 py-3 text-right text-gray-700">{fmt(item.unit_cost)}</td>
                          <td className="px-4 py-3 text-right font-medium text-gray-900">{fmt(item.total_cost)}</td>
                          <td className="px-4 py-3 text-center">
                            <span className={`text-xs px-2 py-0.5 rounded-full ${
                              item.status === 'received' ? 'bg-emerald-100 text-emerald-700' :
                              item.status === 'ordered' ? 'bg-blue-100 text-blue-700' :
                              'bg-gray-100 text-gray-600'
                            }`}>{item.status}</span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                    <tfoot className="bg-gray-50 border-t border-gray-200">
                      <tr>
                        <td colSpan={4} className="px-4 py-3 text-sm font-semibold text-gray-700 text-right">Total BOM Cost:</td>
                        <td className="px-4 py-3 text-right text-sm font-bold text-gray-900">{fmt(bomTotal)}</td>
                        <td />
                      </tr>
                    </tfoot>
                  </table>
                </div>
              )}
            </div>
          )}

          {tab === 'shop' && (
            <div className="space-y-4">
              <h3 className="font-semibold text-gray-900">Shop Jobs</h3>
              {shopJobs.length === 0 ? (
                <div className="bg-white rounded-xl border-2 border-dashed border-gray-200 p-12 text-center">
                  <Factory size={32} className="text-gray-300 mx-auto mb-3" />
                  <p className="text-gray-500">No shop jobs yet</p>
                  <p className="text-gray-400 text-sm mt-1">Create shop jobs to track production</p>
                </div>
              ) : (
                <div className="grid gap-3">
                  {shopJobs.map(j => (
                    <div key={j.id} className="bg-white rounded-xl border border-gray-200 p-4">
                      <div className="flex items-center justify-between">
                        <div>
                          <p className="font-medium text-gray-900 text-sm">{j.name}</p>
                          <p className="text-xs text-gray-400">{j.description}</p>
                        </div>
                        <span className={`text-xs px-2.5 py-1 rounded-full font-medium ${
                          j.status === 'complete' ? 'bg-emerald-100 text-emerald-700' :
                          j.status === 'in_progress' ? 'bg-blue-100 text-blue-700' :
                          j.status === 'on_hold' ? 'bg-amber-100 text-amber-700' :
                          'bg-gray-100 text-gray-600'
                        }`}>{j.status.replace('_', ' ')}</span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {tab === 'financials' && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="bg-white rounded-xl border border-gray-200 p-6">
                <h3 className="font-semibold text-gray-900 mb-4">Revenue & Costs</h3>
                <div className="space-y-3">
                  {[
                    { label: 'Sell Price', value: project.sell_price, color: 'text-blue-600' },
                    { label: 'Estimated Value', value: project.estimated_value, color: 'text-gray-700' },
                    { label: 'Actual Cost', value: project.actual_cost, color: 'text-gray-700' },
                    { label: 'BOM Total', value: bomTotal, color: 'text-gray-700' },
                    { label: 'Profit', value: profit, color: profit >= 0 ? 'text-emerald-600' : 'text-red-600' },
                  ].map(row => (
                    <div key={row.label} className="flex justify-between items-center py-2 border-b border-gray-100 last:border-0">
                      <span className="text-sm text-gray-600">{row.label}</span>
                      <span className={`text-sm font-semibold ${row.color}`}>{fmt(row.value)}</span>
                    </div>
                  ))}
                </div>
              </div>
              <div className="bg-white rounded-xl border border-gray-200 p-6">
                <h3 className="font-semibold text-gray-900 mb-4">Margin Analysis</h3>
                <div className="text-center py-6">
                  <div className={`text-5xl font-bold ${margin >= 30 ? 'text-emerald-500' : margin >= 15 ? 'text-amber-500' : 'text-red-500'}`}>
                    {margin.toFixed(1)}%
                  </div>
                  <p className="text-gray-500 text-sm mt-2">Gross Margin</p>
                  <div className="mt-4 bg-gray-100 rounded-full h-3 overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all ${margin >= 30 ? 'bg-emerald-500' : margin >= 15 ? 'bg-amber-500' : 'bg-red-500'}`}
                      style={{ width: `${Math.min(Math.max(margin, 0), 100)}%` }}
                    />
                  </div>
                  <p className="text-xs text-gray-400 mt-2">Target: 30%+ is excellent</p>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      <Modal open={showDeleteConfirm} onClose={() => setShowDeleteConfirm(false)} title="Delete Job" size="sm">
        <div className="p-6">
          <div className="flex items-start gap-3 mb-4">
            <div className="w-10 h-10 bg-red-100 rounded-full flex items-center justify-center flex-shrink-0">
              <AlertTriangle size={18} className="text-red-600" />
            </div>
            <div>
              <p className="text-sm font-semibold text-gray-900 mb-1">This action cannot be undone</p>
              <p className="text-sm text-gray-600">
                Permanently deleting <span className="font-medium text-gray-900">"{project?.name}"</span> will remove all associated data including:
              </p>
              <ul className="mt-2 text-sm text-gray-600 space-y-0.5 list-disc list-inside">
                <li>Bill of Materials</li>
                <li>Shop floor jobs</li>
                <li>Takeoffs and takeoff items</li>
              </ul>
              <p className="text-xs text-gray-400 mt-2">Purchase orders, invoices, and expenses will be unlinked but not deleted.</p>
            </div>
          </div>
          <div className="flex justify-end gap-3">
            <button
              onClick={() => setShowDeleteConfirm(false)}
              disabled={deleting}
              className="px-4 py-2 text-sm text-gray-600 border border-gray-200 rounded-lg hover:bg-gray-50 disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              onClick={handleDelete}
              disabled={deleting}
              className="flex items-center gap-2 px-4 py-2 text-sm bg-red-600 text-white rounded-lg hover:bg-red-700 disabled:opacity-50"
            >
              <Trash2 size={14} />
              {deleting ? 'Deleting...' : 'Delete Job'}
            </button>
          </div>
        </div>
      </Modal>
    </Layout>
  );
}
