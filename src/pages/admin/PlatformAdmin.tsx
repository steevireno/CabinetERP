import { useEffect, useState } from 'react';
import { Shield, Building2, Search, ChevronDown, ChevronUp, Save, RefreshCw, AlertTriangle, CheckCircle, X, Trash2, UserPlus, Settings } from 'lucide-react';
import { Layout } from '../../components/layout/Layout';
import { Header } from '../../components/layout/Header';
import { Modal } from '../../components/ui/Modal';
import { CompanyDetailModal } from './CompanyDetailModal';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../context/AuthContext';
import { useNavigate } from 'react-router-dom';

async function adminFetch(path: string, options: RequestInit = {}) {
  const { data: { session } } = await supabase.auth.getSession();
  if (!session?.access_token) {
    return { error: 'No active session' };
  }
  const baseUrl = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/platform-admin`;
  const res = await fetch(`${baseUrl}${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${session.access_token}`,
      'Apikey': import.meta.env.VITE_SUPABASE_ANON_KEY,
      ...options.headers,
    },
  });
  const text = await res.text();
  try {
    return JSON.parse(text);
  } catch {
    return { error: `Unexpected response (${res.status}): ${text.slice(0, 200)}` };
  }
}

interface CompanyStat {
  id: string;
  name: string;
  slug: string;
  email: string;
  phone: string;
  is_active: boolean;
  max_users: number;
  subscription_plan: string;
  subscription_status: string;
  trial_ends_at: string | null;
  admin_notes: string;
  created_at: string;
  total_users: number;
  active_users: number;
}

interface PlatformAdmin {
  id: string;
  user_id: string;
  email: string;
  created_at: string;
}

type SortKey = 'name' | 'created_at' | 'active_users' | 'subscription_plan' | 'subscription_status';

const PLANS = ['starter', 'professional', 'enterprise', 'trial'];
const STATUSES = ['active', 'trial', 'suspended', 'cancelled'];

const PLAN_LIMITS: Record<string, number> = {
  starter: 5,
  professional: 20,
  enterprise: 999,
  trial: 3,
};

const PLAN_COLORS: Record<string, string> = {
  starter: 'bg-gray-100 text-gray-700',
  professional: 'bg-blue-100 text-blue-700',
  enterprise: 'bg-amber-100 text-amber-700',
  trial: 'bg-teal-100 text-teal-700',
};

const STATUS_COLORS: Record<string, string> = {
  active: 'bg-emerald-100 text-emerald-700',
  trial: 'bg-teal-100 text-teal-700',
  suspended: 'bg-red-100 text-red-700',
  cancelled: 'bg-gray-100 text-gray-500',
};

export function PlatformAdminPage() {
  const { profile, loading: authLoading, profileLoaded, isPlatformAdmin } = useAuth();
  const navigate = useNavigate();
  const [companies, setCompanies] = useState<CompanyStat[]>([]);
  const [loading, setLoading] = useState(true);
  const [checking, setChecking] = useState(true);
  const [search, setSearch] = useState('');
  const [filterStatus, setFilterStatus] = useState('');
  const [filterPlan, setFilterPlan] = useState('');
  const [sortKey, setSortKey] = useState<SortKey>('created_at');
  const [sortAsc, setSortAsc] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editForm, setEditForm] = useState<Partial<CompanyStat>>({});
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<{ type: 'success' | 'error'; msg: string } | null>(null);

  const [deleteCompany, setDeleteCompany] = useState<CompanyStat | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [deleteConfirmText, setDeleteConfirmText] = useState('');

  const [detailCompany, setDetailCompany] = useState<CompanyStat | null>(null);

  const [showAdmins, setShowAdmins] = useState(false);
  const [platformAdmins, setPlatformAdmins] = useState<PlatformAdmin[]>([]);
  const [adminsLoading, setAdminsLoading] = useState(false);
  const [newAdminEmail, setNewAdminEmail] = useState('');
  const [addingAdmin, setAddingAdmin] = useState(false);
  const [removingAdminId, setRemovingAdminId] = useState<string | null>(null);

  useEffect(() => {
    if (authLoading || !profileLoaded) return;
    if (!profile?.id) { setChecking(false); navigate('/dashboard'); return; }
    setChecking(false);
    if (isPlatformAdmin) {
      fetchCompanies();
    } else {
      navigate('/dashboard');
    }
  }, [profile?.id, authLoading, profileLoaded, isPlatformAdmin]);

  const fetchCompanies = async () => {
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from('company_license_stats')
        .select('*')
        .order('created_at', { ascending: false });
      if (error) {
        showToast('error', `Failed to load companies: ${error.message}`);
        setCompanies([]);
      } else {
        setCompanies((data as CompanyStat[]) ?? []);
      }
    } catch (e) {
      showToast('error', 'Failed to load companies');
      setCompanies([]);
    }
    setLoading(false);
  };

  const fetchAdmins = async () => {
    setAdminsLoading(true);
    const { data } = await supabase.from('platform_admins').select('*').order('created_at');
    setPlatformAdmins((data as PlatformAdmin[]) ?? []);
    setAdminsLoading(false);
  };

  const showToast = (type: 'success' | 'error', msg: string) => {
    setToast({ type, msg });
    setTimeout(() => setToast(null), 4000);
  };

  const startEdit = (company: CompanyStat) => {
    setEditingId(company.id);
    setEditForm({
      max_users: company.max_users,
      is_active: company.is_active,
      subscription_plan: company.subscription_plan,
      subscription_status: company.subscription_status,
      trial_ends_at: company.trial_ends_at,
      admin_notes: company.admin_notes,
    });
  };

  const cancelEdit = () => { setEditingId(null); setEditForm({}); };

  const saveEdit = async (companyId: string) => {
    setSaving(true);
    const result = await adminFetch('/company-license', {
      method: 'PUT',
      body: JSON.stringify({
        companyId,
        max_users: editForm.max_users,
        is_active: editForm.is_active,
        subscription_plan: editForm.subscription_plan,
        subscription_status: editForm.subscription_status,
        trial_ends_at: editForm.trial_ends_at || null,
        admin_notes: editForm.admin_notes,
      }),
    });

    if (result.error) {
      showToast('error', `Save failed: ${result.error}`);
    } else {
      setCompanies(prev => prev.map(c => c.id === companyId ? { ...c, ...editForm as CompanyStat } : c));
      showToast('success', 'Company license updated');
      setEditingId(null);
      setEditForm({});
    }
    setSaving(false);
  };

  const toggleActive = async (company: CompanyStat) => {
    const newActive = !company.is_active;
    const result = await adminFetch('/company-active', {
      method: 'PATCH',
      body: JSON.stringify({ companyId: company.id, is_active: newActive }),
    });
    if (!result.error) {
      setCompanies(prev => prev.map(c => c.id === company.id ? { ...c, is_active: newActive } : c));
      showToast('success', `${company.name} ${newActive ? 'activated' : 'suspended'}`);
    } else {
      showToast('error', `Failed: ${result.error}`);
    }
  };

  const handleDeleteCompany = async () => {
    if (!deleteCompany) return;
    setDeleting(true);
    const result = await adminFetch(`/company/${deleteCompany.id}`, { method: 'DELETE' });
    if (result.error) {
      showToast('error', `Delete failed: ${result.error}`);
    } else {
      setCompanies(prev => prev.filter(c => c.id !== deleteCompany.id));
      showToast('success', `"${deleteCompany.name}" has been permanently deleted`);
      setDeleteCompany(null);
      setDeleteConfirmText('');
    }
    setDeleting(false);
  };

  const handleAddAdmin = async () => {
    if (!newAdminEmail.trim()) return;
    setAddingAdmin(true);
    const { data: authUsers, error: lookupError } = await supabase
      .from('profiles')
      .select('id, first_name, last_name')
      .ilike('email', newAdminEmail.trim())
      .maybeSingle();

    if (lookupError || !authUsers) {
      showToast('error', 'No user found with that email address');
      setAddingAdmin(false);
      return;
    }

    const { error } = await supabase.from('platform_admins').insert({
      user_id: authUsers.id,
      email: newAdminEmail.trim().toLowerCase(),
    });

    if (error) {
      showToast('error', error.message.includes('duplicate') ? 'This user is already a platform admin' : `Failed: ${error.message}`);
    } else {
      showToast('success', `${newAdminEmail} added as platform admin`);
      setNewAdminEmail('');
      fetchAdmins();
    }
    setAddingAdmin(false);
  };

  const handleRemoveAdmin = async (admin: PlatformAdmin) => {
    if (admin.user_id === profile?.id) {
      showToast('error', 'You cannot remove yourself as a platform admin');
      return;
    }
    setRemovingAdminId(admin.id);
    const { error } = await supabase.from('platform_admins').delete().eq('id', admin.id);
    if (error) {
      showToast('error', `Failed: ${error.message}`);
    } else {
      setPlatformAdmins(prev => prev.filter(a => a.id !== admin.id));
      showToast('success', `${admin.email} removed as platform admin`);
    }
    setRemovingAdminId(null);
  };

  const handleSort = (key: SortKey) => {
    if (sortKey === key) setSortAsc(a => !a);
    else { setSortKey(key); setSortAsc(true); }
  };

  const SortIcon = ({ k }: { k: SortKey }) =>
    sortKey === k ? (sortAsc ? <ChevronUp size={12} /> : <ChevronDown size={12} />) : <ChevronDown size={12} className="opacity-30" />;

  const filtered = companies
    .filter(c => {
      const q = search.toLowerCase();
      const matchSearch = !q || c.name.toLowerCase().includes(q) || c.email.toLowerCase().includes(q) || c.slug.toLowerCase().includes(q);
      const matchStatus = !filterStatus || c.subscription_status === filterStatus;
      const matchPlan = !filterPlan || c.subscription_plan === filterPlan;
      return matchSearch && matchStatus && matchPlan;
    })
    .sort((a, b) => {
      let av: string | number = a[sortKey] ?? '';
      let bv: string | number = b[sortKey] ?? '';
      if (typeof av === 'string') av = av.toLowerCase();
      if (typeof bv === 'string') bv = bv.toLowerCase();
      if (av < bv) return sortAsc ? -1 : 1;
      if (av > bv) return sortAsc ? 1 : -1;
      return 0;
    });

  const totalUsers = companies.reduce((s, c) => s + (c.active_users ?? 0), 0);
  const activeCompanies = companies.filter(c => c.is_active).length;
  const trialCompanies = companies.filter(c => c.subscription_status === 'trial').length;

  if (checking) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  if (!isPlatformAdmin) return null;

  return (
    <Layout>
      <Header
        title="Platform Administration"
        subtitle="Manage company licenses, subscriptions, and seat limits"
        actions={
          <button
            onClick={() => { setShowAdmins(true); fetchAdmins(); }}
            className="flex items-center gap-2 text-sm text-gray-600 border border-gray-200 px-3 py-1.5 rounded-lg hover:bg-gray-50 transition-colors"
          >
            <Shield size={14} />
            Manage Admins
          </button>
        }
      />

      <div className="flex-1 overflow-y-auto px-8 py-6">
        {toast && (
          <div className={`fixed top-6 right-6 z-50 flex items-center gap-2 px-4 py-3 rounded-xl shadow-lg text-sm font-medium border ${toast.type === 'success' ? 'bg-emerald-50 border-emerald-200 text-emerald-800' : 'bg-red-50 border-red-200 text-red-800'}`}>
            {toast.type === 'success' ? <CheckCircle size={15} /> : <AlertTriangle size={15} />}
            {toast.msg}
            <button onClick={() => setToast(null)} className="ml-2 opacity-60 hover:opacity-100"><X size={13} /></button>
          </div>
        )}

        <div className="grid grid-cols-4 gap-4 mb-6">
          {[
            { label: 'Total Companies', value: companies.length, color: 'bg-gray-900', text: 'text-white' },
            { label: 'Active Companies', value: activeCompanies, color: 'bg-emerald-50', text: 'text-emerald-700' },
            { label: 'On Trial', value: trialCompanies, color: 'bg-teal-50', text: 'text-teal-700' },
            { label: 'Licensed Users', value: totalUsers, color: 'bg-blue-50', text: 'text-blue-700' },
          ].map(card => (
            <div key={card.label} className={`${card.color} rounded-xl p-4 border border-gray-200`}>
              <p className={`text-xs font-medium ${card.text} opacity-70`}>{card.label}</p>
              <p className={`text-2xl font-bold ${card.text} mt-1`}>{card.value}</p>
            </div>
          ))}
        </div>

        <div className="flex items-center gap-3 mb-5">
          <div className="relative flex-1 max-w-sm">
            <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
            <input
              type="text"
              placeholder="Search companies..."
              value={search}
              onChange={e => setSearch(e.target.value)}
              className="w-full pl-9 pr-4 py-2 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white"
            />
          </div>
          <select value={filterPlan} onChange={e => setFilterPlan(e.target.value)} className="text-sm border border-gray-200 rounded-lg px-3 py-2 bg-white focus:outline-none focus:ring-2 focus:ring-blue-500">
            <option value="">All Plans</option>
            {PLANS.map(p => <option key={p} value={p}>{p.charAt(0).toUpperCase() + p.slice(1)}</option>)}
          </select>
          <select value={filterStatus} onChange={e => setFilterStatus(e.target.value)} className="text-sm border border-gray-200 rounded-lg px-3 py-2 bg-white focus:outline-none focus:ring-2 focus:ring-blue-500">
            <option value="">All Statuses</option>
            {STATUSES.map(s => <option key={s} value={s}>{s.charAt(0).toUpperCase() + s.slice(1)}</option>)}
          </select>
          <button onClick={fetchCompanies} className="p-2 text-gray-500 hover:text-blue-600 hover:bg-blue-50 border border-gray-200 rounded-lg transition-colors" title="Refresh">
            <RefreshCw size={15} />
          </button>
          <p className="text-sm text-gray-400 ml-auto">{filtered.length} of {companies.length} companies</p>
        </div>

        {loading ? (
          <div className="flex items-center justify-center h-48">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
          </div>
        ) : filtered.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-48 text-center">
            <Building2 size={36} className="text-gray-300 mb-3" />
            <p className="text-gray-500">No companies found</p>
          </div>
        ) : (
          <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
            <table className="w-full text-sm">
              <thead className="bg-gray-50 border-b border-gray-200">
                <tr>
                  <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500">
                    <button onClick={() => handleSort('name')} className="flex items-center gap-1 hover:text-gray-700">Company <SortIcon k="name" /></button>
                  </th>
                  <th className="text-center px-3 py-3 text-xs font-semibold text-gray-500">
                    <button onClick={() => handleSort('subscription_plan')} className="flex items-center gap-1 hover:text-gray-700">Plan <SortIcon k="subscription_plan" /></button>
                  </th>
                  <th className="text-center px-3 py-3 text-xs font-semibold text-gray-500">
                    <button onClick={() => handleSort('subscription_status')} className="flex items-center gap-1 hover:text-gray-700">Status <SortIcon k="subscription_status" /></button>
                  </th>
                  <th className="text-center px-3 py-3 text-xs font-semibold text-gray-500">
                    <button onClick={() => handleSort('active_users')} className="flex items-center gap-1 hover:text-gray-700">Users <SortIcon k="active_users" /></button>
                  </th>
                  <th className="text-center px-3 py-3 text-xs font-semibold text-gray-500">Seat Limit</th>
                  <th className="text-left px-3 py-3 text-xs font-semibold text-gray-500">Trial Ends</th>
                  <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500">
                    <button onClick={() => handleSort('created_at')} className="flex items-center gap-1 hover:text-gray-700">Registered <SortIcon k="created_at" /></button>
                  </th>
                  <th className="text-center px-4 py-3 text-xs font-semibold text-gray-500">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {filtered.map(company => {
                  const isEditing = editingId === company.id;
                  const effectiveMax = company.subscription_status === 'trial' ? 3 : company.max_users;
                  const seatPct = effectiveMax > 0 ? Math.min(100, (company.active_users / effectiveMax) * 100) : 0;
                  const overLimit = company.active_users > effectiveMax;

                  return (
                    <tr key={company.id} className={`hover:bg-gray-50 ${!company.is_active ? 'opacity-60' : ''}`}>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2.5">
                          <div className="w-8 h-8 bg-blue-100 rounded-lg flex items-center justify-center text-blue-700 font-bold text-xs flex-shrink-0">
                            {company.name[0]?.toUpperCase()}
                          </div>
                          <div>
                            <p className="font-semibold text-gray-900">{company.name}</p>
                            <p className="text-xs text-gray-400">{company.email || company.slug}</p>
                          </div>
                        </div>
                      </td>

                      <td className="px-3 py-3 text-center">
                        {isEditing ? (
                          <select
                            value={editForm.subscription_plan}
                            onChange={e => {
                              const plan = e.target.value;
                              setEditForm(f => ({ ...f, subscription_plan: plan, max_users: PLAN_LIMITS[plan] ?? f.max_users }));
                            }}
                            className="text-xs border border-gray-200 rounded-lg px-2 py-1 bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                          >
                            {PLANS.map(p => <option key={p} value={p}>{p.charAt(0).toUpperCase() + p.slice(1)}</option>)}
                          </select>
                        ) : (
                          <span className={`text-xs px-2.5 py-1 rounded-full font-medium capitalize ${PLAN_COLORS[company.subscription_plan] ?? 'bg-gray-100 text-gray-600'}`}>
                            {company.subscription_plan}
                          </span>
                        )}
                      </td>

                      <td className="px-3 py-3 text-center">
                        {isEditing ? (
                          <select
                            value={editForm.subscription_status}
                            onChange={e => setEditForm(f => ({ ...f, subscription_status: e.target.value }))}
                            className="text-xs border border-gray-200 rounded-lg px-2 py-1 bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                          >
                            {STATUSES.map(s => <option key={s} value={s}>{s.charAt(0).toUpperCase() + s.slice(1)}</option>)}
                          </select>
                        ) : (
                          <span className={`text-xs px-2.5 py-1 rounded-full font-medium capitalize ${STATUS_COLORS[company.subscription_status] ?? 'bg-gray-100 text-gray-600'}`}>
                            {company.subscription_status}
                          </span>
                        )}
                      </td>

                      <td className="px-3 py-3 text-center">
                        <div className="flex flex-col items-center gap-1">
                          <span className={`text-sm font-bold ${overLimit ? 'text-red-600' : 'text-gray-900'}`}>
                            {company.active_users} / {effectiveMax}
                          </span>
                          <div className="w-16 h-1.5 bg-gray-100 rounded-full overflow-hidden">
                            <div
                              className={`h-full rounded-full transition-all ${overLimit ? 'bg-red-500' : seatPct > 80 ? 'bg-amber-500' : 'bg-emerald-500'}`}
                              style={{ width: `${Math.min(seatPct, 100)}%` }}
                            />
                          </div>
                        </div>
                      </td>

                      <td className="px-3 py-3 text-center">
                        {isEditing ? (
                          <input
                            type="number"
                            min="1"
                            value={editForm.max_users}
                            onChange={e => setEditForm(f => ({ ...f, max_users: parseInt(e.target.value) || 1 }))}
                            className="w-16 text-center text-sm border border-gray-200 rounded-lg px-2 py-1 focus:outline-none focus:ring-2 focus:ring-blue-500"
                          />
                        ) : (
                          <span className="text-sm font-medium text-gray-700">
                            {effectiveMax}
                            {company.subscription_status === 'trial' && (
                              <span className="ml-1 text-xs text-amber-500" title="Trial accounts are capped at 3 users">(trial cap)</span>
                            )}
                          </span>
                        )}
                      </td>

                      <td className="px-3 py-3">
                        {isEditing ? (
                          <input
                            type="date"
                            value={editForm.trial_ends_at ? editForm.trial_ends_at.split('T')[0] : ''}
                            onChange={e => setEditForm(f => ({ ...f, trial_ends_at: e.target.value ? `${e.target.value}T12:00:00Z` : null }))}
                            className="text-xs border border-gray-200 rounded-lg px-2 py-1 focus:outline-none focus:ring-2 focus:ring-blue-500"
                          />
                        ) : company.trial_ends_at ? (
                          <span className="text-xs text-gray-500">{new Date(company.trial_ends_at).toLocaleDateString('en-US', { timeZone: 'UTC', month: 'short', day: 'numeric', year: 'numeric' })}</span>
                        ) : (
                          <span className="text-xs text-gray-300">—</span>
                        )}
                      </td>

                      <td className="px-4 py-3 text-xs text-gray-400">
                        {new Date(company.created_at).toLocaleDateString()}
                      </td>

                      <td className="px-4 py-3">
                        <div className="flex items-center justify-center gap-1">
                          {isEditing ? (
                            <>
                              <button
                                onClick={() => saveEdit(company.id)}
                                disabled={saving}
                                className="flex items-center gap-1 text-xs bg-blue-600 text-white px-2.5 py-1.5 rounded-lg hover:bg-blue-700 disabled:opacity-50"
                              >
                                <Save size={11} /> {saving ? 'Saving...' : 'Save'}
                              </button>
                              <button onClick={cancelEdit} className="text-xs text-gray-500 border border-gray-200 px-2.5 py-1.5 rounded-lg hover:bg-gray-50">Cancel</button>
                            </>
                          ) : (
                            <>
                              <button
                                onClick={() => setDetailCompany(company)}
                                className="flex items-center gap-1 text-xs text-blue-600 border border-blue-200 px-2.5 py-1.5 rounded-lg hover:bg-blue-50 transition-colors"
                                title="Manage company"
                              >
                                <Settings size={11} /> Manage
                              </button>
                              <button
                                onClick={() => startEdit(company)}
                                className="text-xs text-gray-600 border border-gray-200 px-2.5 py-1.5 rounded-lg hover:bg-gray-50 hover:text-blue-600"
                              >
                                License
                              </button>
                              <button
                                onClick={() => toggleActive(company)}
                                className={`text-xs px-2.5 py-1.5 rounded-lg border transition-colors ${company.is_active ? 'text-amber-600 border-amber-200 hover:bg-amber-50' : 'text-emerald-600 border-emerald-200 hover:bg-emerald-50'}`}
                              >
                                {company.is_active ? 'Suspend' : 'Activate'}
                              </button>
                              <button
                                onClick={() => { setDeleteCompany(company); setDeleteConfirmText(''); }}
                                className="text-xs text-red-600 border border-red-200 px-2.5 py-1.5 rounded-lg hover:bg-red-50 transition-colors"
                                title="Delete company"
                              >
                                <Trash2 size={12} />
                              </button>
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>

            {editingId && (
              <div className="border-t border-gray-200 bg-gray-50 px-4 py-3">
                <div className="max-w-lg">
                  <label className="block text-xs font-medium text-gray-600 mb-1">Admin Notes</label>
                  <textarea
                    value={editForm.admin_notes ?? ''}
                    onChange={e => setEditForm(f => ({ ...f, admin_notes: e.target.value }))}
                    rows={2}
                    placeholder="Internal notes about this account..."
                    className="w-full text-sm border border-gray-200 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none"
                  />
                </div>
              </div>
            )}
          </div>
        )}

        <div className="mt-6 bg-white rounded-xl border border-gray-200 p-5">
          <h3 className="font-semibold text-gray-900 flex items-center gap-2 mb-4"><Shield size={16} /> Plan Reference</h3>
          <div className="grid grid-cols-4 gap-3">
            {PLANS.map(plan => (
              <div key={plan} className="bg-gray-50 rounded-lg p-3 border border-gray-100">
                <div className="flex items-center justify-between mb-1">
                  <span className={`text-xs px-2 py-0.5 rounded-full font-medium capitalize ${PLAN_COLORS[plan]}`}>{plan}</span>
                </div>
                <p className="text-xs text-gray-500 mt-1">
                  Default seat limit: <span className="font-semibold text-gray-700">{PLAN_LIMITS[plan] === 999 ? 'Unlimited' : PLAN_LIMITS[plan]}</span>
                </p>
              </div>
            ))}
          </div>
        </div>
      </div>

      <CompanyDetailModal
        company={detailCompany}
        onClose={() => setDetailCompany(null)}
        onCompanyUpdated={updated => setCompanies(prev => prev.map(c => c.id === updated.id ? { ...c, ...updated } : c))}
        showToast={showToast}
      />

      <Modal open={!!deleteCompany} onClose={() => { setDeleteCompany(null); setDeleteConfirmText(''); }} title="Delete Company" size="sm">
        <div className="p-6">
          <div className="flex items-start gap-3 mb-5">
            <div className="w-10 h-10 bg-red-100 rounded-full flex items-center justify-center flex-shrink-0">
              <AlertTriangle size={18} className="text-red-600" />
            </div>
            <div>
              <p className="text-sm font-semibold text-gray-900 mb-1">This action is permanent and irreversible</p>
              <p className="text-sm text-gray-600">
                Deleting <span className="font-semibold text-gray-900">"{deleteCompany?.name}"</span> will permanently remove the company and all associated data including all projects, jobs, takeoffs, BOM items, invoices, and purchase orders.
              </p>
            </div>
          </div>
          <div className="mb-5">
            <label className="block text-xs font-medium text-gray-600 mb-1.5">
              Type <span className="font-mono font-bold text-gray-900">{deleteCompany?.name}</span> to confirm
            </label>
            <input
              type="text"
              value={deleteConfirmText}
              onChange={e => setDeleteConfirmText(e.target.value)}
              placeholder="Company name..."
              className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-red-500"
            />
          </div>
          <div className="flex justify-end gap-3">
            <button
              onClick={() => { setDeleteCompany(null); setDeleteConfirmText(''); }}
              disabled={deleting}
              className="px-4 py-2 text-sm text-gray-600 border border-gray-200 rounded-lg hover:bg-gray-50 disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              onClick={handleDeleteCompany}
              disabled={deleting || deleteConfirmText !== deleteCompany?.name}
              className="flex items-center gap-2 px-4 py-2 text-sm bg-red-600 text-white rounded-lg hover:bg-red-700 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <Trash2 size={14} />
              {deleting ? 'Deleting...' : 'Delete Company'}
            </button>
          </div>
        </div>
      </Modal>

      <Modal open={showAdmins} onClose={() => setShowAdmins(false)} title="Platform Administrators" size="md">
        <div className="p-6">
          <p className="text-sm text-gray-500 mb-5">Platform admins have full access to this administration panel and can manage all companies.</p>

          <div className="flex gap-2 mb-5">
            <input
              type="email"
              value={newAdminEmail}
              onChange={e => setNewAdminEmail(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && handleAddAdmin()}
              placeholder="Enter user email address..."
              className="flex-1 border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
            <button
              onClick={handleAddAdmin}
              disabled={addingAdmin || !newAdminEmail.trim()}
              className="flex items-center gap-2 bg-blue-600 text-white text-sm px-4 py-2 rounded-lg hover:bg-blue-700 disabled:opacity-50"
            >
              <UserPlus size={14} />
              {addingAdmin ? 'Adding...' : 'Add'}
            </button>
          </div>

          {adminsLoading ? (
            <div className="flex items-center justify-center h-24">
              <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-blue-600"></div>
            </div>
          ) : platformAdmins.length === 0 ? (
            <div className="text-center py-8 text-gray-400 text-sm">No platform admins found</div>
          ) : (
            <div className="divide-y divide-gray-100 border border-gray-200 rounded-xl overflow-hidden">
              {platformAdmins.map(admin => (
                <div key={admin.id} className="flex items-center justify-between px-4 py-3 hover:bg-gray-50">
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 bg-blue-100 rounded-full flex items-center justify-center text-blue-700 font-bold text-xs">
                      {admin.email[0]?.toUpperCase()}
                    </div>
                    <div>
                      <p className="text-sm font-medium text-gray-900">{admin.email}</p>
                      <p className="text-xs text-gray-400">Added {new Date(admin.created_at).toLocaleDateString()}</p>
                    </div>
                  </div>
                  {admin.user_id === profile?.id ? (
                    <span className="text-xs text-gray-400 px-2.5 py-1 bg-gray-100 rounded-full">You</span>
                  ) : (
                    <button
                      onClick={() => handleRemoveAdmin(admin)}
                      disabled={removingAdminId === admin.id}
                      className="text-xs text-red-600 border border-red-200 px-2.5 py-1.5 rounded-lg hover:bg-red-50 disabled:opacity-50 transition-colors"
                    >
                      {removingAdminId === admin.id ? 'Removing...' : 'Remove'}
                    </button>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </Modal>
    </Layout>
  );
}
