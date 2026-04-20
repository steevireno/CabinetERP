import { NavLink } from 'react-router-dom';
import {
  LayoutDashboard, FolderOpen, Scan, ListChecks, ShoppingCart, Factory,
  Receipt, Settings, LogOut, ChevronRight, Building2, BookOpen, ShieldCheck, BarChart3, Target
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

const ACCOUNTING_ROLES = ['owner', 'admin', 'manager'];

const ALL_NAV_ITEMS = [
  { to: '/dashboard', icon: LayoutDashboard, label: 'Dashboard', roles: null },
  { to: '/opportunities', icon: Target, label: 'Opportunities', roles: null },
  { to: '/projects', icon: FolderOpen, label: 'Jobs', roles: null },
  { to: '/takeoff', icon: Scan, label: 'AI Takeoff', roles: null },
  { to: '/bom', icon: ListChecks, label: 'Bill of Materials', roles: null },
  { to: '/purchasing', icon: ShoppingCart, label: 'Purchasing', roles: null },
  { to: '/shop', icon: Factory, label: 'Production', roles: null },
  { to: '/library', icon: BookOpen, label: 'Product Library', roles: null },
  { to: '/accounting', icon: Receipt, label: 'Accounting', roles: ACCOUNTING_ROLES },
  { to: '/reports', icon: BarChart3, label: 'Reports', roles: ACCOUNTING_ROLES },
];

export function Sidebar() {
  const { company, profile, signOut, isPlatformAdmin } = useAuth();
  const navItems = ALL_NAV_ITEMS.filter(item => !item.roles || !profile || item.roles.includes(profile.role));

  return (
    <aside className="w-64 bg-gray-900 text-white flex flex-col h-screen sticky top-0 flex-shrink-0">
      <div className="px-5 py-5 border-b border-gray-700/50">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 bg-blue-500 rounded-lg flex items-center justify-center flex-shrink-0">
            <Building2 size={20} className="text-white" />
          </div>
          <div className="min-w-0">
            <p className="font-bold text-white text-sm truncate">{company?.name ?? 'CabinetERP'}</p>
            <p className="text-xs text-gray-400 truncate">Cabinet ERP Platform</p>
          </div>
        </div>
      </div>

      <nav className="flex-1 px-3 py-4 space-y-0.5 overflow-y-auto">
        {navItems.map(({ to, icon: Icon, label }) => (
          <NavLink
            key={to}
            to={to}
            className={({ isActive }) =>
              `flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all group ${
                isActive
                  ? 'bg-blue-600 text-white'
                  : 'text-gray-400 hover:bg-gray-800 hover:text-white'
              }`
            }
          >
            {({ isActive }) => (
              <>
                <Icon size={17} className="flex-shrink-0" />
                <span className="flex-1">{label}</span>
                {isActive && <ChevronRight size={14} className="flex-shrink-0 opacity-70" />}
              </>
            )}
          </NavLink>
        ))}
      </nav>

      <div className="px-3 pb-4 border-t border-gray-700/50 pt-3 space-y-0.5">
        {isPlatformAdmin && (
          <NavLink
            to="/admin"
            className={({ isActive }) =>
              `flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all ${
                isActive ? 'bg-amber-600 text-white' : 'text-amber-400 hover:bg-amber-600/20 hover:text-amber-300'
              }`
            }
          >
            <ShieldCheck size={17} />
            <span>Platform Admin</span>
          </NavLink>
        )}
        <NavLink
          to="/settings"
          className={({ isActive }) =>
            `flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all ${
              isActive ? 'bg-blue-600 text-white' : 'text-gray-400 hover:bg-gray-800 hover:text-white'
            }`
          }
        >
          <Settings size={17} />
          <span>Settings</span>
        </NavLink>

        <div className="flex items-center gap-3 px-3 py-2.5">
          <div className="w-7 h-7 bg-blue-500/20 rounded-full flex items-center justify-center flex-shrink-0 text-blue-400 text-xs font-bold">
            {profile?.first_name?.[0]?.toUpperCase() ?? '?'}
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-xs text-white font-medium truncate">
              {profile?.first_name} {profile?.last_name}
            </p>
            <p className="text-xs text-gray-500 capitalize truncate">{profile?.role}</p>
          </div>
          <button onClick={signOut} className="text-gray-500 hover:text-red-400 transition-colors p-1" title="Sign out">
            <LogOut size={15} />
          </button>
        </div>
      </div>
    </aside>
  );
}
