import { useEffect, useState } from 'react';
import { Save, Mail, Phone, Globe, MapPin, Users, UserCog, Building2 } from 'lucide-react';
import { Modal } from '../../components/ui/Modal';
import { supabase } from '../../lib/supabase';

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

interface CompanyProfile {
  id: string;
  first_name: string;
  last_name: string;
  email: string;
  role: string;
  is_active: boolean;
  created_at: string;
}

interface FullCompany {
  id: string;
  name: string;
  email: string;
  phone: string;
  website: string;
  address: string;
  city: string;
  state: string;
  zip: string;
}

const ROLES = ['owner', 'admin', 'manager', 'estimator', 'shop_worker', 'viewer'];

interface Props {
  company: CompanyStat | null;
  onClose: () => void;
  onCompanyUpdated: (updated: Partial<CompanyStat> & { id: string }) => void;
  showToast: (type: 'success' | 'error', msg: string) => void;
}

type Tab = 'info' | 'users';

async function adminFetch(path: string, options: RequestInit = {}) {
  const { data: { session } } = await supabase.auth.getSession();
  const baseUrl = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/platform-admin`;
  const res = await fetch(`${baseUrl}${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${session?.access_token}`,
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

export function CompanyDetailModal({ company, onClose, onCompanyUpdated, showToast }: Props) {
  const [tab, setTab] = useState<Tab>('info');
  const [infoForm, setInfoForm] = useState<FullCompany>({ id: '', name: '', email: '', phone: '', website: '', address: '', city: '', state: '', zip: '' });
  const [users, setUsers] = useState<CompanyProfile[]>([]);
  const [savingInfo, setSavingInfo] = useState(false);
  const [loadingUsers, setLoadingUsers] = useState(false);

  useEffect(() => {
    if (!company) return;
    setTab('info');
    setInfoForm({ id: company.id, name: company.name ?? '', email: company.email ?? '', phone: company.phone ?? '', website: '', address: '', city: '', state: '', zip: '' });
    loadFullCompany(company.id);
    loadUsers(company.id);
  }, [company?.id]);

  const loadFullCompany = async (id: string) => {
    const result = await adminFetch(`/company/${id}`);
    if (result.error) {
      showToast('error', `Failed to load company: ${result.error}`);
      return;
    }
    const data = result.data;
    if (data) {
      setInfoForm({
        id: data.id,
        name: data.name ?? '',
        email: data.email ?? '',
        phone: data.phone ?? '',
        website: data.website ?? '',
        address: data.address ?? '',
        city: data.city ?? '',
        state: data.state ?? '',
        zip: data.zip ?? '',
      });
    }
  };

  const loadUsers = async (id: string) => {
    setLoadingUsers(true);
    const result = await adminFetch(`/company/${id}/users`);
    if (result.error) {
      showToast('error', `Failed to load users: ${result.error}`);
      setUsers([]);
    } else {
      setUsers((result.data as CompanyProfile[]) ?? []);
    }
    setLoadingUsers(false);
  };

  const saveInfo = async () => {
    if (!company) return;
    setSavingInfo(true);
    const result = await adminFetch(`/company/${company.id}`, {
      method: 'PUT',
      body: JSON.stringify({
        name: infoForm.name,
        email: infoForm.email,
        phone: infoForm.phone,
        website: infoForm.website,
        address: infoForm.address,
        city: infoForm.city,
        state: infoForm.state,
        zip: infoForm.zip,
      }),
    });
    setSavingInfo(false);
    if (result.error) {
      showToast('error', `Failed to save: ${result.error}`);
    } else {
      onCompanyUpdated({ id: company.id, name: infoForm.name, email: infoForm.email, phone: infoForm.phone });
      showToast('success', 'Company information updated');
    }
  };

  const updateUserRole = async (userId: string, role: string) => {
    const result = await adminFetch(`/user/${userId}`, {
      method: 'PUT',
      body: JSON.stringify({ role }),
    });
    if (!result.error) {
      setUsers(u => u.map(user => user.id === userId ? { ...user, role } : user));
    } else {
      showToast('error', `Failed to update role: ${result.error}`);
    }
  };

  const toggleUserActive = async (userId: string, isActive: boolean) => {
    const result = await adminFetch(`/user/${userId}`, {
      method: 'PUT',
      body: JSON.stringify({ is_active: !isActive }),
    });
    if (!result.error) {
      setUsers(u => u.map(user => user.id === userId ? { ...user, is_active: !isActive } : user));
    } else {
      showToast('error', `Failed to update user: ${result.error}`);
    }
  };

  const setF = (k: keyof FullCompany) => (e: React.ChangeEvent<HTMLInputElement>) => setInfoForm(f => ({ ...f, [k]: e.target.value }));

  return (
    <Modal open={!!company} onClose={onClose} title={company?.name ?? ''} size="lg">
      <div className="flex gap-1 px-6 pt-4 border-b border-gray-100">
        <button
          onClick={() => setTab('info')}
          className={`flex items-center gap-2 px-4 py-2.5 text-sm font-medium rounded-t-lg transition-colors ${tab === 'info' ? 'text-blue-600 border-b-2 border-blue-600' : 'text-gray-500 hover:text-gray-700'}`}
        >
          <Building2 size={14} /> Company Info
        </button>
        <button
          onClick={() => setTab('users')}
          className={`flex items-center gap-2 px-4 py-2.5 text-sm font-medium rounded-t-lg transition-colors ${tab === 'users' ? 'text-blue-600 border-b-2 border-blue-600' : 'text-gray-500 hover:text-gray-700'}`}
        >
          <Users size={14} /> Users & Permissions
          <span className="ml-1 text-xs bg-gray-100 text-gray-600 px-1.5 py-0.5 rounded-full">{users.length}</span>
        </button>
      </div>

      <div className="p-6">
        {tab === 'info' && (
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Company Name</label>
              <input type="text" value={infoForm.name} onChange={setF('name')} className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Email</label>
                <div className="flex items-center gap-2 border border-gray-200 rounded-lg px-3 py-2">
                  <Mail size={14} className="text-gray-400 flex-shrink-0" />
                  <input type="email" value={infoForm.email} onChange={setF('email')} className="flex-1 text-sm focus:outline-none" />
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Phone</label>
                <div className="flex items-center gap-2 border border-gray-200 rounded-lg px-3 py-2">
                  <Phone size={14} className="text-gray-400 flex-shrink-0" />
                  <input type="tel" value={infoForm.phone} onChange={setF('phone')} className="flex-1 text-sm focus:outline-none" />
                </div>
              </div>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Website</label>
              <div className="flex items-center gap-2 border border-gray-200 rounded-lg px-3 py-2">
                <Globe size={14} className="text-gray-400 flex-shrink-0" />
                <input type="text" value={infoForm.website} onChange={setF('website')} placeholder="https://..." className="flex-1 text-sm focus:outline-none" />
              </div>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Address</label>
              <div className="flex items-center gap-2 border border-gray-200 rounded-lg px-3 py-2">
                <MapPin size={14} className="text-gray-400 flex-shrink-0" />
                <input type="text" value={infoForm.address} onChange={setF('address')} className="flex-1 text-sm focus:outline-none" />
              </div>
            </div>
            <div className="grid grid-cols-3 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">City</label>
                <input type="text" value={infoForm.city} onChange={setF('city')} className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">State</label>
                <input type="text" value={infoForm.state} onChange={setF('state')} className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">ZIP</label>
                <input type="text" value={infoForm.zip} onChange={setF('zip')} className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
              </div>
            </div>
            <div className="flex justify-end pt-2">
              <button onClick={saveInfo} disabled={savingInfo} className="flex items-center gap-2 bg-blue-600 text-white text-sm px-4 py-2 rounded-lg hover:bg-blue-700 disabled:opacity-60">
                <Save size={14} /> {savingInfo ? 'Saving...' : 'Save Changes'}
              </button>
            </div>
          </div>
        )}

        {tab === 'users' && (
          <div>
            {loadingUsers ? (
              <div className="flex items-center justify-center h-32">
                <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-blue-600"></div>
              </div>
            ) : users.length === 0 ? (
              <div className="text-center py-12 text-gray-400">
                <UserCog size={32} className="mx-auto mb-3 opacity-40" />
                <p className="text-sm">No users in this company</p>
              </div>
            ) : (
              <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
                <table className="w-full text-sm">
                  <thead className="bg-gray-50 border-b border-gray-200">
                    <tr>
                      <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500">User</th>
                      <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500">Email</th>
                      <th className="text-center px-4 py-3 text-xs font-semibold text-gray-500">Role</th>
                      <th className="text-center px-4 py-3 text-xs font-semibold text-gray-500">Status</th>
                      <th className="text-center px-4 py-3 text-xs font-semibold text-gray-500">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {users.map(u => (
                      <tr key={u.id} className="hover:bg-gray-50">
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-2">
                            <div className="w-7 h-7 bg-blue-100 rounded-full flex items-center justify-center text-blue-700 text-xs font-bold flex-shrink-0">
                              {u.first_name?.[0]?.toUpperCase() ?? '?'}
                            </div>
                            <p className="font-medium text-gray-900">{u.first_name} {u.last_name}</p>
                          </div>
                        </td>
                        <td className="px-4 py-3 text-gray-500 text-xs">{u.email}</td>
                        <td className="px-4 py-3 text-center">
                          <select
                            value={u.role}
                            onChange={e => updateUserRole(u.id, e.target.value)}
                            className="text-xs border border-gray-200 rounded-lg px-2 py-1 bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                          >
                            {ROLES.map(r => <option key={r} value={r}>{r.replace('_', ' ')}</option>)}
                          </select>
                        </td>
                        <td className="px-4 py-3 text-center">
                          <span className={`text-xs px-2.5 py-0.5 rounded-full font-medium ${u.is_active ? 'bg-emerald-100 text-emerald-700' : 'bg-gray-100 text-gray-500'}`}>
                            {u.is_active ? 'Active' : 'Inactive'}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-center">
                          <button
                            onClick={() => toggleUserActive(u.id, u.is_active)}
                            className="text-xs text-gray-500 hover:text-gray-700 border border-gray-200 px-2.5 py-1 rounded-lg hover:bg-gray-50"
                          >
                            {u.is_active ? 'Deactivate' : 'Activate'}
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}
      </div>
    </Modal>
  );
}
