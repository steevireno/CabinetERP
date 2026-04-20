import { Link } from 'react-router-dom';
import { CheckCircle2, ArrowRight, Zap, Building2, Globe, Minus, Plus } from 'lucide-react';
import { MarketingLayout } from './MarketingLayout';
import { useState } from 'react';

const FEATURES_ALL = [
  'AI-powered blueprint takeoff',
  'Bill of materials generation',
  'Project management',
  'Shop floor kanban tracking',
  'Vendor & purchase orders',
  'Invoicing & expense tracking',
  'Financial reports',
  'Product library',
  'CRM / Opportunities',
  'Role-based access control',
  'Custom report builder',
  'Activity audit log',
  'Data export (CSV / Excel)',
  'Email support',
];

const PLANS = [
  {
    id: 'starter',
    name: 'Starter',
    icon: Zap,
    tagline: 'Perfect for small shops getting started.',
    pricePerUser: 99,
    minUsers: 1,
    maxUsers: 5,
    highlight: false,
    trialDays: 14,
    features: FEATURES_ALL,
    cta: 'Start Free Trial',
    ctaHref: '/get-started?plan=starter',
    userLabel: 'Up to 5 users',
    userRange: '1–5 users',
  },
  {
    id: 'professional',
    name: 'Professional',
    icon: Building2,
    tagline: 'For growing shops that need more seats.',
    pricePerUser: 79,
    minUsers: 6,
    maxUsers: 25,
    highlight: true,
    trialDays: 14,
    features: FEATURES_ALL,
    badge: 'Most Popular',
    cta: 'Start Free Trial',
    ctaHref: '/get-started?plan=professional',
    userLabel: '6–25 users',
    userRange: '6–25 users',
  },
  {
    id: 'enterprise',
    name: 'Enterprise',
    icon: Globe,
    tagline: 'For large operations with unlimited scale.',
    pricePerUser: 59,
    minUsers: 26,
    maxUsers: 999,
    highlight: false,
    trialDays: 14,
    features: [
      ...FEATURES_ALL,
      'Dedicated onboarding',
      'Priority phone support',
      'Custom integrations (on request)',
      'SLA agreement',
    ],
    cta: 'Start Free Trial',
    ctaHref: '/get-started?plan=enterprise',
    userLabel: '26+ users',
    userRange: '26+ users',
  },
];

const FAQ = [
  {
    q: 'How does the free trial work?',
    a: 'You get 14 days of full access with no credit card required. At the end of the trial, choose a plan to continue. Your data is preserved when you upgrade.',
  },
  {
    q: 'Can I change plans later?',
    a: 'Yes. You can upgrade or downgrade at any time. Upgrades take effect immediately; downgrades apply at the next billing cycle.',
  },
  {
    q: 'What counts as a "user"?',
    a: 'A user is any person with a login to your CabinetERP account — estimators, shop workers, managers, viewers, etc.',
  },
  {
    q: 'Can I add more licenses as I grow?',
    a: 'Yes. You can increase your license count at any time from the Billing settings. If you need more users than your current plan allows, you can upgrade to the next tier.',
  },
  {
    q: 'Is my data secure?',
    a: 'Yes. Each company has completely isolated data protected by row-level security. We use TLS for all connections and perform regular encrypted backups.',
  },
  {
    q: 'Do you offer annual billing?',
    a: 'Yes. Annual plans receive a 20% discount. Contact us to set up annual billing.',
  },
  {
    q: 'What payment methods do you accept?',
    a: 'We accept all major credit and debit cards via Stripe. ACH bank transfer is available for Enterprise annual plans.',
  },
];

function PlanCard({ plan }: { plan: typeof PLANS[0] }) {
  const [users, setUsers] = useState(plan.minUsers);
  const total = plan.pricePerUser * users;

  const adjust = (delta: number) => {
    setUsers(prev => Math.max(plan.minUsers, Math.min(plan.maxUsers === 999 ? prev + delta : plan.maxUsers, prev + delta)));
  };

  return (
    <div
      className={`relative rounded-2xl border p-8 flex flex-col ${
        plan.highlight
          ? 'bg-blue-600 border-blue-500 shadow-2xl shadow-blue-900/30 scale-[1.02]'
          : 'bg-white border-gray-200 shadow-lg'
      }`}
    >
      {plan.badge && (
        <div className="absolute -top-4 left-1/2 -translate-x-1/2 bg-amber-400 text-amber-900 text-xs font-bold px-4 py-1.5 rounded-full shadow-sm whitespace-nowrap">
          {plan.badge}
        </div>
      )}

      <div className={`w-11 h-11 rounded-xl flex items-center justify-center mb-5 ${plan.highlight ? 'bg-blue-500' : 'bg-blue-50'}`}>
        <plan.icon size={22} className={plan.highlight ? 'text-white' : 'text-blue-600'} />
      </div>

      <h2 className={`text-xl font-bold mb-1 ${plan.highlight ? 'text-white' : 'text-gray-900'}`}>{plan.name}</h2>
      <p className={`text-sm mb-5 ${plan.highlight ? 'text-blue-200' : 'text-gray-500'}`}>{plan.tagline}</p>

      <div className="mb-1">
        <span className={`text-4xl font-black ${plan.highlight ? 'text-white' : 'text-gray-900'}`}>${plan.pricePerUser}</span>
        <span className={`text-sm ml-1 ${plan.highlight ? 'text-blue-200' : 'text-gray-500'}`}>/user/mo</span>
      </div>

      <div className={`inline-flex items-center gap-1.5 text-xs font-medium px-2.5 py-1 rounded-full mb-5 w-fit ${plan.highlight ? 'bg-blue-500 text-blue-100' : 'bg-gray-100 text-gray-600'}`}>
        {plan.userLabel}
      </div>

      {/* License calculator */}
      <div className={`rounded-xl p-4 mb-5 ${plan.highlight ? 'bg-blue-500/50' : 'bg-gray-50 border border-gray-200'}`}>
        <p className={`text-xs font-semibold mb-3 ${plan.highlight ? 'text-blue-100' : 'text-gray-500'}`}>
          Estimate your cost
        </p>
        <div className="flex items-center justify-between gap-3 mb-3">
          <span className={`text-sm ${plan.highlight ? 'text-blue-100' : 'text-gray-700'}`}>Users</span>
          <div className="flex items-center gap-2">
            <button
              onClick={() => adjust(-1)}
              disabled={users <= plan.minUsers}
              className={`w-7 h-7 rounded-lg flex items-center justify-center transition-colors disabled:opacity-40 ${plan.highlight ? 'bg-blue-400 hover:bg-blue-300 text-white' : 'bg-white border border-gray-300 hover:bg-gray-50 text-gray-700'}`}
            >
              <Minus size={12} />
            </button>
            <span className={`w-8 text-center font-bold tabular-nums ${plan.highlight ? 'text-white' : 'text-gray-900'}`}>{users}</span>
            <button
              onClick={() => adjust(1)}
              disabled={plan.maxUsers < 999 && users >= plan.maxUsers}
              className={`w-7 h-7 rounded-lg flex items-center justify-center transition-colors disabled:opacity-40 ${plan.highlight ? 'bg-blue-400 hover:bg-blue-300 text-white' : 'bg-white border border-gray-300 hover:bg-gray-50 text-gray-700'}`}
            >
              <Plus size={12} />
            </button>
          </div>
        </div>
        <div className={`flex items-center justify-between border-t pt-3 ${plan.highlight ? 'border-blue-400' : 'border-gray-200'}`}>
          <span className={`text-xs ${plan.highlight ? 'text-blue-200' : 'text-gray-500'}`}>Monthly total</span>
          <span className={`font-bold text-lg ${plan.highlight ? 'text-white' : 'text-gray-900'}`}>${total.toLocaleString()}/mo</span>
        </div>
      </div>

      <Link
        to={plan.ctaHref}
        className={`flex items-center justify-center gap-2 w-full py-3 rounded-xl font-semibold text-sm transition-all mb-4 ${
          plan.highlight
            ? 'bg-white text-blue-600 hover:bg-blue-50 shadow-md'
            : 'bg-blue-600 text-white hover:bg-blue-700 shadow-sm'
        }`}
      >
        {plan.cta} <ArrowRight size={16} />
      </Link>

      <p className={`text-xs text-center mb-6 ${plan.highlight ? 'text-blue-200' : 'text-gray-400'}`}>
        {plan.trialDays}-day free trial · No card required
      </p>

      <div className={`border-t pt-6 ${plan.highlight ? 'border-blue-500' : 'border-gray-100'}`}>
        <p className={`text-xs font-semibold uppercase tracking-wider mb-4 ${plan.highlight ? 'text-blue-200' : 'text-gray-400'}`}>
          Everything included
        </p>
        <ul className="space-y-3">
          {plan.features.map(f => (
            <li key={f} className="flex items-start gap-2.5">
              <CheckCircle2 size={15} className={`flex-shrink-0 mt-0.5 ${plan.highlight ? 'text-blue-200' : 'text-emerald-500'}`} />
              <span className={`text-sm ${plan.highlight ? 'text-blue-100' : 'text-gray-700'}`}>{f}</span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

export function PricingPage() {
  return (
    <MarketingLayout>
      <div className="bg-white">
        {/* Header */}
        <section className="bg-gradient-to-b from-gray-950 to-gray-900 text-white pt-32 pb-20">
          <div className="max-w-4xl mx-auto px-6 lg:px-8 text-center">
            <p className="text-xs font-semibold text-blue-400 uppercase tracking-widest mb-3">Simple pricing</p>
            <h1 className="text-5xl font-bold mb-4 tracking-tight">Pay only for the users you need</h1>
            <p className="text-gray-300 text-xl leading-relaxed max-w-2xl mx-auto">
              Per-user monthly pricing. Start free for 14 days — no credit card required. All plans include every feature.
            </p>
          </div>
        </section>

        {/* Plans */}
        <section className="max-w-7xl mx-auto px-6 lg:px-8 -mt-10 pb-24">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 lg:gap-8 items-start">
            {PLANS.map(plan => (
              <PlanCard key={plan.id} plan={plan} />
            ))}
          </div>

          <p className="text-center text-sm text-gray-500 mt-10">
            Need annual billing or a custom contract?{' '}
            <Link to="/contact" className="text-blue-600 hover:underline font-medium">Contact us</Link>
            {' '}— we offer 20% off for annual commitments.
          </p>
        </section>

        {/* Feature comparison table */}
        <section className="border-t border-gray-100 bg-gray-50 py-20">
          <div className="max-w-5xl mx-auto px-6 lg:px-8">
            <h2 className="text-2xl font-bold text-gray-900 text-center mb-12">Compare plans</h2>

            <div className="bg-white rounded-2xl border border-gray-200 overflow-hidden shadow-sm">
              <div className="grid grid-cols-4 bg-gray-50 border-b border-gray-200">
                <div className="px-6 py-4 text-sm font-semibold text-gray-700">Feature</div>
                {PLANS.map(plan => (
                  <div key={plan.id} className={`px-4 py-4 text-center text-sm font-semibold ${plan.highlight ? 'text-blue-600' : 'text-gray-700'}`}>
                    {plan.name}
                    <div className={`text-xs font-normal mt-0.5 ${plan.highlight ? 'text-blue-500' : 'text-gray-400'}`}>{plan.userRange}</div>
                  </div>
                ))}
              </div>

              {[
                ['Price per user', '$99/mo', '$79/mo', '$59/mo'],
                ['User limit', 'Up to 5', '6–25', '26+'],
                ['All core features', true, true, true],
                ['AI Takeoff', true, true, true],
                ['Custom reports', true, true, true],
                ['Activity log', true, true, true],
                ['Email support', true, true, true],
                ['Priority support', false, false, true],
                ['Dedicated onboarding', false, false, true],
                ['Custom integrations', false, false, true],
                ['SLA agreement', false, false, true],
              ].map(([feature, ...values], idx) => (
                <div key={String(feature)} className={`grid grid-cols-4 border-b border-gray-100 last:border-0 ${idx % 2 === 0 ? 'bg-white' : 'bg-gray-50/50'}`}>
                  <div className="px-6 py-4 text-sm text-gray-700">{feature}</div>
                  {values.map((val, i) => (
                    <div key={i} className="px-4 py-4 text-center">
                      {typeof val === 'boolean' ? (
                        val
                          ? <CheckCircle2 size={18} className="text-emerald-500 mx-auto" />
                          : <span className="text-gray-300 text-lg">—</span>
                      ) : (
                        <span className="text-sm text-gray-700 font-medium">{val}</span>
                      )}
                    </div>
                  ))}
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* FAQ */}
        <section className="py-20">
          <div className="max-w-3xl mx-auto px-6 lg:px-8">
            <h2 className="text-2xl font-bold text-gray-900 text-center mb-12">Frequently asked questions</h2>
            <div className="space-y-6">
              {FAQ.map(item => (
                <div key={item.q} className="border-b border-gray-100 pb-6">
                  <h3 className="font-semibold text-gray-900 mb-2">{item.q}</h3>
                  <p className="text-sm text-gray-500 leading-relaxed">{item.a}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* CTA */}
        <section className="bg-gray-950 py-20">
          <div className="max-w-3xl mx-auto px-6 lg:px-8 text-center">
            <h2 className="text-3xl font-bold text-white mb-4">Start your free trial today</h2>
            <p className="text-gray-400 mb-8">No credit card required. 14 days of full access. Cancel anytime.</p>
            <Link
              to="/get-started"
              className="inline-flex items-center gap-2 bg-blue-600 hover:bg-blue-500 text-white font-semibold px-8 py-4 rounded-xl transition-all text-base shadow-lg"
            >
              Get Started Free <ArrowRight size={18} />
            </Link>
          </div>
        </section>
      </div>
    </MarketingLayout>
  );
}
