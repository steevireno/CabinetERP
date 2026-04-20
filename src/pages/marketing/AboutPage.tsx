import { Link } from 'react-router-dom';
import { ArrowRight, Heart, Target, Users, Zap } from 'lucide-react';
import { MarketingLayout } from './MarketingLayout';

export function AboutPage() {
  return (
    <MarketingLayout>
      <div className="bg-white">
        {/* Hero */}
        <section className="bg-gradient-to-b from-gray-950 to-gray-900 text-white pt-32 pb-20">
          <div className="max-w-4xl mx-auto px-6 lg:px-8 text-center">
            <p className="text-xs font-semibold text-blue-400 uppercase tracking-widest mb-3">Our story</p>
            <h1 className="text-5xl font-bold mb-6 tracking-tight">Built by people who understand cabinet shops</h1>
            <p className="text-gray-300 text-xl leading-relaxed max-w-2xl mx-auto">
              CabinetERP was born out of frustration — watching talented craftspeople struggle with generic software that never quite fit how a cabinet shop actually operates.
            </p>
          </div>
        </section>

        {/* Mission */}
        <section className="py-24">
          <div className="max-w-4xl mx-auto px-6 lg:px-8">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-16 items-center">
              <div>
                <div className="w-12 h-12 bg-blue-50 rounded-xl flex items-center justify-center mb-5">
                  <Target size={24} className="text-blue-600" />
                </div>
                <h2 className="text-3xl font-bold text-gray-900 mb-4">Our mission</h2>
                <p className="text-gray-500 leading-relaxed mb-4">
                  We believe every cabinet manufacturer — from the two-person shop to the 50-person operation — deserves software that actually fits how they work.
                </p>
                <p className="text-gray-500 leading-relaxed mb-4">
                  Generic ERP systems are built for manufacturing in general. They require months of configuration, expensive consultants, and still end up being a poor fit. We set out to build the opposite: purpose-built, simple, and immediately useful.
                </p>
                <p className="text-gray-500 leading-relaxed">
                  CabinetERP was designed from the ground up around the cabinet shop workflow — from AI takeoff to shop floor tracking to invoicing — so you can be fully productive from your first day.
                </p>
              </div>
              <div className="grid grid-cols-2 gap-4">
                {[
                  { icon: Zap, label: 'Speed', desc: 'Get up and running in hours, not months' },
                  { icon: Heart, label: 'Purpose-built', desc: 'Every feature designed for cabinet shops' },
                  { icon: Users, label: 'Team-first', desc: 'Collaboration from estimator to shop floor' },
                  { icon: Target, label: 'Focused', desc: 'We do one thing and do it extremely well' },
                ].map(item => (
                  <div key={item.label} className="bg-gray-50 rounded-xl border border-gray-200 p-5">
                    <item.icon size={22} className="text-blue-600 mb-3" />
                    <p className="font-semibold text-gray-900 text-sm mb-1">{item.label}</p>
                    <p className="text-xs text-gray-500 leading-relaxed">{item.desc}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* Values */}
        <section className="bg-gray-50 py-20 border-t border-gray-100">
          <div className="max-w-4xl mx-auto px-6 lg:px-8">
            <h2 className="text-2xl font-bold text-gray-900 text-center mb-12">What we believe in</h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
              {[
                {
                  title: 'Simplicity over complexity',
                  desc: 'If a feature makes the software harder to use, we don\'t ship it. Every screen in CabinetERP should be immediately understandable.',
                },
                {
                  title: 'Data belongs to you',
                  desc: 'Your company\'s data is yours. We never share it, never sell it, and you can export everything at any time in standard formats.',
                },
                {
                  title: 'Real support, real people',
                  desc: 'When you have a problem, you talk to a human being who knows cabinet shops — not a support bot or a tier-1 script reader.',
                },
              ].map(v => (
                <div key={v.title} className="bg-white rounded-xl border border-gray-200 p-6">
                  <h3 className="font-semibold text-gray-900 mb-2">{v.title}</h3>
                  <p className="text-sm text-gray-500 leading-relaxed">{v.desc}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* CTA */}
        <section className="py-20">
          <div className="max-w-3xl mx-auto px-6 lg:px-8 text-center">
            <h2 className="text-3xl font-bold text-gray-900 mb-4">Ready to see it for yourself?</h2>
            <p className="text-gray-500 mb-8 text-lg">Start your free 14-day trial and discover why cabinet shops are making the switch.</p>
            <Link
              to="/get-started"
              className="inline-flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white font-semibold px-8 py-4 rounded-xl transition-colors text-base shadow-lg"
            >
              Start Free Trial <ArrowRight size={18} />
            </Link>
          </div>
        </section>
      </div>
    </MarketingLayout>
  );
}
