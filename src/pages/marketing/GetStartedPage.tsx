import { useState, useEffect } from 'react';
import { Link, useSearchParams, useNavigate } from 'react-router-dom';
import { CheckCircle2, ArrowRight, Zap, Building2, Globe, Box, Eye, EyeOff } from 'lucide-react';
import { supabase } from '../../lib/supabase';

type Plan = 'starter' | 'pro' | 'enterprise';

const PLANS: Record<Plan, {
  name: string;
  icon: React.ElementType;
  price: number;
  users: string;
  highlight: boolean;
}> = {
  starter: { name: 'Starter', icon: Zap, price: 99, users: 'Up to 5 users', highlight: false },
  pro: { name: 'Pro', icon: Building2, price: 199, users: '6–25 users', highlight: true },
  enterprise: { name: 'Enterprise', icon: Globe, price: 399, users: 'Unlimited users', highlight: false },
};

const PLAN_FEATURES = [
  'All core features included',
  'AI-powered takeoff',
  'Shop floor tracking',
  'Invoicing & reporting',
  '14-day free trial',
  'No credit card required',
];

export function GetStartedPage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const [selectedPlan, setSelectedPlan] = useState<Plan>((searchParams.get('plan') as Plan) || 'starter');
  const [step, setStep] = useState<'plan' | 'account'>('plan');
  const [form, setForm] = useState({ firstName: '', lastName: '', email: '', password: '', companyName: '' });
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    const plan = searchParams.get('plan') as Plan;
    if (plan && PLANS[plan]) setSelectedPlan(plan);
  }, [searchParams]);

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    if (form.password.length < 6) { setError('Password must be at least 6 characters.'); return; }
    if (!form.companyName.trim()) { setError('Company name is required.'); return; }

    setLoading(true);
    setError('');

    try {
      const { data, error: signUpError } = await supabase.auth.signUp({
        email: form.email,
        password: form.password,
      });

      if (signUpError || !data.user) {
        setError(signUpError?.message ?? 'Signup failed. Please try again.');
        setLoading(false);
        return;
      }

      let activeSession = data.session;
      if (!activeSession) {
        const { data: signInData, error: signInError } = await supabase.auth.signInWithPassword({
          email: form.email,
          password: form.password,
        });
        if (signInError || !signInData.session) {
          setError(signInError?.message ?? 'Sign in after signup failed.');
          setLoading(false);
          return;
        }
        activeSession = signInData.session;
      }

      const supabaseUrl = import.meta.env.VITE_SUPABASE_URL as string;
      const resp = await fetch(`${supabaseUrl}/functions/v1/complete-signup`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${activeSession.access_token}`,
        },
        body: JSON.stringify({
          firstName: form.firstName,
          lastName: form.lastName,
          companyName: form.companyName,
          email: form.email,
          plan: selectedPlan,
        }),
      });

      const result = await resp.json();
      if (!resp.ok) {
        await supabase.auth.signOut();
        setError(result.message ?? result.error ?? 'Account setup failed. Please try again.');
        setLoading(false);
        return;
      }

      navigate('/dashboard');
    } catch {
      setError('An unexpected error occurred. Please try again.');
      setLoading(false);
    }
  };

  const plan = PLANS[selectedPlan];

  return (
    <div className="min-h-screen bg-gray-950 flex">
      {/* Left panel — branding & plan summary */}
      <div className="hidden lg:flex lg:w-[420px] xl:w-[480px] flex-col bg-gray-900 border-r border-gray-800 p-10 relative overflow-hidden">
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_-30%_-20%,rgba(37,99,235,0.2),transparent_60%)]" />

        <Link to="/" className="relative flex items-center gap-2.5 mb-16">
          <div className="w-9 h-9 bg-blue-600 rounded-xl flex items-center justify-center shadow-lg">
            <Box size={19} className="text-white" />
          </div>
          <span className="font-bold text-white text-lg tracking-tight">CabinetERP</span>
        </Link>

        <div className="relative flex-1">
          <p className="text-xs font-semibold text-gray-500 uppercase tracking-widest mb-2">Your plan</p>
          <div className="flex items-baseline gap-2 mb-1">
            <span className="text-4xl font-black text-white">${plan.price}</span>
            <span className="text-gray-400 text-sm">/month</span>
          </div>
          <div className="flex items-center gap-2 mb-8">
            <span className="text-xl font-bold text-blue-400">{plan.name}</span>
            <span className="text-xs bg-gray-800 text-gray-400 px-2.5 py-1 rounded-full border border-gray-700">{plan.users}</span>
          </div>

          <div className="bg-blue-600/10 border border-blue-500/20 rounded-xl px-5 py-4 mb-8 flex items-center gap-3">
            <div className="w-8 h-8 bg-blue-600 rounded-lg flex items-center justify-center flex-shrink-0">
              <CheckCircle2 size={16} className="text-white" />
            </div>
            <div>
              <p className="text-white text-sm font-semibold">14-day free trial</p>
              <p className="text-blue-300 text-xs">No credit card required to start</p>
            </div>
          </div>

          <ul className="space-y-3 mb-10">
            {PLAN_FEATURES.map(f => (
              <li key={f} className="flex items-center gap-3 text-sm text-gray-300">
                <CheckCircle2 size={15} className="text-emerald-400 flex-shrink-0" />
                {f}
              </li>
            ))}
          </ul>

          <div className="border-t border-gray-800 pt-6">
            <p className="text-xs text-gray-600 leading-relaxed">
              After your trial, you'll be asked to add a payment method to continue. You can cancel at any time before then.
            </p>
          </div>
        </div>

        <div className="relative">
          <p className="text-xs text-gray-600">
            Already have an account?{' '}
            <Link to="/login" className="text-blue-400 hover:text-blue-300 transition-colors">Sign in</Link>
          </p>
        </div>
      </div>

      {/* Right panel — form */}
      <div className="flex-1 flex items-center justify-center px-6 py-12">
        <div className="w-full max-w-md">
          <Link to="/" className="lg:hidden flex items-center gap-2.5 mb-10 justify-center">
            <div className="w-8 h-8 bg-blue-600 rounded-lg flex items-center justify-center">
              <Box size={17} className="text-white" />
            </div>
            <span className="font-bold text-white text-lg">CabinetERP</span>
          </Link>

          {step === 'plan' && (
            <div>
              <h1 className="text-2xl font-bold text-white mb-1">Choose your plan</h1>
              <p className="text-gray-400 text-sm mb-8">All plans include a 14-day free trial. No credit card needed.</p>

              <div className="space-y-3 mb-8">
                {(Object.entries(PLANS) as [Plan, typeof PLANS[Plan]][]).map(([key, p]) => (
                  <button
                    key={key}
                    onClick={() => setSelectedPlan(key)}
                    className={`w-full flex items-center gap-4 p-4 rounded-xl border transition-all text-left ${
                      selectedPlan === key
                        ? 'border-blue-500 bg-blue-600/10'
                        : 'border-gray-700 bg-gray-800/50 hover:border-gray-600'
                    }`}
                  >
                    <div className={`w-10 h-10 rounded-lg flex items-center justify-center flex-shrink-0 ${selectedPlan === key ? 'bg-blue-600' : 'bg-gray-700'}`}>
                      <p.icon size={18} className="text-white" />
                    </div>
                    <div className="flex-1">
                      <div className="flex items-center gap-2">
                        <p className="text-white font-semibold text-sm">{p.name}</p>
                        {p.highlight && <span className="text-xs bg-amber-400 text-amber-900 px-2 py-0.5 rounded-full font-bold">Popular</span>}
                      </div>
                      <p className="text-gray-400 text-xs">{p.users}</p>
                    </div>
                    <div className="text-right">
                      <p className="text-white font-bold">${p.price}<span className="text-gray-400 text-xs font-normal">/mo</span></p>
                    </div>
                  </button>
                ))}
              </div>

              <button
                onClick={() => setStep('account')}
                className="w-full bg-blue-600 hover:bg-blue-500 text-white font-semibold py-3.5 rounded-xl transition-colors flex items-center justify-center gap-2"
              >
                Continue <ArrowRight size={18} />
              </button>

              <p className="text-center text-xs text-gray-600 mt-4">
                Already have an account?{' '}
                <Link to="/login" className="text-blue-400 hover:text-blue-300">Sign in</Link>
              </p>
            </div>
          )}

          {step === 'account' && (
            <div>
              <button
                onClick={() => setStep('plan')}
                className="text-gray-400 hover:text-white text-sm mb-6 flex items-center gap-1 transition-colors"
              >
                ← Back to plan selection
              </button>

              <h1 className="text-2xl font-bold text-white mb-1">Create your account</h1>
              <p className="text-gray-400 text-sm mb-8">
                Starting with{' '}
                <span className="text-blue-400 font-medium">{plan.name} plan</span>
                {' '}— 14-day free trial
              </p>

              {error && (
                <div className="bg-red-900/40 border border-red-700/50 text-red-300 text-sm rounded-xl px-4 py-3 mb-5">
                  {error}
                </div>
              )}

              <form onSubmit={handleRegister} className="space-y-4">
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-gray-400 mb-1.5">First Name *</label>
                    <input
                      type="text"
                      required
                      value={form.firstName}
                      onChange={e => setForm(f => ({ ...f, firstName: e.target.value }))}
                      className="w-full bg-gray-800 border border-gray-700 rounded-xl px-4 py-3 text-white text-sm focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 placeholder-gray-600"
                      placeholder="Jane"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-gray-400 mb-1.5">Last Name *</label>
                    <input
                      type="text"
                      required
                      value={form.lastName}
                      onChange={e => setForm(f => ({ ...f, lastName: e.target.value }))}
                      className="w-full bg-gray-800 border border-gray-700 rounded-xl px-4 py-3 text-white text-sm focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 placeholder-gray-600"
                      placeholder="Smith"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-medium text-gray-400 mb-1.5">Company Name *</label>
                  <input
                    type="text"
                    required
                    value={form.companyName}
                    onChange={e => setForm(f => ({ ...f, companyName: e.target.value }))}
                    className="w-full bg-gray-800 border border-gray-700 rounded-xl px-4 py-3 text-white text-sm focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 placeholder-gray-600"
                    placeholder="Acme Cabinet Co."
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-gray-400 mb-1.5">Work Email *</label>
                  <input
                    type="email"
                    required
                    value={form.email}
                    onChange={e => setForm(f => ({ ...f, email: e.target.value }))}
                    className="w-full bg-gray-800 border border-gray-700 rounded-xl px-4 py-3 text-white text-sm focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 placeholder-gray-600"
                    placeholder="jane@acmecabinets.com"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-gray-400 mb-1.5">Password *</label>
                  <div className="relative">
                    <input
                      type={showPassword ? 'text' : 'password'}
                      required
                      value={form.password}
                      onChange={e => setForm(f => ({ ...f, password: e.target.value }))}
                      className="w-full bg-gray-800 border border-gray-700 rounded-xl px-4 py-3 text-white text-sm focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 pr-11"
                      placeholder="Min. 6 characters"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(v => !v)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 hover:text-gray-300"
                    >
                      {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                    </button>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full bg-blue-600 hover:bg-blue-500 disabled:opacity-60 text-white font-semibold py-3.5 rounded-xl transition-colors flex items-center justify-center gap-2 mt-2"
                >
                  {loading ? (
                    <span className="flex items-center gap-2">
                      <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                      Setting up your account...
                    </span>
                  ) : (
                    <span className="flex items-center gap-2">Start Free Trial <ArrowRight size={18} /></span>
                  )}
                </button>

                <p className="text-xs text-gray-600 text-center leading-relaxed pt-1">
                  By creating an account, you agree to our{' '}
                  <Link to="/terms" className="text-gray-400 hover:text-white">Terms of Service</Link>
                  {' '}and{' '}
                  <Link to="/privacy" className="text-gray-400 hover:text-white">Privacy Policy</Link>.
                </p>
              </form>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
