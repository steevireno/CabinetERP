import { useState } from 'react';
import { Mail, Phone, Clock, CheckCircle2 } from 'lucide-react';
import { MarketingLayout } from './MarketingLayout';

export function ContactPage() {
  const [form, setForm] = useState({ name: '', email: '', company: '', message: '' });
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitted(true);
  };

  return (
    <MarketingLayout>
      <div className="bg-white">
        {/* Hero */}
        <section className="bg-gradient-to-b from-gray-950 to-gray-900 text-white pt-32 pb-20">
          <div className="max-w-4xl mx-auto px-6 lg:px-8 text-center">
            <p className="text-xs font-semibold text-blue-400 uppercase tracking-widest mb-3">Get in touch</p>
            <h1 className="text-5xl font-bold mb-4 tracking-tight">We'd love to hear from you</h1>
            <p className="text-gray-300 text-xl leading-relaxed max-w-2xl mx-auto">
              Have a question about pricing, features, or getting started? Our team is here to help.
            </p>
          </div>
        </section>

        <section className="py-20">
          <div className="max-w-5xl mx-auto px-6 lg:px-8">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-12">
              {/* Contact Info */}
              <div>
                <h2 className="text-2xl font-bold text-gray-900 mb-6">Contact information</h2>
                <div className="space-y-6 mb-10">
                  {[
                    { icon: Mail, label: 'Email', value: 'hello@cabineterp.com', sub: 'We reply within 1 business day' },
                    { icon: Phone, label: 'Phone', value: '+1 (800) 000-0000', sub: 'Mon–Fri, 9am–5pm ET' },
                    { icon: Clock, label: 'Support hours', value: 'Monday – Friday', sub: '9:00 AM – 5:00 PM Eastern' },
                  ].map(item => (
                    <div key={item.label} className="flex items-start gap-4">
                      <div className="w-10 h-10 bg-blue-50 rounded-xl flex items-center justify-center flex-shrink-0">
                        <item.icon size={18} className="text-blue-600" />
                      </div>
                      <div>
                        <p className="text-xs text-gray-500 uppercase tracking-wider font-semibold mb-0.5">{item.label}</p>
                        <p className="text-gray-900 font-medium">{item.value}</p>
                        <p className="text-sm text-gray-500">{item.sub}</p>
                      </div>
                    </div>
                  ))}
                </div>

                <div className="bg-blue-50 rounded-xl border border-blue-100 p-6">
                  <h3 className="font-semibold text-gray-900 mb-2">Thinking about enterprise?</h3>
                  <p className="text-sm text-gray-600 leading-relaxed">
                    If you have more than 25 users, need a custom contract, or want a dedicated onboarding session, reach out directly and we'll set up a call.
                  </p>
                </div>
              </div>

              {/* Form */}
              <div>
                {submitted ? (
                  <div className="flex flex-col items-center justify-center h-full py-12 text-center">
                    <div className="w-16 h-16 bg-emerald-100 rounded-full flex items-center justify-center mb-5">
                      <CheckCircle2 size={32} className="text-emerald-600" />
                    </div>
                    <h3 className="text-xl font-bold text-gray-900 mb-2">Message received!</h3>
                    <p className="text-gray-500 leading-relaxed max-w-xs">
                      We'll get back to you at <strong>{form.email}</strong> within one business day.
                    </p>
                  </div>
                ) : (
                  <form onSubmit={handleSubmit} className="space-y-5">
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">Your Name *</label>
                        <input
                          type="text"
                          required
                          value={form.name}
                          onChange={e => setForm(f => ({ ...f, name: e.target.value }))}
                          className="w-full border border-gray-200 rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">Company</label>
                        <input
                          type="text"
                          value={form.company}
                          onChange={e => setForm(f => ({ ...f, company: e.target.value }))}
                          className="w-full border border-gray-200 rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                        />
                      </div>
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Email Address *</label>
                      <input
                        type="email"
                        required
                        value={form.email}
                        onChange={e => setForm(f => ({ ...f, email: e.target.value }))}
                        className="w-full border border-gray-200 rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Message *</label>
                      <textarea
                        required
                        rows={6}
                        value={form.message}
                        onChange={e => setForm(f => ({ ...f, message: e.target.value }))}
                        placeholder="Tell us about your shop, how many users you need, or any questions you have..."
                        className="w-full border border-gray-200 rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none"
                      />
                    </div>
                    <button
                      type="submit"
                      className="w-full bg-blue-600 text-white font-semibold py-3 rounded-xl hover:bg-blue-700 transition-colors shadow-sm"
                    >
                      Send Message
                    </button>
                  </form>
                )}
              </div>
            </div>
          </div>
        </section>
      </div>
    </MarketingLayout>
  );
}
