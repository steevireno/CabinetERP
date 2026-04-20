import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Plus, Search, Target, Phone, Mail, MapPin, DollarSign, Calendar, ChevronRight, ArrowRight, Trash2, CreditCard as Edit2, ExternalLink, Link2, X, Check } from 'lucide-react';
import { Layout } from '../../components/layout/Layout';
import { Header } from '../../components/layout/Header';
import { Modal } from '../../components/ui/Modal';
import { useAuth } from '../../context/AuthContext';
import { supabase } from '../../lib/supabase';

type OpportunityStage = 'lead' | 'contacted' | 'qualified' | 'proposal' | 'negotiation' | 'won' | 'lost';
type OpportunitySource = 'manual' | 'meta' | 'highlevel' | 'referral' | 'website' | 'google' | 'other';

interface Opportunity {
  id: string;
  company_id: string;
  name: string;
  stage: OpportunityStage;
  source: OpportunitySource;
  source_id: string | null;
  contact_name: string;
  contact_email: string;
  contact_phone: string;
  contact_address: string;
  estimated_value: number;
  description: string;
  notes: string;
  next_follow_up: string | null;
  converted_to_project_id: string | null;
  created_by: string | null;
  created_at: string;
  updated_at: string;
}

const STAGES: { value: OpportunityStage; label: string; color: string; bg: string }[] = [
  { value: 'lead', label: 'Lead', color: 'text-gray-600', bg: 'bg-gray-100' },
  { value: 'contacted', label: 'Contacted', color: 'text-blue-600', bg: 'bg-blue-100' },
  { value: 'qualified', label: 'Qualified', color: 'text-cyan-600', bg: 'bg-cyan-100' },
  { value: 'proposal', label: 'Proposal', color: 'text-amber-600', bg: 'bg-amber-100' },
  { value: 'negotiation', label: 'Negotiation', color: 'text-orange-600', bg: 'bg-orange-100' },
  { value: 'won', label: 'Won', color: 'text-green-600', bg: 'bg-green-100' },
  { value: 'lost', label: 'Lost', color: 'text-red-600', bg: 'bg-red-100' },
];

const SOURCES: { value: OpportunitySource; label: string }[] = [
  { value: 'manual', label: 'Manual Entry' },
  { value: 'meta', label: 'Meta (Facebook/Instagram)' },
  { value: 'highlevel', label: 'HighLevel' },
  { value: 'google', label: 'Google Ads' },
  { value: 'referral', label: 'Referral' },
  { value: 'website', label: 'Website' },
  { value: 'other', label: 'Other' },
];

const SOURCE_LABELS: Record<string, string> = {
  manual: 'Manual', meta: 'Meta', highlevel: 'HighLevel',
  google: 'Google', referral: 'Referral', website: 'Website', other: 'Other',
};

function stageBadge(stage: OpportunityStage) {
  const s = STAGES.find(x => x.value === stage);
  if (!s) return null;
  return (
    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${s.bg} ${s.color}`}>
      {s.label}
    </span>
  );
}

const emptyForm = {
  name: '', stage: 'lead' as OpportunityStage, source: 'manual' as OpportunitySource,
  source_id: '', contact_name: '', contact_email: '', contact_phone: '',
  contact_address: '', estimated_value: '', description: '', notes: '', next_follow_up: '',
};

export function OpportunitiesPage() {
  const { company, profile } = useAuth();
  const navigate = useNavigate();
  const [opportunities, setOpportunities] = useState<Opportunity[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [filterStage, setFilterStage] = useState('');
  const [filterSource, setFilterSource] = useState('');
  const [showCreate, setShowCreate] = useState(false);
  const [showEdit, setShowEdit] = useState<Opportunity | null>(null);
  const [showConvert, setShowConvert] = useState<Opportunity | null>(null);
  const [showWebhookInfo, setShowWebhookInfo] = useState(false);
  const [saving, setSaving] = useState(false);
  const [converting, setConverting] = useState(false);
  const [error, setError] = useState('');
  const [form, setForm] = useState(emptyForm);
  const [editForm, setEditForm] = useState(emptyForm);
  const [deleteConfirm, setDeleteConfirm] = useState<string | null>(null);

  const set = (k: keyof typeof form) =>
    (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) =>
      setForm(f => ({ ...f, [k]: e.target.value }));

  const setEdit = (k: keyof typeof editForm) =>
    (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) =>
      setEditForm(f => ({ ...f, [k]: e.target.value }));

  useEffect(() => {
    if (!company?.id) { setLoading(false); return; }
    fetchOpportunities();
  }, [company?.id]);

  const fetchOpportunities = async () => {
    const { data } = await supabase
      .from('opportunities')
      .select('*')
      .eq('company_id', company!.id)
      .order('created_at', { ascending: false });
    setOpportunities(data ?? []);
    setLoading(false);
  };

  const handleCreate = async () => {
    if (!company?.id || !form.name.trim()) return;
    setSaving(true);
    setError('');
    const { error: err } = await supabase.from('opportunities').insert({
      company_id: company.id,
      name: form.name,
      stage: form.stage,
      source: form.source,
      source_id: form.source_id || null,
      contact_name: form.contact_name,
      contact_email: form.contact_email,
      contact_phone: form.contact_phone,
      contact_address: form.contact_address,
      estimated_value: parseFloat(form.estimated_value) || 0,
      description: form.description,
      notes: form.notes,
      next_follow_up: form.next_follow_up || null,
      created_by: profile?.id,
    });
    setSaving(false);
    if (err) { setError(err.message); return; }
    setShowCreate(false);
    setForm(emptyForm);
    fetchOpportunities();
  };

  const handleEdit = async () => {
    if (!showEdit) return;
    setSaving(true);
    setError('');
    const { error: err } = await supabase.from('opportunities').update({
      name: editForm.name,
      stage: editForm.stage,
      source: editForm.source,
      source_id: editForm.source_id || null,
      contact_name: editForm.contact_name,
      contact_email: editForm.contact_email,
      contact_phone: editForm.contact_phone,
      contact_address: editForm.contact_address,
      estimated_value: parseFloat(editForm.estimated_value) || 0,
      description: editForm.description,
      notes: editForm.notes,
      next_follow_up: editForm.next_follow_up || null,
      updated_at: new Date().toISOString(),
    }).eq('id', showEdit.id);
    setSaving(false);
    if (err) { setError(err.message); return; }
    setShowEdit(null);
    fetchOpportunities();
  };

  const handleDelete = async (id: string) => {
    await supabase.from('opportunities').delete().eq('id', id);
    setDeleteConfirm(null);
    fetchOpportunities();
  };

  const handleConvertToJob = async () => {
    if (!showConvert || !company?.id) return;
    setConverting(true);
    const { data: project, error: err } = await supabase
      .from('projects')
      .insert({
        company_id: company.id,
        name: showConvert.name,
        client_name: showConvert.contact_name,
        client_email: showConvert.contact_email,
        client_phone: showConvert.contact_phone,
        client_address: showConvert.contact_address,
        estimated_value: showConvert.estimated_value,
        sell_price: 0,
        status: 'estimating',
        priority: 'normal',
        description: showConvert.description,
        notes: showConvert.notes,
        created_by: profile?.id,
      })
      .select()
      .single();
    if (err) { setConverting(false); return; }
    await supabase.from('opportunities').update({
      converted_to_project_id: project.id,
      stage: 'won',
      updated_at: new Date().toISOString(),
    }).eq('id', showConvert.id);
    setConverting(false);
    setShowConvert(null);
    navigate(`/projects/${project.id}`);
  };

  const openEdit = (opp: Opportunity) => {
    setEditForm({
      name: opp.name,
      stage: opp.stage,
      source: opp.source,
      source_id: opp.source_id ?? '',
      contact_name: opp.contact_name,
      contact_email: opp.contact_email,
      contact_phone: opp.contact_phone,
      contact_address: opp.contact_address,
      estimated_value: opp.estimated_value ? String(opp.estimated_value) : '',
      description: opp.description,
      notes: opp.notes,
      next_follow_up: opp.next_follow_up ?? '',
    });
    setShowEdit(opp);
  };

  const fmt = (v: number) =>
    new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', minimumFractionDigits: 0 }).format(v);

  const filtered = opportunities.filter(o => {
    const q = search.toLowerCase();
    const matchSearch = !q ||
      o.name.toLowerCase().includes(q) ||
      o.contact_name.toLowerCase().includes(q) ||
      o.contact_email.toLowerCase().includes(q);
    const matchStage = !filterStage || o.stage === filterStage;
    const matchSource = !filterSource || o.source === filterSource;
    return matchSearch && matchStage && matchSource;
  });

  const webhookUrl = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/crm-webhook?company_id=${company?.id ?? 'YOUR_COMPANY_ID'}`;

  return (
    <Layout>
      <Header
        title="Opportunities"
        subtitle="Track leads and potential customers through your sales pipeline"
        actions={
          <div className="flex items-center gap-2">
            <button
              onClick={() => setShowWebhookInfo(true)}
              className="flex items-center gap-2 border border-gray-200 hover:border-gray-300 text-gray-600 hover:text-gray-800 text-sm font-medium px-3 py-2 rounded-lg transition-colors bg-white"
            >
              <Link2 size={15} />
              Integrations
            </button>
            <button
              onClick={() => { setShowCreate(true); setError(''); setForm(emptyForm); }}
              className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium px-4 py-2 rounded-lg transition-colors"
            >
              <Plus size={16} />
              New Opportunity
            </button>
          </div>
        }
      />

      <div className="flex-1 overflow-y-auto px-8 py-6">
        <div className="flex items-center gap-3 mb-6">
          <div className="relative flex-1 max-w-md">
            <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
            <input
              type="text"
              placeholder="Search opportunities..."
              value={search}
              onChange={e => setSearch(e.target.value)}
              className="w-full pl-9 pr-4 py-2 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white"
            />
          </div>
          <select
            value={filterStage}
            onChange={e => setFilterStage(e.target.value)}
            className="text-sm border border-gray-200 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white text-gray-700"
          >
            <option value="">All Stages</option>
            {STAGES.map(s => <option key={s.value} value={s.value}>{s.label}</option>)}
          </select>
          <select
            value={filterSource}
            onChange={e => setFilterSource(e.target.value)}
            className="text-sm border border-gray-200 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white text-gray-700"
          >
            <option value="">All Sources</option>
            {SOURCES.map(s => <option key={s.value} value={s.value}>{s.label}</option>)}
          </select>
        </div>

        {loading ? (
          <div className="flex items-center justify-center h-48">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
          </div>
        ) : filtered.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-64 text-center">
            <Target size={40} className="text-gray-300 mb-3" />
            <p className="text-gray-500 font-medium">No opportunities found</p>
            <p className="text-gray-400 text-sm mt-1">Add your first lead to start tracking your pipeline</p>
            <button
              onClick={() => { setShowCreate(true); setForm(emptyForm); }}
              className="mt-4 bg-blue-600 hover:bg-blue-700 text-white text-sm px-4 py-2 rounded-lg"
            >
              Add Opportunity
            </button>
          </div>
        ) : (
          <div className="bg-white border border-gray-200 rounded-xl overflow-hidden">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-gray-200 bg-gray-50">
                  <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wider">Opportunity</th>
                  <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wider">Contact</th>
                  <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wider">Stage</th>
                  <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wider">Source</th>
                  <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wider">Value</th>
                  <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wider">Follow-up</th>
                  <th className="text-right px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wider">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {filtered.map(opp => (
                  <tr key={opp.id} className="hover:bg-gray-50 transition-colors group">
                    <td className="px-4 py-3">
                      <div className="font-medium text-gray-900 truncate max-w-[200px]">{opp.name}</div>
                      {opp.converted_to_project_id && (
                        <div className="flex items-center gap-1 mt-0.5 text-xs text-green-600">
                          <Check size={11} />
                          <span>Converted to Job</span>
                        </div>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      {opp.contact_name && (
                        <div className="font-medium text-gray-800 text-xs">{opp.contact_name}</div>
                      )}
                      {opp.contact_email && (
                        <div className="flex items-center gap-1 text-xs text-gray-500 mt-0.5">
                          <Mail size={10} />
                          <span className="truncate max-w-[160px]">{opp.contact_email}</span>
                        </div>
                      )}
                      {opp.contact_phone && (
                        <div className="flex items-center gap-1 text-xs text-gray-500 mt-0.5">
                          <Phone size={10} />
                          <span>{opp.contact_phone}</span>
                        </div>
                      )}
                    </td>
                    <td className="px-4 py-3">{stageBadge(opp.stage)}</td>
                    <td className="px-4 py-3">
                      <span className="text-xs text-gray-600 bg-gray-100 px-2 py-0.5 rounded">
                        {SOURCE_LABELS[opp.source] ?? opp.source}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      {opp.estimated_value > 0 ? (
                        <div className="flex items-center gap-1 text-gray-800 font-medium text-xs">
                          <DollarSign size={11} />
                          {fmt(opp.estimated_value)}
                        </div>
                      ) : (
                        <span className="text-gray-400 text-xs">—</span>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      {opp.next_follow_up ? (
                        <div className="flex items-center gap-1 text-xs text-gray-600">
                          <Calendar size={11} />
                          {new Date(opp.next_follow_up + 'T00:00:00').toLocaleDateString()}
                        </div>
                      ) : (
                        <span className="text-gray-400 text-xs">—</span>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center justify-end gap-1">
                        {!opp.converted_to_project_id && opp.stage !== 'lost' && (
                          <button
                            onClick={() => setShowConvert(opp)}
                            title="Convert to Job"
                            className="flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-green-700 bg-green-50 border border-green-200 rounded-lg hover:bg-green-100 transition-colors"
                          >
                            <ArrowRight size={12} />
                            Convert
                          </button>
                        )}
                        {opp.converted_to_project_id && (
                          <button
                            onClick={() => navigate(`/projects/${opp.converted_to_project_id}`)}
                            title="View Job"
                            className="flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-blue-700 bg-blue-50 border border-blue-200 rounded-lg hover:bg-blue-100 transition-colors"
                          >
                            <ExternalLink size={12} />
                            View Job
                          </button>
                        )}
                        <button
                          onClick={() => openEdit(opp)}
                          className="p-1.5 text-gray-400 hover:text-gray-700 rounded-lg hover:bg-gray-100 transition-colors"
                          title="Edit"
                        >
                          <Edit2 size={14} />
                        </button>
                        <button
                          onClick={() => setDeleteConfirm(opp.id)}
                          className="p-1.5 text-gray-400 hover:text-red-500 rounded-lg hover:bg-red-50 transition-colors"
                          title="Delete"
                        >
                          <Trash2 size={14} />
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

      <Modal open={showCreate} onClose={() => setShowCreate(false)} title="Add Opportunity" size="lg">
        <div className="p-6">
          {error && (
            <div className="mb-4 bg-red-50 border border-red-200 text-red-700 text-sm rounded-lg px-4 py-3">{error}</div>
          )}
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Opportunity Name *</label>
              <input type="text" value={form.name} onChange={set('name')}
                className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                placeholder="e.g., Smith Kitchen Remodel" />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Stage</label>
                <select value={form.stage} onChange={set('stage')}
                  className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500">
                  {STAGES.map(s => <option key={s.value} value={s.value}>{s.label}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Lead Source</label>
                <select value={form.source} onChange={set('source')}
                  className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500">
                  {SOURCES.map(s => <option key={s.value} value={s.value}>{s.label}</option>)}
                </select>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Contact Name</label>
                <input type="text" value={form.contact_name} onChange={set('contact_name')}
                  className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Contact Email</label>
                <input type="email" value={form.contact_email} onChange={set('contact_email')}
                  className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Contact Phone</label>
                <input type="tel" value={form.contact_phone} onChange={set('contact_phone')}
                  className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Estimated Value ($)</label>
                <input type="number" value={form.estimated_value} onChange={set('estimated_value')}
                  className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
              </div>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Contact Address</label>
              <input type="text" value={form.contact_address} onChange={set('contact_address')}
                className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Next Follow-up Date</label>
                <input type="date" value={form.next_follow_up} onChange={set('next_follow_up')}
                  className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">External ID (optional)</label>
                <input type="text" value={form.source_id} onChange={set('source_id')}
                  placeholder="ID from Meta / HighLevel"
                  className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
              </div>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Description</label>
              <textarea value={form.description} onChange={set('description')} rows={2}
                className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Notes</label>
              <textarea value={form.notes} onChange={set('notes')} rows={2}
                className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none" />
            </div>
          </div>
          <div className="flex justify-end gap-3 pt-4 mt-2 border-t border-gray-100">
            <button onClick={() => setShowCreate(false)} className="px-4 py-2 text-sm text-gray-600 border border-gray-200 rounded-lg hover:bg-gray-50">Cancel</button>
            <button
              onClick={handleCreate}
              disabled={!form.name.trim() || saving}
              className="px-4 py-2 text-sm bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50"
            >
              {saving ? 'Saving...' : 'Add Opportunity'}
            </button>
          </div>
        </div>
      </Modal>

      <Modal open={!!showEdit} onClose={() => setShowEdit(null)} title="Edit Opportunity" size="lg">
        <div className="p-6">
          {error && (
            <div className="mb-4 bg-red-50 border border-red-200 text-red-700 text-sm rounded-lg px-4 py-3">{error}</div>
          )}
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Opportunity Name *</label>
              <input type="text" value={editForm.name} onChange={setEdit('name')}
                className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                placeholder="e.g., Smith Kitchen Remodel" />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Stage</label>
                <select value={editForm.stage} onChange={setEdit('stage')}
                  className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500">
                  {STAGES.map(s => <option key={s.value} value={s.value}>{s.label}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Lead Source</label>
                <select value={editForm.source} onChange={setEdit('source')}
                  className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500">
                  {SOURCES.map(s => <option key={s.value} value={s.value}>{s.label}</option>)}
                </select>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Contact Name</label>
                <input type="text" value={editForm.contact_name} onChange={setEdit('contact_name')}
                  className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Contact Email</label>
                <input type="email" value={editForm.contact_email} onChange={setEdit('contact_email')}
                  className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Contact Phone</label>
                <input type="tel" value={editForm.contact_phone} onChange={setEdit('contact_phone')}
                  className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Estimated Value ($)</label>
                <input type="number" value={editForm.estimated_value} onChange={setEdit('estimated_value')}
                  className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
              </div>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Contact Address</label>
              <input type="text" value={editForm.contact_address} onChange={setEdit('contact_address')}
                className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Next Follow-up Date</label>
                <input type="date" value={editForm.next_follow_up} onChange={setEdit('next_follow_up')}
                  className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">External ID (optional)</label>
                <input type="text" value={editForm.source_id} onChange={setEdit('source_id')}
                  placeholder="ID from Meta / HighLevel"
                  className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
              </div>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Description</label>
              <textarea value={editForm.description} onChange={setEdit('description')} rows={2}
                className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Notes</label>
              <textarea value={editForm.notes} onChange={setEdit('notes')} rows={2}
                className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none" />
            </div>
          </div>
          <div className="flex justify-end gap-3 pt-4 mt-2 border-t border-gray-100">
            <button onClick={() => setShowEdit(null)} className="px-4 py-2 text-sm text-gray-600 border border-gray-200 rounded-lg hover:bg-gray-50">Cancel</button>
            <button
              onClick={handleEdit}
              disabled={!editForm.name.trim() || saving}
              className="px-4 py-2 text-sm bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50"
            >
              {saving ? 'Saving...' : 'Save Changes'}
            </button>
          </div>
        </div>
      </Modal>

      <Modal open={!!showConvert} onClose={() => setShowConvert(null)} title="Convert to Job" size="sm">
        {showConvert && (
          <div className="p-6">
            <div className="flex items-start gap-3 mb-5">
              <div className="w-10 h-10 bg-green-100 rounded-full flex items-center justify-center flex-shrink-0">
                <ArrowRight size={18} className="text-green-600" />
              </div>
              <div>
                <p className="text-sm text-gray-700">
                  This will create a new Job from <span className="font-semibold text-gray-900">{showConvert.name}</span> with all contact information pre-filled and status set to <span className="font-semibold">Estimating</span>.
                </p>
                <p className="text-xs text-gray-500 mt-2">The opportunity will be marked as Won and linked to the new job.</p>
              </div>
            </div>
            <div className="bg-gray-50 rounded-lg p-3 mb-5 space-y-1 text-xs text-gray-600">
              {showConvert.contact_name && <div><span className="font-medium">Client:</span> {showConvert.contact_name}</div>}
              {showConvert.contact_email && <div><span className="font-medium">Email:</span> {showConvert.contact_email}</div>}
              {showConvert.contact_phone && <div><span className="font-medium">Phone:</span> {showConvert.contact_phone}</div>}
              {showConvert.estimated_value > 0 && <div><span className="font-medium">Estimated Value:</span> {fmt(showConvert.estimated_value)}</div>}
            </div>
            <div className="flex justify-end gap-3">
              <button onClick={() => setShowConvert(null)} className="px-4 py-2 text-sm text-gray-600 border border-gray-200 rounded-lg hover:bg-gray-50">Cancel</button>
              <button
                onClick={handleConvertToJob}
                disabled={converting}
                className="px-4 py-2 text-sm bg-green-600 text-white rounded-lg hover:bg-green-700 disabled:opacity-50 flex items-center gap-2"
              >
                <ChevronRight size={15} />
                {converting ? 'Converting...' : 'Convert to Job'}
              </button>
            </div>
          </div>
        )}
      </Modal>

      <Modal open={!!deleteConfirm} onClose={() => setDeleteConfirm(null)} title="Delete Opportunity" size="sm">
        <div className="p-6">
          <p className="text-sm text-gray-600 mb-5">Are you sure you want to delete this opportunity? This action cannot be undone.</p>
          <div className="flex justify-end gap-3">
            <button onClick={() => setDeleteConfirm(null)} className="px-4 py-2 text-sm text-gray-600 border border-gray-200 rounded-lg hover:bg-gray-50">Cancel</button>
            <button onClick={() => deleteConfirm && handleDelete(deleteConfirm)} className="px-4 py-2 text-sm bg-red-600 text-white rounded-lg hover:bg-red-700">Delete</button>
          </div>
        </div>
      </Modal>

      <Modal open={showWebhookInfo} onClose={() => setShowWebhookInfo(false)} title="CRM Integrations" size="lg">
        <div className="p-6 space-y-5">
          <p className="text-sm text-gray-600">
            Connect Meta, HighLevel, and other marketing platforms to automatically create opportunities when new leads come in. Use the webhook URL below to configure your platform.
          </p>

          <div>
            <h3 className="text-sm font-semibold text-gray-800 mb-2">Webhook URL</h3>
            <div className="bg-gray-50 border border-gray-200 rounded-lg p-3 font-mono text-xs text-gray-700 break-all select-all">
              {webhookUrl}
            </div>
            <p className="text-xs text-gray-500 mt-1.5">Copy this URL and paste it into your marketing platform's webhook settings.</p>
          </div>

          <div className="space-y-3">
            <h3 className="text-sm font-semibold text-gray-800">Supported Platforms</h3>

            <div className="border border-gray-200 rounded-lg p-4">
              <div className="flex items-center gap-2 mb-2">
                <div className="w-6 h-6 bg-blue-600 rounded flex items-center justify-center">
                  <ExternalLink size={12} className="text-white" />
                </div>
                <span className="text-sm font-medium text-gray-800">Meta (Facebook / Instagram Ads)</span>
              </div>
              <p className="text-xs text-gray-500 mb-2">Use Meta's Lead Ads integration to send leads directly to this webhook. Configure under your Facebook Lead Ads settings using the webhook URL above.</p>
              <p className="text-xs text-gray-500">Expected fields: <code className="bg-gray-100 px-1 rounded">full_name</code>, <code className="bg-gray-100 px-1 rounded">email</code>, <code className="bg-gray-100 px-1 rounded">phone_number</code></p>
            </div>

            <div className="border border-gray-200 rounded-lg p-4">
              <div className="flex items-center gap-2 mb-2">
                <div className="w-6 h-6 bg-orange-500 rounded flex items-center justify-center">
                  <ExternalLink size={12} className="text-white" />
                </div>
                <span className="text-sm font-medium text-gray-800">HighLevel (GoHighLevel)</span>
              </div>
              <p className="text-xs text-gray-500 mb-2">In HighLevel, go to Settings → Integrations → Webhooks and add the URL above. Map contact fields to populate leads automatically.</p>
              <p className="text-xs text-gray-500">Expected fields: <code className="bg-gray-100 px-1 rounded">contact.name</code>, <code className="bg-gray-100 px-1 rounded">contact.email</code>, <code className="bg-gray-100 px-1 rounded">contact.phone</code></p>
            </div>

            <div className="border border-gray-200 rounded-lg p-4">
              <div className="flex items-center gap-2 mb-2">
                <div className="w-6 h-6 bg-gray-700 rounded flex items-center justify-center">
                  <Link2 size={12} className="text-white" />
                </div>
                <span className="text-sm font-medium text-gray-800">Generic Webhook / Zapier / Make</span>
              </div>
              <p className="text-xs text-gray-500 mb-2">Send a POST request to the webhook URL with JSON body. Use Zapier or Make to connect any platform.</p>
              <pre className="bg-gray-50 border border-gray-200 rounded p-2 text-xs text-gray-700 overflow-x-auto">{`{
  "name": "Kitchen Remodel Inquiry",
  "contact_name": "Jane Smith",
  "contact_email": "jane@example.com",
  "contact_phone": "555-1234",
  "source": "meta",
  "estimated_value": 15000
}`}</pre>
            </div>
          </div>

          <div className="flex justify-end">
            <button onClick={() => setShowWebhookInfo(false)} className="px-4 py-2 text-sm bg-gray-900 text-white rounded-lg hover:bg-gray-800">Close</button>
          </div>
        </div>
      </Modal>
    </Layout>
  );
}
