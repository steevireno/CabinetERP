import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { Login } from './pages/auth/Login';
import { Register } from './pages/auth/Register';
import { Dashboard } from './pages/Dashboard';
import { Projects } from './pages/projects/Projects';
import { ProjectDetail } from './pages/projects/ProjectDetail';
import { OpportunitiesPage } from './pages/opportunities/Opportunities';
import { TakeoffPage } from './pages/takeoff/Takeoff';
import { BOMPage } from './pages/bom/BOM';
import { PurchasingPage } from './pages/purchasing/Purchasing';
import { ShopFloor } from './pages/shop/ShopFloor';
import { AccountingPage } from './pages/accounting/Accounting';
import { SettingsPage } from './pages/settings/Settings';
import { ProductLibraryPage } from './pages/library/ProductLibrary';
import { PlatformAdminPage } from './pages/admin/PlatformAdmin';
import { ReportsPage } from './pages/reports/Reports';
import { FollowUpReminder } from './components/ui/FollowUpReminder';
import { HomePage } from './pages/marketing/HomePage';
import { PricingPage } from './pages/marketing/PricingPage';
import { FeaturesPage } from './pages/marketing/FeaturesPage';
import { AboutPage } from './pages/marketing/AboutPage';
import { ContactPage } from './pages/marketing/ContactPage';
import { GetStartedPage } from './pages/marketing/GetStartedPage';

const ACCOUNTING_ROLES = ['owner', 'admin', 'manager'];

function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="flex flex-col items-center gap-3">
          <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-blue-600"></div>
          <p className="text-sm text-gray-500">Loading CabinetERP...</p>
        </div>
      </div>
    );
  }

  if (!user) return <Navigate to="/login" replace />;
  return <>{children}</>;
}

function AccountingRoute({ children }: { children: React.ReactNode }) {
  const { user, profile, loading } = useAuth();

  if (loading) return null;
  if (!user) return <Navigate to="/login" replace />;
  if (profile && !ACCOUNTING_ROLES.includes(profile.role)) return <Navigate to="/dashboard" replace />;
  return <>{children}</>;
}

function PublicRoute({ children }: { children: React.ReactNode }) {
  const { user, loading } = useAuth();
  if (loading) return null;
  if (user) return <Navigate to="/dashboard" replace />;
  return <>{children}</>;
}

function AppRoutes() {
  return (
    <Routes>
      <Route path="/" element={<HomePage />} />
      <Route path="/features" element={<FeaturesPage />} />
      <Route path="/pricing" element={<PricingPage />} />
      <Route path="/about" element={<AboutPage />} />
      <Route path="/contact" element={<ContactPage />} />
      <Route path="/get-started" element={<GetStartedPage />} />
      <Route path="/login" element={<PublicRoute><Login /></PublicRoute>} />
      <Route path="/register" element={<PublicRoute><Register /></PublicRoute>} />
      <Route path="/dashboard" element={<ProtectedRoute><Dashboard /></ProtectedRoute>} />
      <Route path="/opportunities" element={<ProtectedRoute><OpportunitiesPage /></ProtectedRoute>} />
      <Route path="/projects" element={<ProtectedRoute><Projects /></ProtectedRoute>} />
      <Route path="/projects/:id" element={<ProtectedRoute><ProjectDetail /></ProtectedRoute>} />
      <Route path="/takeoff" element={<ProtectedRoute><TakeoffPage /></ProtectedRoute>} />
      <Route path="/bom" element={<ProtectedRoute><BOMPage /></ProtectedRoute>} />
      <Route path="/purchasing" element={<ProtectedRoute><PurchasingPage /></ProtectedRoute>} />
      <Route path="/shop" element={<ProtectedRoute><ShopFloor /></ProtectedRoute>} />
      <Route path="/library" element={<ProtectedRoute><ProductLibraryPage /></ProtectedRoute>} />
      <Route path="/accounting" element={<AccountingRoute><AccountingPage /></AccountingRoute>} />
      <Route path="/reports" element={<AccountingRoute><ReportsPage /></AccountingRoute>} />
      <Route path="/admin" element={<ProtectedRoute><PlatformAdminPage /></ProtectedRoute>} />
      <Route path="/settings" element={<ProtectedRoute><SettingsPage /></ProtectedRoute>} />
      <Route path="*" element={<Navigate to="/dashboard" replace />} />
    </Routes>
  );
}

function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <AppRoutes />
        <FollowUpReminder />
      </AuthProvider>
    </BrowserRouter>
  );
}

export default App;
