import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Save, Plus, Users, Building2, Mail, Phone, Globe, MapPin, UserCog, Shield, Activity, Clock, CreditCard } from 'lucide-react';
import { Layout } from '../../components/layout/Layout';
import { Header } from '../../components/layout/Header';
import { Modal } from '../../components/ui/Modal';
import { useAuth } from '../../context/AuthContext';
import { supabase } from '../../lib/supabase';
import type { Profile } from '../../lib/database.types';
import { ActivityLog } from './ActivityLog';
import { TIMEZONES } from '../../lib/dateUtils';
import { BillingTab } from './BillingTab';

type Tab = 'company' | 'users' | 'profile' | 'activity' | 'billing';

const ROLES = ['owner', 'admin', 'manager', 'estimator', 'shop_worker', 'viewer'];
const ROLE_DESCRIPTIONS: Record<string, string> = {
  owner: 'Full access to all features and settings',
  admin: 'Manage users, company settings, all modules',
  manager: 'Create projects, POs, invoices, shop jobs',
  estimator: 'Create projects, takeoffs, BOM',
  shop_worker: 'View and update shop jobs only',
  viewer: 'Read-only access to all modules',
};

export function SettingsPage() {
  const { company, profile, refreshProfile } = useAuth();
  const [searchParams] = useSearchParams();
  const [tab, setTab] = useState<Tab>((searchParams.get('tab') as Tab) || 'company');
  const [companyForm, setCompanyForm] = useState({
    name: '', email: '', phone: '', website: '', address: '', city: '', state: '', zip: '', timezone: 'UTC',
  });
  const [profileForm, setProfileForm] = useState({ firstName: '', lastName: '', email: '' });
  const [users, setUsers] = useState<Profile[]>([]);
  const [showInvite, setShowInvite] = useState(false);
  const [inviteForm, setInviteForm] = useState({ email: '', firstName: '', lastName: '', password: '', role: 'viewer' });
  const [saving, setSaving] = useState(false);
  const [successMsg, setSuccessMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    if (company) {
      setCompanyForm({
        name: company.name ?? '',
        email: company.email ?? '',
        phone: company.phone ?? '',
        website: company.website ?? '',
        address: company.address ?? '',
        city: company.city ?? '',
        state: company.state ?? '',
        zip: company.zip ?? '',
        timezone: company.timezone ?? 'UTC',
      });
    }
    if (profile) {
      setProfileForm({ firstName: profile.first_name ?? '', lastName: profile.last_name ?? '', email: profile.email ?? '' });
    }
    if (company?.id) {
      supabase.from('profiles').select('*').eq('company_id', company.id).order('first_name').then(({ data }) => setUsers(data ?? []));
    }
  }, [company, profile]);

  const showSuccess = (msg: string) => {
    setErrorMsg('');
    setSuccessMsg(msg);
    setTimeout(() => setSuccessMsg(''), 3000);
  };

  const showError = (msg: string) => {
    setSuccessMsg('');
    setErrorMsg(msg);
    setTimeout(() => setErrorMsg(''), 5000);
  };

  const saveCompany = async () => {
    if (!company?.id) return;
    setSaving(true);
    const { error } = await supabase.from('companies').update({
      name: companyForm.name, email: companyForm.email, phone: companyForm.phone,
      website: companyForm.website, address: companyForm.address, city: companyForm.city,
      state: companyForm.state, zip: companyForm.zip, timezone: companyForm.timezone,
    }).eq('id', company.id);
    setSaving(false);
    if (error) showError(`Failed to save: ${error.message}`);
    else showSuccess('Company settings saved');
  };

  const saveProfile = async () => {
    if (!profile?.id) return;
    setSaving(true);
    const { error } = await supabase.from('profiles').update({ first_name: profileForm.firstName, last_name: profileForm.lastName }).eq('id', profile.id);
    if (error) { setSaving(false); showError(`Failed to save: ${error.message}`); return; }
    await refreshProfile();
    setSaving(false);
    showSuccess('Profile saved');
  };

  const inviteUser = async () => {
    const { data: { session } } = await supabase.auth.getSession();
    if (!session) { showError('Not authenticated'); return; }
    const supabaseUrl = import.meta.env.VITE_SUPABASE_URL as string;
    const resp = await fetch(`${supabaseUrl}/functions/v1/invite-user`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${session.access_token}`,
      },
      body: JSON.stringify({
        email: inviteForm.email,
        password: inviteForm.password,
        firstName: inviteForm.firstName,
        lastName: inviteForm.lastName,
        role: inviteForm.role,
      }),
    });
    const result = await resp.json();
    if (!resp.ok) { showError(result.error ?? 'Invite failed'); return; }
    if (result.profile) setUsers(u => [...u, result.profile]);
    setShowInvite(false);
    showSuccess(`${inviteForm.firstName} ${inviteForm.lastName} invited successfully`);
    setInviteForm({ email: '', firstName: '', lastName: '', password: '', role: 'viewer' });
  };

  const updateUserRole = async (userId: string, role: string) => {
    await supabase.from('profiles').update({ role }).eq('id', userId);
    setUsers(u => u.map(user => user.id === userId ? { ...user, role } : user));
  };

  const toggleUserActive = async (userId: string, isActive: boolean) => {
    await supabase.from('profiles').update({ is_active: !isActive }).eq('id', userId);
    setUsers(u => u.map(user => user.id === userId ? { ...user, is_active: !isActive } : user));
  };

  const setCF = (k: keyof typeof companyForm) => (e: React.ChangeEvent<HTMLInputElement>) => setCompanyForm(f => ({ ...f, [k]: e.target.value }));
  const setPF = (k: keyof typeof profileForm) => (e: React.ChangeEvent<HTMLInputElement>) => setProfileForm(f => ({ ...f, [k]: e.target.value }));

  return (
    <Layout>
      <Header title="Settings" subtitle="Configure your company, users, and preferences" />

      <div className="flex-1 overflow-y-auto px-8 py-6">
        {successMsg && (
          <div className="bg-emerald-50 border border-emerald-200 text-emerald-700 text-sm rounded-xl px-4 py-3 mb-4 flex items-center gap-2">
            <span className="text-emerald-500">✓</span> {successMsg}
          </div>
        )}
        {errorMsg && (
          <div className="bg-red-50 border border-red-200 text-red-700 text-sm rounded-xl px-4 py-3 mb-4 flex items-center gap-2">
            <span className="text-red-500">✗</span> {errorMsg}
          </div>
        )}

        <div className="flex gap-1 mb-6">
          <button onClick={() => setTab('company')} className={`flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-lg transition-colors ${tab === 'company' ? 'bg-blue-600 text-white' : 'text-gray-500 hover:text-gray-700 hover:bg-gray-100'}`}>
            <Building2 size={15} /> Company
          </button>
          <button onClick={() => setTab('users')} className={`flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-lg transition-colors ${tab === 'users' ? 'bg-blue-600 text-white' : 'text-gray-500 hover:text-gray-700 hover:bg-gray-100'}`}>
            <Users size={15} /> Users & Permissions
          </button>
          <button onClick={() => setTab('profile')} className={`flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-lg transition-colors ${tab === 'profile' ? 'bg-blue-600 text-white' : 'text-gray-500 hover:text-gray-700 hover:bg-gray-100'}`}>
            <UserCog size={15} /> My Profile
          </button>
          <button onClick={() => setTab('activity')} className={`flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-lg transition-colors ${tab === 'activity' ? 'bg-blue-600 text-white' : 'text-gray-500 hover:text-gray-700 hover:bg-gray-100'}`}>
            <Activity size={15} /> Activity Log
          </button>
          <button onClick={() => setTab('billing')} className={`flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-lg transition-colors ${tab === 'billing' ? 'bg-blue-600 text-white' : 'text-gray-500 hover:text-gray-700 hover:bg-gray-100'}`}>
            <CreditCard size={15} /> Billing
          </button>
        </div>

        {tab === 'company' && (
          <div className="max-w-2xl">
            <div className="bg-white rounded-xl border border-gray-200 p-6 space-y-4">
              <h3 className="font-semibold text-gray-900 flex items-center gap-2"><Building2 size={17} /> Company Information</h3>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Company Name</label>
                <input type="text" value={companyForm.name} onChange={setCF('name')} className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Email</label>
                  <div className="flex items-center gap-2 border border-gray-200 rounded-lg px-3 py-2">
                    <Mail size={14} className="text-gray-400 flex-shrink-0" />
                    <input type="email" value={companyForm.email} onChange={setCF('email')} className="flex-1 text-sm focus:outline-none" />
                  </div>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Phone</label>
                  <div className="flex items-center gap-2 border border-gray-200 rounded-lg px-3 py-2">
                    <Phone size={14} className="text-gray-400 flex-shrink-0" />
                    <input type="tel" value={companyForm.phone} onChange={setCF('phone')} className="flex-1 text-sm focus:outline-none" />
                  </div>
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Website</label>
                <div className="flex items-center gap-2 border border-gray-200 rounded-lg px-3 py-2">
                  <Globe size={14} className="text-gray-400 flex-shrink-0" />
                  <input type="url" value={companyForm.website} onChange={setCF('website')} placeholder="https://..." className="flex-1 text-sm focus:outline-none" />
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Address</label>
                <div className="flex items-center gap-2 border border-gray-200 rounded-lg px-3 py-2">
                  <MapPin size={14} className="text-gray-400 flex-shrink-0" />
                  <input type="text" value={companyForm.address} onChange={setCF('address')} className="flex-1 text-sm focus:outline-none" />
                </div>
              </div>
              <div className="grid grid-cols-3 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">City</label>
                  <input type="text" value={companyForm.city} onChange={setCF('city')} className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">State</label>
                  <input type="text" value={companyForm.state} onChange={setCF('state')} className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">ZIP</label>
                  <input type="text" value={companyForm.zip} onChange={setCF('zip')} className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Time Zone</label>
                <div className="flex items-center gap-2 border border-gray-200 rounded-lg px-3 py-2">
                  <Clock size={14} className="text-gray-400 flex-shrink-0" />
                  <select
                    value={companyForm.timezone}
                    onChange={e => setCompanyForm(f => ({ ...f, timezone: e.target.value }))}
                    className="flex-1 text-sm focus:outline-none bg-transparent"
                  >
                    {TIMEZONES.map(tz => (
                      <option key={tz.value} value={tz.value}>{tz.label}</option>
                    ))}
                  </select>
                </div>
                <p className="text-xs text-gray-400 mt-1">Used to display dates and times correctly throughout the app</p>
              </div>
              <div className="flex justify-end pt-2">
                <button onClick={saveCompany} disabled={saving} className="flex items-center gap-2 bg-blue-600 text-white text-sm px-4 py-2 rounded-lg hover:bg-blue-700 disabled:opacity-60">
                  <Save size={14} /> {saving ? 'Saving...' : 'Save Changes'}
                </button>
              </div>
            </div>
          </div>
        )}

        {tab === 'users' && (
          <div>
            <div className="flex items-center justify-between mb-4">
              <p className="text-sm text-gray-500">{users.length} user{users.length !== 1 ? 's' : ''} in your company</p>
              <button onClick={() => setShowInvite(true)} className="flex items-center gap-2 bg-blue-600 text-white text-sm px-4 py-2 rounded-lg hover:bg-blue-700">
                <Plus size={15} /> Invite User
              </button>
            </div>

            <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
              <table className="w-full text-sm">
                <thead className="bg-gray-50 border-b border-gray-200">
                  <tr>
                    <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500">User</th>
                    <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500">Email</th>
                    <th className="text-center px-4 py-3 text-xs font-semibold text-gray-500">Role</th>
                    <th className="text-center px-4 py-3 text-xs font-semibold text-gray-500">Status</th>
                    {profile?.role === 'owner' && <th className="text-center px-4 py-3 text-xs font-semibold text-gray-500">Actions</th>}
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {users.map(u => (
                    <tr key={u.id} className="hover:bg-gray-50">
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2">
                          <div className="w-8 h-8 bg-blue-100 rounded-full flex items-center justify-center text-blue-700 text-xs font-bold flex-shrink-0">
                            {u.first_name?.[0]?.toUpperCase() ?? '?'}
                          </div>
                          <div>
                            <p className="font-medium text-gray-900">{u.first_name} {u.last_name}</p>
                            {u.id === profile?.id && <p className="text-xs text-blue-500">You</p>}
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3 text-gray-600">{u.email}</td>
                      <td className="px-4 py-3 text-center">
                        {profile?.role === 'owner' && u.id !== profile?.id ? (
                          <select
                            value={u.role}
                            onChange={e => updateUserRole(u.id, e.target.value)}
                            className="text-xs border border-gray-200 rounded-lg px-2 py-1 bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                          >
                            {ROLES.map(r => <option key={r} value={r}>{r}</option>)}
                          </select>
                        ) : (
                          <span className="text-xs bg-gray-100 text-gray-600 px-2.5 py-1 rounded-full font-medium capitalize">{u.role}</span>
                        )}
                      </td>
                      <td className="px-4 py-3 text-center">
                        <span className={`text-xs px-2.5 py-0.5 rounded-full font-medium ${u.is_active ? 'bg-emerald-100 text-emerald-700' : 'bg-gray-100 text-gray-500'}`}>
                          {u.is_active ? 'Active' : 'Inactive'}
                        </span>
                      </td>
                      {profile?.role === 'owner' && (
                        <td className="px-4 py-3 text-center">
                          {u.id !== profile?.id && (
                            <button onClick={() => toggleUserActive(u.id, u.is_active)} className="text-xs text-gray-500 hover:text-gray-700 border border-gray-200 px-2.5 py-1 rounded-lg hover:bg-gray-50">
                              {u.is_active ? 'Deactivate' : 'Activate'}
                            </button>
                          )}
                        </td>
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="mt-6 bg-white rounded-xl border border-gray-200 p-5">
              <h3 className="font-semibold text-gray-900 flex items-center gap-2 mb-4"><Shield size={16} /> Role Permissions</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                {ROLES.map(role => (
                  <div key={role} className="bg-gray-50 rounded-lg p-3">
                    <p className="text-sm font-semibold text-gray-900 capitalize">{role.replace('_', ' ')}</p>
                    <p className="text-xs text-gray-500 mt-1">{ROLE_DESCRIPTIONS[role]}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {tab === 'activity' && company && (
          <ActivityLog company={company} />
        )}

        {tab === 'billing' && (
          <BillingTab />
        )}

        {tab === 'profile' && (
          <div className="max-w-md">
            <div className="bg-white rounded-xl border border-gray-200 p-6 space-y-4">
              <div className="flex items-center gap-4 mb-2">
                <div className="w-16 h-16 bg-blue-100 rounded-full flex items-center justify-center text-blue-700 text-2xl font-bold">
                  {profile?.first_name?.[0]?.toUpperCase() ?? '?'}
                </div>
                <div>
                  <p className="font-semibold text-gray-900">{profile?.first_name} {profile?.last_name}</p>
                  <p className="text-sm text-gray-500 capitalize">{profile?.role} · {company?.name}</p>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">First Name</label>
                  <input type="text" value={profileForm.firstName} onChange={setPF('firstName')} className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Last Name</label>
                  <input type="text" value={profileForm.lastName} onChange={setPF('lastName')} className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Email</label>
                <input type="email" value={profileForm.email} disabled className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm bg-gray-50 text-gray-500" />
                <p className="text-xs text-gray-400 mt-1">Email cannot be changed here</p>
              </div>
              <div className="flex justify-end pt-2">
                <button onClick={saveProfile} disabled={saving} className="flex items-center gap-2 bg-blue-600 text-white text-sm px-4 py-2 rounded-lg hover:bg-blue-700 disabled:opacity-60">
                  <Save size={14} /> {saving ? 'Saving...' : 'Save Profile'}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>

      <Modal open={showInvite} onClose={() => setShowInvite(false)} title="Invite Team Member" size="md">
        <div className="p-6 space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">First Name *</label>
              <input type="text" value={inviteForm.firstName} onChange={e => setInviteForm(f => ({ ...f, firstName: e.target.value }))} className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Last Name *</label>
              <input type="text" value={inviteForm.lastName} onChange={e => setInviteForm(f => ({ ...f, lastName: e.target.value }))} className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
            </div>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Email *</label>
            <input type="email" value={inviteForm.email} onChange={e => setInviteForm(f => ({ ...f, email: e.target.value }))} className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Temporary Password *</label>
            <input type="text" value={inviteForm.password} onChange={e => setInviteForm(f => ({ ...f, password: e.target.value }))} className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" placeholder="Min. 6 characters" />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Role</label>
            <select value={inviteForm.role} onChange={e => setInviteForm(f => ({ ...f, role: e.target.value }))} className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500">
              {ROLES.filter(r => r !== 'owner').map(r => <option key={r} value={r}>{r.replace('_', ' ')}</option>)}
            </select>
            <p className="text-xs text-gray-400 mt-1">{ROLE_DESCRIPTIONS[inviteForm.role]}</p>
          </div>
          <div className="flex justify-end gap-3">
            <button onClick={() => setShowInvite(false)} className="px-4 py-2 text-sm text-gray-600 border border-gray-200 rounded-lg hover:bg-gray-50">Cancel</button>
            <button onClick={inviteUser} disabled={!inviteForm.firstName || !inviteForm.email || !inviteForm.password} className="px-4 py-2 text-sm bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50">Send Invite</button>
          </div>
        </div>
      </Modal>
    </Layout>
  );
}
