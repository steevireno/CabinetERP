import { useState, useEffect } from 'react';
import { CreditCard, Zap, Building2, Globe, CheckCircle2, AlertTriangle, ExternalLink, ArrowRight, RefreshCw, Users, Minus, Plus } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { supabase } from '../../lib/supabase';
import { formatDate } from '../../lib/dateUtils';
import { Link } from 'react-router-dom';

type Plan = 'starter' | 'professional' | 'enterprise' | 'trial';

const PLANS: Record<Exclude<Plan, 'trial'>, {
  name: string;
  icon: React.ElementType;
  pricePerUser: number;
  maxUsers: number;
  minUsers: number;
  color: string;
  description: string;
}> = {
  starter: {
    name: 'Starter',
    icon: Zap,
    pricePerUser: 99,
    maxUsers: 5,
    minUsers: 1,
    color: 'text-blue-600',
    description: 'Up to 5 users',
  },
  professional: {
    name: 'Professional',
    icon: Building2,
    pricePerUser: 79,
    maxUsers: 25,
    minUsers: 6,
    color: 'text-emerald-600',
    description: '6–25 users',
  },
  enterprise: {
    name: 'Enterprise',
    icon: Globe,
    pricePerUser: 59,
    maxUsers: 999,
    minUsers: 26,
    color: 'text-amber-600',
    description: '26+ users',
  },
};

const PLAN_DISPLAY: Record<Plan, { name: string; icon: React.ElementType; color: string; users: string }> = {
  starter: { name: 'Starter', icon: Zap, color: 'text-blue-600', users: 'Up to 5 users' },
  professional: { name: 'Professional', icon: Building2, color: 'text-emerald-600', users: '6–25 users' },
  enterprise: { name: 'Enterprise', icon: Globe, color: 'text-amber-600', users: '26+ users' },
  trial: { name: 'Trial', icon: Zap, color: 'text-teal-600', users: 'Up to 3 users' },
};

export function BillingTab() {
  const { company, session } = useAuth();
  const [loading, setLoading] = useState(false);
  const [portalLoading, setPortalLoading] = useState(false);
  const [stripeConfigured, setStripeConfigured] = useState<boolean | null>(null);
  const [checkingStripe, setCheckingStripe] = useState(true);

  const currentPlan = (company?.subscription_plan as Plan);
  const initialPlan: Exclude<Plan, 'trial'> =
    (currentPlan && currentPlan !== 'trial') ? currentPlan as Exclude<Plan, 'trial'> : 'starter';
  const [selectedPlan, setSelectedPlan] = useState<Exclude<Plan, 'trial'>>(initialPlan);
  const [licenseCount, setLicenseCount] = useState(PLANS[initialPlan].minUsers);

  const selectedPlanData = PLANS[selectedPlan];
  const totalPrice = selectedPlanData.pricePerUser * licenseCount;

  useEffect(() => {
    checkStripeStatus();
  }, []);

  useEffect(() => {
    setLicenseCount(PLANS[selectedPlan].minUsers);
  }, [selectedPlan]);

  const checkStripeStatus = async () => {
    setCheckingStripe(true);
    try {
      const supabaseUrl = import.meta.env.VITE_SUPABASE_URL as string;
      const resp = await fetch(`${supabaseUrl}/functions/v1/stripe-checkout`, {
        headers: { Authorization: `Bearer ${session?.access_token}` },
      });
      if (resp.status === 503) {
        setStripeConfigured(false);
      } else {
        setStripeConfigured(true);
      }
    } catch {
      setStripeConfigured(false);
    } finally {
      setCheckingStripe(false);
    }
  };

  const handleCheckout = async () => {
    if (!session) return;
    setLoading(true);
    try {
      const supabaseUrl = import.meta.env.VITE_SUPABASE_URL as string;
      const resp = await fetch(`${supabaseUrl}/functions/v1/stripe-checkout`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${session.access_token}`,
        },
        body: JSON.stringify({
          action: 'create_checkout',
          plan: selectedPlan,
          quantity: licenseCount,
          success_url: `${window.location.origin}/settings?tab=billing&checkout=success`,
          cancel_url: `${window.location.origin}/settings?tab=billing`,
        }),
      });
      const data = await resp.json();
      if (data.url) window.location.href = data.url;
    } finally {
      setLoading(false);
    }
  };

  const handlePortal = async () => {
    if (!session) return;
    setPortalLoading(true);
    try {
      const supabaseUrl = import.meta.env.VITE_SUPABASE_URL as string;
      const resp = await fetch(`${supabaseUrl}/functions/v1/stripe-checkout`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${session.access_token}`,
        },
        body: JSON.stringify({ action: 'create_portal' }),
      });
      const data = await resp.json();
      if (data.url) window.location.href = data.url;
    } finally {
      setPortalLoading(false);
    }
  };

  const adjustLicenses = (delta: number) => {
    const plan = PLANS[selectedPlan];
    setLicenseCount(prev => Math.max(plan.minUsers, Math.min(plan.maxUsers, prev + delta)));
  };

  if (!company) return null;

  const tz = company.timezone ?? 'UTC';
  const planKey = (company.subscription_plan as Plan) in PLAN_DISPLAY
    ? (company.subscription_plan as Plan)
    : 'starter';
  const plan = PLAN_DISPLAY[planKey];
  const isTrial = company.subscription_status === 'trial';
  const isActive = company.subscription_status === 'active';
  const isPastDue = company.subscription_status === 'past_due';
  const isCancelled = company.subscription_status === 'cancelled';
  const hasStripeCustomer = !!(company as unknown as Record<string, unknown>).stripe_customer_id;
  const showPlanSelector = isTrial || isCancelled || isPastDue;

  return (
    <div className="max-w-3xl space-y-6">
      {/* Current plan status */}
      <div className="bg-white rounded-xl border border-gray-200 p-6">
        <h3 className="font-semibold text-gray-900 flex items-center gap-2 mb-5">
          <CreditCard size={17} /> Subscription
        </h3>

        <div className="flex items-start justify-between gap-4 mb-5">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 bg-blue-50 rounded-xl flex items-center justify-center">
              {plan && <plan.icon size={22} className={plan.color} />}
            </div>
            <div>
              <p className="font-semibold text-gray-900 text-lg">{plan?.name ?? 'Free Trial'} Plan</p>
              <p className="text-sm text-gray-500">{plan?.users}</p>
            </div>
          </div>

          <div className="text-right">
            {isActive && (
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold bg-emerald-100 text-emerald-700 px-3 py-1.5 rounded-full">
                <CheckCircle2 size={12} /> Active
              </span>
            )}
            {isTrial && (
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold bg-blue-100 text-blue-700 px-3 py-1.5 rounded-full">
                Trial
              </span>
            )}
            {isPastDue && (
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold bg-amber-100 text-amber-700 px-3 py-1.5 rounded-full">
                <AlertTriangle size={12} /> Payment Due
              </span>
            )}
            {isCancelled && (
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold bg-gray-100 text-gray-600 px-3 py-1.5 rounded-full">
                Cancelled
              </span>
            )}
          </div>
        </div>

        {isTrial && company.trial_ends_at && (
          <div className="bg-blue-50 border border-blue-100 rounded-lg px-4 py-3 text-sm text-blue-800 mb-4">
            Your trial ends on <strong>{formatDate(company.trial_ends_at, tz, { month: 'long', day: 'numeric', year: 'numeric' })}</strong>. Subscribe before it expires to keep full access.
          </div>
        )}

        {isPastDue && (
          <div className="bg-amber-50 border border-amber-200 rounded-lg px-4 py-3 text-sm text-amber-800 mb-4 flex items-center gap-2">
            <AlertTriangle size={15} className="flex-shrink-0" />
            Your last payment failed. Please update your payment method to avoid service interruption.
          </div>
        )}

        {isCancelled && (
          <div className="bg-gray-50 border border-gray-200 rounded-lg px-4 py-3 text-sm text-gray-700 mb-4">
            Your subscription has been cancelled. Subscribe below to restore full access.
          </div>
        )}

        {hasStripeCustomer && (
          <button
            onClick={handlePortal}
            disabled={portalLoading}
            className="flex items-center gap-2 text-sm text-blue-600 hover:text-blue-700 font-medium border border-blue-200 bg-blue-50 hover:bg-blue-100 px-4 py-2 rounded-lg transition-colors disabled:opacity-60"
          >
            <ExternalLink size={14} />
            {portalLoading ? 'Opening portal...' : 'Manage billing & invoices'}
          </button>
        )}
      </div>

      {/* Stripe not configured notice */}
      {!checkingStripe && !stripeConfigured && (
        <div className="bg-amber-50 border border-amber-200 rounded-xl p-5 flex items-start gap-3">
          <AlertTriangle size={18} className="text-amber-600 flex-shrink-0 mt-0.5" />
          <div>
            <p className="font-semibold text-amber-900 text-sm mb-1">Stripe payments not yet configured</p>
            <p className="text-sm text-amber-700 leading-relaxed">
              To enable subscription billing, a Stripe secret key needs to be added.
              Visit the{' '}
              <a href="https://bolt.new/setup/stripe" target="_blank" rel="noopener noreferrer" className="underline font-medium">
                Stripe setup page
              </a>
              {' '}to connect your Stripe account.
            </p>
          </div>
        </div>
      )}

      {/* Plan selection */}
      {showPlanSelector && !checkingStripe && stripeConfigured && (
        <div className="bg-white rounded-xl border border-gray-200 p-6">
          <h3 className="font-semibold text-gray-900 mb-1">Choose a plan</h3>
          <p className="text-sm text-gray-500 mb-5">
            Priced per user license. Select the plan that fits your team size, then set how many licenses you need.
          </p>

          {/* Plan tiles */}
          <div className="space-y-3 mb-6">
            {(Object.entries(PLANS) as [Exclude<Plan, 'trial'>, typeof PLANS[Exclude<Plan, 'trial'>]][]).map(([key, p]) => {
              const isSelected = selectedPlan === key;
              return (
                <button
                  key={key}
                  onClick={() => setSelectedPlan(key)}
                  className={`w-full flex items-center gap-4 p-4 rounded-xl border transition-all text-left ${
                    isSelected
                      ? 'border-blue-500 bg-blue-50'
                      : 'border-gray-200 hover:border-gray-300 bg-white'
                  }`}
                >
                  <div className={`w-10 h-10 rounded-lg flex items-center justify-center flex-shrink-0 ${isSelected ? 'bg-blue-600' : 'bg-gray-100'}`}>
                    <p.icon size={18} className={isSelected ? 'text-white' : 'text-gray-500'} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-gray-900 font-semibold text-sm">{p.name}</p>
                    <p className="text-gray-500 text-xs">{p.description}</p>
                  </div>
                  <div className="text-right flex-shrink-0">
                    <p className="font-bold text-gray-900">
                      ${p.pricePerUser}
                      <span className="text-gray-400 text-xs font-normal">/user/mo</span>
                    </p>
                    {key === 'enterprise' ? (
                      <p className="text-xs text-gray-400">26+ users</p>
                    ) : (
                      <p className="text-xs text-gray-400">max {p.maxUsers} users</p>
                    )}
                  </div>
                </button>
              );
            })}
          </div>

          {/* License quantity */}
          <div className="bg-gray-50 border border-gray-200 rounded-xl p-4 mb-5">
            <div className="flex items-center justify-between gap-4">
              <div className="flex items-center gap-2">
                <Users size={16} className="text-gray-500" />
                <div>
                  <p className="text-sm font-semibold text-gray-800">Number of licenses</p>
                  <p className="text-xs text-gray-500">
                    {selectedPlanData.name} supports {selectedPlanData.minUsers}
                    {selectedPlanData.maxUsers < 999 ? `–${selectedPlanData.maxUsers}` : '+'} users
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <button
                  onClick={() => adjustLicenses(-1)}
                  disabled={licenseCount <= selectedPlanData.minUsers}
                  className="w-8 h-8 rounded-lg border border-gray-300 bg-white flex items-center justify-center hover:bg-gray-50 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
                >
                  <Minus size={14} />
                </button>
                <span className="w-10 text-center font-bold text-gray-900 text-lg tabular-nums">
                  {licenseCount}
                </span>
                <button
                  onClick={() => adjustLicenses(1)}
                  disabled={selectedPlanData.maxUsers < 999 && licenseCount >= selectedPlanData.maxUsers}
                  className="w-8 h-8 rounded-lg border border-gray-300 bg-white flex items-center justify-center hover:bg-gray-50 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
                >
                  <Plus size={14} />
                </button>
              </div>
            </div>

            {/* Price summary */}
            <div className="mt-4 pt-4 border-t border-gray-200 flex items-center justify-between">
              <div className="text-sm text-gray-600">
                {licenseCount} {licenseCount === 1 ? 'license' : 'licenses'} &times; ${selectedPlanData.pricePerUser}/user
              </div>
              <div className="text-right">
                <span className="text-xl font-black text-gray-900">${totalPrice.toLocaleString()}</span>
                <span className="text-sm text-gray-400">/mo</span>
              </div>
            </div>

            {selectedPlanData.maxUsers < 999 && licenseCount >= selectedPlanData.maxUsers && (
              <div className="mt-3 text-xs text-amber-700 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2">
                You've reached the {selectedPlanData.name} plan limit. Select Professional or Enterprise to add more users.
              </div>
            )}
          </div>

          <button
            onClick={handleCheckout}
            disabled={loading}
            className="w-full flex items-center justify-center gap-2 bg-blue-600 hover:bg-blue-700 disabled:opacity-60 text-white font-semibold py-3 rounded-xl transition-colors"
          >
            {loading ? (
              <span className="flex items-center gap-2">
                <RefreshCw size={16} className="animate-spin" /> Redirecting to checkout...
              </span>
            ) : (
              <span className="flex items-center gap-2">
                Subscribe — ${totalPrice.toLocaleString()}/mo <ArrowRight size={16} />
              </span>
            )}
          </button>
          <p className="text-xs text-gray-400 text-center mt-3">Secure payment via Stripe. Cancel anytime.</p>
        </div>
      )}

      {/* Pricing reference */}
      <div className="bg-gray-50 rounded-xl border border-gray-200 p-5">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm font-medium text-gray-700">Compare all plans</p>
            <p className="text-xs text-gray-500 mt-0.5">See what's included in each tier</p>
          </div>
          <Link
            to="/pricing"
            className="flex items-center gap-1.5 text-sm text-blue-600 hover:text-blue-700 font-medium"
          >
            View pricing <ExternalLink size={13} />
          </Link>
        </div>
      </div>
    </div>
  );
}
