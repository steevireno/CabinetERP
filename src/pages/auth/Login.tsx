import { useState, FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Building2, Eye, EyeOff, Loader2, ArrowLeft, Mail } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

export function Login() {
  const { signIn, resetPassword } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [view, setView] = useState<'login' | 'forgot'>('login');
  const [resetSent, setResetSent] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    const { error } = await signIn(email, password);
    setLoading(false);
    if (error) {
      setError(error.message);
    } else {
      navigate('/dashboard');
    }
  };

  const handleForgot = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    const { error } = await resetPassword(email);
    setLoading(false);
    if (error) {
      setError(error.message);
    } else {
      setResetSent(true);
    }
  };

  const switchToForgot = () => {
    setError('');
    setResetSent(false);
    setView('forgot');
  };

  const switchToLogin = () => {
    setError('');
    setResetSent(false);
    setView('login');
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-900 via-gray-800 to-gray-900 flex">
      <div className="hidden lg:flex lg:w-1/2 flex-col justify-between p-12 relative overflow-hidden">
        <div className="absolute inset-0 bg-blue-600/10" />
        <div className="absolute -top-24 -left-24 w-96 h-96 bg-blue-500/20 rounded-full blur-3xl" />
        <div className="absolute -bottom-24 -right-24 w-96 h-96 bg-blue-700/20 rounded-full blur-3xl" />

        <div className="relative flex items-center gap-3">
          <div className="w-10 h-10 bg-blue-500 rounded-xl flex items-center justify-center">
            <Building2 size={22} className="text-white" />
          </div>
          <div>
            <p className="text-white font-bold text-lg leading-none">CabinetERP</p>
            <p className="text-blue-300 text-xs">Cabinet Industry Platform</p>
          </div>
        </div>

        <div className="relative">
          <h2 className="text-4xl font-bold text-white leading-tight mb-4">
            AI-Powered ERP for Cabinet Makers
          </h2>
          <p className="text-gray-400 text-lg leading-relaxed">
            From blueprint to delivery — automate takeoffs, manage materials, track production, and grow your cabinet business.
          </p>
          <div className="mt-8 grid grid-cols-2 gap-4">
            {[
              { label: 'AI Blueprint Reading', desc: 'Auto-detect cabinets from plans' },
              { label: 'Smart BOM', desc: 'Auto-generate materials lists' },
              { label: 'Shop Tracking', desc: 'Real-time production status' },
              { label: 'Full Accounting', desc: 'P&L, invoices, expenses' },
            ].map((f) => (
              <div key={f.label} className="bg-white/5 rounded-xl p-4 border border-white/10">
                <p className="text-white text-sm font-semibold">{f.label}</p>
                <p className="text-gray-400 text-xs mt-1">{f.desc}</p>
              </div>
            ))}
          </div>
        </div>

        <p className="relative text-gray-600 text-sm">
          &copy; {new Date().getFullYear()} CabinetERP. All rights reserved.
        </p>
      </div>

      <div className="flex-1 flex items-center justify-center p-8">
        <div className="w-full max-w-md">
          <div className="lg:hidden flex items-center gap-3 mb-8">
            <div className="w-10 h-10 bg-blue-500 rounded-xl flex items-center justify-center">
              <Building2 size={22} className="text-white" />
            </div>
            <p className="text-white font-bold text-xl">CabinetERP</p>
          </div>

          <div className="bg-white/10 backdrop-blur-xl border border-white/10 rounded-2xl p-8 shadow-2xl">
            {view === 'login' ? (
              <>
                <h1 className="text-2xl font-bold text-white mb-1">Welcome back</h1>
                <p className="text-gray-400 text-sm mb-8">Sign in to your company account</p>

                {error && (
                  <div className="bg-red-500/10 border border-red-500/20 text-red-300 text-sm rounded-xl px-4 py-3 mb-6">
                    {error}
                  </div>
                )}

                <form onSubmit={handleSubmit} className="space-y-5">
                  <div>
                    <label className="block text-sm font-medium text-gray-300 mb-1.5">Email address</label>
                    <input
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      required
                      className="w-full bg-white/5 border border-white/10 text-white placeholder-gray-500 rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all"
                      placeholder="you@company.com"
                    />
                  </div>
                  <div>
                    <div className="flex items-center justify-between mb-1.5">
                      <label className="block text-sm font-medium text-gray-300">Password</label>
                      <button
                        type="button"
                        onClick={switchToForgot}
                        className="text-xs text-blue-400 hover:text-blue-300 transition-colors"
                      >
                        Forgot password?
                      </button>
                    </div>
                    <div className="relative">
                      <input
                        type={showPassword ? 'text' : 'password'}
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        required
                        className="w-full bg-white/5 border border-white/10 text-white placeholder-gray-500 rounded-xl px-4 py-3 pr-11 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all"
                        placeholder="Your password"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword(!showPassword)}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 hover:text-gray-300 transition-colors"
                      >
                        {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                      </button>
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={loading}
                    className="w-full bg-blue-600 hover:bg-blue-500 disabled:opacity-60 text-white font-semibold py-3 rounded-xl transition-all duration-200 flex items-center justify-center gap-2 text-sm"
                  >
                    {loading ? <><Loader2 size={16} className="animate-spin" /> Signing in...</> : 'Sign in'}
                  </button>
                </form>

                <p className="text-center text-sm text-gray-500 mt-6">
                  Don't have an account?{' '}
                  <Link to="/register" className="text-blue-400 hover:text-blue-300 font-medium transition-colors">
                    Register your company
                  </Link>
                </p>
              </>
            ) : (
              <>
                <button
                  onClick={switchToLogin}
                  className="flex items-center gap-1.5 text-gray-400 hover:text-white text-sm transition-colors mb-6"
                >
                  <ArrowLeft size={15} />
                  Back to sign in
                </button>

                {resetSent ? (
                  <div className="text-center py-4">
                    <div className="w-14 h-14 bg-blue-500/10 border border-blue-500/20 rounded-2xl flex items-center justify-center mx-auto mb-4">
                      <Mail size={26} className="text-blue-400" />
                    </div>
                    <h1 className="text-2xl font-bold text-white mb-2">Check your inbox</h1>
                    <p className="text-gray-400 text-sm leading-relaxed mb-6">
                      We sent a password reset link to <span className="text-white font-medium">{email}</span>. Check your email and follow the instructions.
                    </p>
                    <button
                      onClick={switchToLogin}
                      className="w-full bg-white/10 hover:bg-white/15 text-white font-semibold py-3 rounded-xl transition-all duration-200 text-sm"
                    >
                      Back to sign in
                    </button>
                  </div>
                ) : (
                  <>
                    <h1 className="text-2xl font-bold text-white mb-1">Reset your password</h1>
                    <p className="text-gray-400 text-sm mb-8">
                      Enter your email address and we'll send you a link to reset your password.
                    </p>

                    {error && (
                      <div className="bg-red-500/10 border border-red-500/20 text-red-300 text-sm rounded-xl px-4 py-3 mb-6">
                        {error}
                      </div>
                    )}

                    <form onSubmit={handleForgot} className="space-y-5">
                      <div>
                        <label className="block text-sm font-medium text-gray-300 mb-1.5">Email address</label>
                        <input
                          type="email"
                          value={email}
                          onChange={(e) => setEmail(e.target.value)}
                          required
                          className="w-full bg-white/5 border border-white/10 text-white placeholder-gray-500 rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all"
                          placeholder="you@company.com"
                        />
                      </div>

                      <button
                        type="submit"
                        disabled={loading}
                        className="w-full bg-blue-600 hover:bg-blue-500 disabled:opacity-60 text-white font-semibold py-3 rounded-xl transition-all duration-200 flex items-center justify-center gap-2 text-sm"
                      >
                        {loading ? <><Loader2 size={16} className="animate-spin" /> Sending...</> : 'Send reset link'}
                      </button>
                    </form>
                  </>
                )}
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
