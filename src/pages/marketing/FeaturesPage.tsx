import { Link } from 'react-router-dom';
import {
  ArrowRight, Layers, Package, ShoppingCart, Factory,
  FileText, BarChart3, Users, TrendingUp, Search, Archive
} from 'lucide-react';
import { MarketingLayout } from './MarketingLayout';

const FEATURE_SECTIONS = [
  {
    icon: Layers,
    color: 'bg-blue-600',
    lightColor: 'bg-blue-50',
    textColor: 'text-blue-600',
    title: 'AI-Powered Takeoff',
    subtitle: 'From blueprints to BOMs in minutes',
    desc: 'Upload your architectural drawings or cabinet elevation sheets and let our AI extract item counts, dimensions, and categories automatically. No more manual counting.',
    bullets: [
      'Supports PDF, image, and CAD file uploads',
      'AI detects cabinet types, dimensions, hardware',
      'Confidence scoring for every detected item',
      'One-click confirmation or manual override',
      'Link documents and photos to each takeoff item',
    ],
  },
  {
    icon: Package,
    color: 'bg-emerald-600',
    lightColor: 'bg-emerald-50',
    textColor: 'text-emerald-600',
    title: 'Bill of Materials',
    subtitle: 'Accurate materials, every time',
    desc: 'Automatically generate itemized BOMs from your takeoffs. Pull pricing from your product library, match to catalog items, apply markup, and send to purchasing — all without leaving the app.',
    bullets: [
      'Auto-generate from takeoff with one click',
      'Match items to your product library or AWI catalog',
      'Configurable markup per item or category',
      'CSV/Excel import for external BOMs',
      'Real-time total cost and sell price calculation',
    ],
  },
  {
    icon: Factory,
    color: 'bg-amber-600',
    lightColor: 'bg-amber-50',
    textColor: 'text-amber-600',
    title: 'Shop Floor Tracking',
    subtitle: 'From cut list to delivery',
    desc: 'Give your shop team a visual board to move jobs through your custom production stages. Track who is working on what and when each stage was completed.',
    bullets: [
      'Customizable production stages (Cut, Assembly, Finishing, QC, Delivery)',
      'Drag-and-drop kanban interface',
      'Assign jobs to specific workers',
      'Track estimated vs. actual hours',
      'View all jobs for any project at a glance',
    ],
  },
  {
    icon: ShoppingCart,
    color: 'bg-rose-600',
    lightColor: 'bg-rose-50',
    textColor: 'text-rose-600',
    title: 'Purchasing & Vendors',
    subtitle: 'Manage every PO, every delivery',
    desc: 'Create professional purchase orders from your BOM, send them directly to vendors, and track exactly what has been received and what\'s still outstanding.',
    bullets: [
      'Build POs from BOM items in one click',
      'Send POs via email directly from the app',
      'Track received quantities per line item',
      'Vendor contact and payment terms management',
      'Open PO dashboard with delivery status',
    ],
  },
  {
    icon: FileText,
    color: 'bg-sky-600',
    lightColor: 'bg-sky-50',
    textColor: 'text-sky-600',
    title: 'Invoicing & Accounting',
    subtitle: 'Professional billing made easy',
    desc: 'Create client invoices with line items, apply tax rates and discounts, track payments, and manage all your business expenses in one place.',
    bullets: [
      'Professional invoice templates',
      'Track paid, partial, and overdue invoices',
      'Expense tracking with vendor and category',
      'AR aging and AP aging reports',
      'Export to CSV or Excel for your accountant',
    ],
  },
  {
    icon: BarChart3,
    color: 'bg-violet-600',
    lightColor: 'bg-violet-50',
    textColor: 'text-violet-600',
    title: 'Reports & Analytics',
    subtitle: 'Data-driven decisions',
    desc: 'Know exactly which jobs made money and which didn\'t. Track production efficiency, revenue, and payables with reports built for cabinet shop owners.',
    bullets: [
      'Job profitability by project',
      'P&L summary report',
      'AR and AP aging reports',
      'Production efficiency (hours per stage)',
      'Custom report builder with filters',
    ],
  },
];

const MORE_FEATURES = [
  { icon: Users, label: 'Role-Based Access', desc: 'Owner, admin, manager, estimator, shop worker, and viewer roles with granular permissions.' },
  { icon: TrendingUp, label: 'CRM / Opportunities', desc: 'Track leads, follow-up reminders, and conversion from prospect to active project.' },
  { icon: Search, label: 'Product Library', desc: 'Maintain your own catalog of materials, hardware, and products with pricing and vendors.' },
  { icon: Archive, label: 'Activity Log', desc: 'Full audit trail of every action in your account — who did what, and when.' },
];

export function FeaturesPage() {
  return (
    <MarketingLayout>
      <div className="bg-white">
        {/* Hero */}
        <section className="bg-gradient-to-b from-gray-950 to-gray-900 text-white pt-32 pb-20">
          <div className="max-w-4xl mx-auto px-6 lg:px-8 text-center">
            <p className="text-xs font-semibold text-blue-400 uppercase tracking-widest mb-3">Platform features</p>
            <h1 className="text-5xl font-bold mb-4 tracking-tight">Everything a cabinet shop needs</h1>
            <p className="text-gray-300 text-xl leading-relaxed max-w-2xl mx-auto">
              Every feature in CabinetERP was designed specifically for how cabinet manufacturers work — from the first takeoff to the final invoice.
            </p>
          </div>
        </section>

        {/* Feature sections */}
        <section className="py-20">
          <div className="max-w-6xl mx-auto px-6 lg:px-8 space-y-28">
            {FEATURE_SECTIONS.map((f, idx) => (
              <div
                key={f.title}
                className={`grid grid-cols-1 lg:grid-cols-2 gap-12 items-center ${idx % 2 === 1 ? 'lg:flex-row-reverse' : ''}`}
              >
                <div className={idx % 2 === 1 ? 'lg:order-2' : ''}>
                  <div className={`w-12 h-12 rounded-xl flex items-center justify-center mb-5 ${f.lightColor}`}>
                    <f.icon size={24} className={f.textColor} />
                  </div>
                  <p className={`text-sm font-semibold mb-2 ${f.textColor}`}>{f.subtitle}</p>
                  <h2 className="text-3xl font-bold text-gray-900 mb-4">{f.title}</h2>
                  <p className="text-gray-500 leading-relaxed mb-6">{f.desc}</p>
                  <ul className="space-y-3">
                    {f.bullets.map(b => (
                      <li key={b} className="flex items-start gap-2.5">
                        <div className={`w-5 h-5 rounded-full flex items-center justify-center flex-shrink-0 mt-0.5 ${f.color}`}>
                          <svg width="10" height="8" viewBox="0 0 10 8" fill="none">
                            <path d="M1 4L3.5 6.5L9 1" stroke="white" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                          </svg>
                        </div>
                        <span className="text-sm text-gray-700">{b}</span>
                      </li>
                    ))}
                  </ul>
                </div>
                <div className={`${idx % 2 === 1 ? 'lg:order-1' : ''}`}>
                  <div className={`rounded-2xl ${f.lightColor} border border-gray-100 aspect-[4/3] flex items-center justify-center`}>
                    <f.icon size={80} className={`${f.textColor} opacity-20`} />
                  </div>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* More features */}
        <section className="bg-gray-50 py-20 border-t border-gray-100">
          <div className="max-w-6xl mx-auto px-6 lg:px-8">
            <h2 className="text-2xl font-bold text-gray-900 text-center mb-12">And much more</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
              {MORE_FEATURES.map(f => (
                <div key={f.label} className="bg-white rounded-xl border border-gray-200 p-6">
                  <f.icon size={22} className="text-blue-600 mb-3" />
                  <h3 className="font-semibold text-gray-900 mb-1">{f.label}</h3>
                  <p className="text-sm text-gray-500 leading-relaxed">{f.desc}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* CTA */}
        <section className="bg-blue-600 py-20">
          <div className="max-w-3xl mx-auto px-6 lg:px-8 text-center">
            <h2 className="text-3xl font-bold text-white mb-4">Try every feature free for 14 days</h2>
            <p className="text-blue-200 mb-8">No credit card required. All features included from day one.</p>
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
          </div>
        </section>
      </div>
    </MarketingLayout>
  );
}
