import { Link } from 'react-router-dom';
import {
  ArrowRight, CheckCircle2, BarChart3, Package, ShoppingCart,
  Factory, FileText, Users, Zap, Shield, Clock, Star,
  ChevronRight, Box, Layers, TrendingUp
} from 'lucide-react';
import { MarketingLayout } from './MarketingLayout';

const FEATURES = [
  {
    icon: Layers,
    title: 'Takeoff & Estimation',
    desc: 'AI-powered blueprint analysis extracts cabinet counts, dimensions, and materials automatically from your drawings.',
    color: 'bg-blue-50 text-blue-600',
  },
  {
    icon: Package,
    title: 'Bill of Materials',
    desc: 'Auto-generate accurate BOMs from takeoffs with real-time pricing from your product library and vendors.',
    color: 'bg-emerald-50 text-emerald-600',
  },
  {
    icon: Factory,
    title: 'Shop Floor Tracking',
    desc: 'Visual kanban boards let your team move jobs through custom production stages from cut list to delivery.',
    color: 'bg-amber-50 text-amber-600',
  },
  {
    icon: ShoppingCart,
    title: 'Purchasing & POs',
    desc: 'Create and send purchase orders to vendors, track deliveries, and manage open payables — all in one place.',
    color: 'bg-rose-50 text-rose-600',
  },
  {
    icon: FileText,
    title: 'Invoicing & Accounting',
    desc: 'Professional invoices, expense tracking, and financial reports built specifically for cabinet shops.',
    color: 'bg-sky-50 text-sky-600',
  },
  {
    icon: BarChart3,
    title: 'Reports & Analytics',
    desc: 'Job profitability, AR/AP aging, production efficiency — every metric you need to run a profitable shop.',
    color: 'bg-violet-50 text-violet-600',
  },
];

const TESTIMONIALS = [
  {
    quote: "We cut our estimating time in half. The AI takeoff alone paid for a year of the software in the first month.",
    name: 'Marcus T.',
    title: 'Owner, Precision Cabinet Works',
    initials: 'MT',
  },
  {
    quote: "Finally an ERP that understands how a cabinet shop actually works. The shop floor tracker transformed our production.",
    name: 'Diane R.',
    title: 'Production Manager, Ridgeline Cabinetry',
    initials: 'DR',
  },
  {
    quote: "Our team of 12 uses it daily. Invoicing, POs, job tracking — everything in one place. No more spreadsheets.",
    name: 'Steve K.',
    title: 'CEO, Craftsman Millwork',
    initials: 'SK',
  },
];

const STATS = [
  { value: '500+', label: 'Cabinet shops' },
  { value: '60%', label: 'Faster estimating' },
  { value: '$2.4M', label: 'Avg revenue managed' },
  { value: '4.9/5', label: 'Customer rating' },
];

export function HomePage() {
  return (
    <MarketingLayout>
      <title>CabinetERP — ERP Software Built for Cabinet Manufacturers</title>

      {/* Hero */}
      <section className="relative bg-gradient-to-b from-gray-950 via-gray-900 to-gray-800 text-white overflow-hidden">
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_60%_-20%,rgba(37,99,235,0.25),transparent_70%)]" />
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_-10%_80%,rgba(16,185,129,0.1),transparent_60%)]" />

        <div className="relative max-w-7xl mx-auto px-6 lg:px-8 pt-28 pb-32 lg:pt-40 lg:pb-44">
          <div className="max-w-3xl">
            <div className="inline-flex items-center gap-2 bg-blue-600/20 border border-blue-500/30 rounded-full px-4 py-1.5 mb-8">
              <Zap size={13} className="text-blue-400" />
              <span className="text-xs font-semibold text-blue-300 tracking-wide uppercase">Built for Cabinet Shops</span>
            </div>

            <h1 className="text-5xl lg:text-6xl font-bold leading-tight tracking-tight mb-6">
              Run your cabinet business
              <span className="block text-blue-400 mt-1">without the chaos.</span>
            </h1>

            <p className="text-xl text-gray-300 leading-relaxed mb-10 max-w-2xl">
              From AI-powered takeoffs and BOMs to shop floor tracking, purchasing, and invoicing — CabinetERP is the only platform built specifically for cabinet manufacturers.
            </p>

            <div className="flex flex-col sm:flex-row gap-4 mb-14">
              <Link
                to="/get-started"
                className="inline-flex items-center justify-center gap-2 bg-blue-600 hover:bg-blue-500 text-white font-semibold px-7 py-3.5 rounded-xl transition-all shadow-lg shadow-blue-900/40 hover:shadow-blue-700/40 text-base"
              >
                Start Free 14-Day Trial <ArrowRight size={18} />
              </Link>
              <Link
                to="/pricing"
                className="inline-flex items-center justify-center gap-2 bg-white/10 hover:bg-white/15 border border-white/20 text-white font-medium px-7 py-3.5 rounded-xl transition-all text-base"
              >
                View Pricing <ChevronRight size={18} />
              </Link>
            </div>

            <div className="flex flex-wrap gap-6">
              {['No credit card required', '14-day free trial', 'Cancel anytime'].map(item => (
                <div key={item} className="flex items-center gap-2 text-sm text-gray-400">
                  <CheckCircle2 size={15} className="text-emerald-400" />
                  {item}
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="absolute bottom-0 left-0 right-0 h-24 bg-gradient-to-t from-white to-transparent" />
      </section>

      {/* Stats Bar */}
      <section className="bg-white border-b border-gray-100">
        <div className="max-w-7xl mx-auto px-6 lg:px-8 py-14">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-8 lg:gap-0 lg:divide-x divide-gray-200">
            {STATS.map(stat => (
              <div key={stat.label} className="text-center lg:px-8">
                <p className="text-3xl lg:text-4xl font-bold text-gray-900 mb-1">{stat.value}</p>
                <p className="text-sm text-gray-500">{stat.label}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Features */}
      <section className="bg-gray-50 py-24 lg:py-32" id="features">
        <div className="max-w-7xl mx-auto px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto mb-16">
            <p className="text-xs font-semibold text-blue-600 uppercase tracking-widest mb-3">Everything you need</p>
            <h2 className="text-4xl font-bold text-gray-900 mb-4">One platform. Every workflow.</h2>
            <p className="text-lg text-gray-500 leading-relaxed">
              Stop juggling spreadsheets, disconnected tools, and paper job tickets. CabinetERP brings every part of your business into a single, connected system.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {FEATURES.map(f => (
              <div key={f.title} className="bg-white rounded-2xl p-7 border border-gray-200 hover:border-gray-300 hover:shadow-md transition-all">
                <div className={`w-11 h-11 rounded-xl flex items-center justify-center mb-5 ${f.color}`}>
                  <f.icon size={22} />
                </div>
                <h3 className="font-semibold text-gray-900 text-lg mb-2">{f.title}</h3>
                <p className="text-gray-500 text-sm leading-relaxed">{f.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* How it works */}
      <section className="bg-white py-24 lg:py-32">
        <div className="max-w-7xl mx-auto px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto mb-16">
            <p className="text-xs font-semibold text-blue-600 uppercase tracking-widest mb-3">Simple by design</p>
            <h2 className="text-4xl font-bold text-gray-900 mb-4">Up and running in minutes</h2>
            <p className="text-lg text-gray-500 leading-relaxed">
              No implementation consultants. No 6-month onboarding. CabinetERP is purpose-built, so your team can learn it in a day.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 lg:gap-12">
            {[
              { step: '01', icon: Users, title: 'Set up your team', desc: 'Invite your estimators, shop workers, and managers. Assign roles and permissions in seconds.' },
              { step: '02', icon: Box, title: 'Add your first project', desc: 'Create a project, upload blueprints for AI takeoff, and generate your BOM — all before lunch.' },
              { step: '03', icon: TrendingUp, title: 'Track and get paid', desc: 'Move jobs through the shop, send POs to vendors, invoice clients, and review profitability.' },
            ].map(item => (
              <div key={item.step} className="relative">
                <div className="text-7xl font-black text-gray-100 leading-none mb-4 select-none">{item.step}</div>
                <div className="w-10 h-10 bg-blue-600 rounded-xl flex items-center justify-center mb-4 -mt-2">
                  <item.icon size={20} className="text-white" />
                </div>
                <h3 className="font-semibold text-gray-900 text-lg mb-2">{item.title}</h3>
                <p className="text-gray-500 text-sm leading-relaxed">{item.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Trust signals */}
      <section className="bg-gray-950 py-24">
        <div className="max-w-7xl mx-auto px-6 lg:px-8">
          <div className="text-center mb-14">
            <p className="text-xs font-semibold text-gray-500 uppercase tracking-widest mb-3">Trusted by cabinet shops</p>
            <h2 className="text-3xl font-bold text-white">What our customers say</h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {TESTIMONIALS.map(t => (
              <div key={t.name} className="bg-gray-900 rounded-2xl p-7 border border-gray-800">
                <div className="flex gap-1 mb-5">
                  {[...Array(5)].map((_, i) => (
                    <Star key={i} size={14} className="text-amber-400 fill-amber-400" />
                  ))}
                </div>
                <p className="text-gray-300 text-sm leading-relaxed mb-6">"{t.quote}"</p>
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 bg-blue-700 rounded-full flex items-center justify-center text-white text-sm font-bold flex-shrink-0">
                    {t.initials}
                  </div>
                  <div>
                    <p className="text-white text-sm font-semibold">{t.name}</p>
                    <p className="text-gray-500 text-xs">{t.title}</p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Security */}
      <section className="bg-white py-20 border-b border-gray-100">
        <div className="max-w-7xl mx-auto px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
            <div>
              <p className="text-xs font-semibold text-blue-600 uppercase tracking-widest mb-3">Enterprise-grade security</p>
              <h2 className="text-3xl font-bold text-gray-900 mb-4">Your data is safe with us</h2>
              <p className="text-gray-500 leading-relaxed mb-6">
                CabinetERP is built on Supabase with row-level security — meaning your company's data is completely isolated from other customers. We never share or sell your data.
              </p>
              <ul className="space-y-3">
                {[
                  'Data isolated per company with row-level security',
                  'All traffic encrypted via TLS/SSL',
                  'Regular automated backups',
                  'Role-based access control for every user',
                ].map(item => (
                  <li key={item} className="flex items-center gap-3 text-sm text-gray-700">
                    <Shield size={15} className="text-emerald-600 flex-shrink-0" />
                    {item}
                  </li>
                ))}
              </ul>
            </div>
            <div className="grid grid-cols-2 gap-4">
              {[
                { icon: Shield, label: 'SOC-2 Aligned', sub: 'Security by design' },
                { icon: Clock, label: '99.9% Uptime', sub: 'SLA guaranteed' },
                { icon: Users, label: 'Multi-tenant', sub: 'Data isolation' },
                { icon: Zap, label: 'Fast & Reliable', sub: 'Global CDN' },
              ].map(item => (
                <div key={item.label} className="bg-gray-50 rounded-xl p-5 border border-gray-200">
                  <item.icon size={22} className="text-blue-600 mb-3" />
                  <p className="font-semibold text-gray-900 text-sm">{item.label}</p>
                  <p className="text-xs text-gray-500 mt-0.5">{item.sub}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="bg-blue-600 py-24">
        <div className="max-w-4xl mx-auto px-6 lg:px-8 text-center">
          <h2 className="text-4xl font-bold text-white mb-4">Ready to transform your cabinet business?</h2>
          <p className="text-blue-200 text-lg mb-10 leading-relaxed">
            Join hundreds of cabinet shops already using CabinetERP. Start your free 14-day trial today — no credit card required.
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Link
              to="/get-started"
              className="inline-flex items-center justify-center gap-2 bg-white text-blue-600 font-semibold px-8 py-4 rounded-xl hover:bg-blue-50 transition-colors text-base shadow-lg"
            >
              Start Free Trial <ArrowRight size={18} />
            </Link>
            <Link
              to="/pricing"
              className="inline-flex items-center justify-center gap-2 bg-blue-700 border border-blue-500 text-white font-medium px-8 py-4 rounded-xl hover:bg-blue-800 transition-colors text-base"
            >
              View Pricing
            </Link>
          </div>
          <p className="text-blue-300 text-sm mt-6">14 days free. No credit card. Cancel anytime.</p>
        </div>
      </section>
    </MarketingLayout>
  );
}
