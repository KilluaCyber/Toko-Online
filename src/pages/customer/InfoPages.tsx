import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Mail, Phone, MapPin, CheckCircle2 } from 'lucide-react';
import { useStore } from '../../context/StoreContext';
import { useToast } from '../../context/ToastContext';

export const AboutPage: React.FC = () => {
  const { settings } = useStore();
  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-10">
      <div>
        <h1 className="font-display text-3xl sm:text-4xl font-extrabold text-[#172B4D]">
          About {settings.store_name || 'UrbanMart Store'}
        </h1>
        <p className="mt-3 text-lg text-[#64748B] max-w-2xl leading-relaxed">
          {settings.store_slogan || 'Shop Smart, Live Better.'} — {settings.store_description}
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {[
          { title: 'Curated Selection', desc: 'Every SKU across electronics, apparel, home living, and sports is selected for build quality and everyday value.' },
          { title: 'Transparent Pricing', desc: 'Clear pricing, honest seasonal markdowns, and reliable stock availability verified before dispatch.' },
          { title: 'Nationwide Support', desc: 'Dedicated customer care with COD, manual bank transfer, and e-wallet payment flexibility across Indonesia.' },
        ].map((item) => (
          <div key={item.title} className="bg-white rounded-2xl border border-[#E2E8F0] p-6">
            <h2 className="font-display text-lg font-bold text-[#172B4D]">{item.title}</h2>
            <p className="mt-2 text-sm text-[#64748B] leading-relaxed">{item.desc}</p>
          </div>
        ))}
      </div>

      <div className="bg-[#172B4D] rounded-2xl p-8 sm:p-10 text-white flex flex-col sm:flex-row sm:items-center justify-between gap-6">
        <div>
          <h2 className="font-display text-2xl font-bold">Ready to explore?</h2>
          <p className="mt-1 text-sm text-white/75">Browse our latest arrivals and enjoy free shipping over Rp300.000.</p>
        </div>
        <Link to="/products" className="px-6 py-3 rounded-lg bg-[#FF6B00] text-white text-sm font-semibold hover:bg-[#E55F00] transition-colors shrink-0 text-center">
          Shop Catalog
        </Link>
      </div>
    </div>
  );
};

export const ContactPage: React.FC = () => {
  const { settings } = useStore();
  const { showToast } = useToast();
  const [sent, setSent] = useState(false);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [message, setMessage] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setSent(true);
    setName('');
    setEmail('');
    setMessage('');
    showToast('Your message has been received. Our team will respond shortly.');
  };

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
        <div className="lg:col-span-5 space-y-6">
          <div>
            <h1 className="font-display text-3xl font-extrabold text-[#172B4D]">Contact Support</h1>
            <p className="mt-2 text-sm text-[#64748B] leading-relaxed">
              Questions about an order, sizing, or payment confirmation? Reach out to our team.
            </p>
          </div>
          <div className="space-y-4 text-sm text-[#475569]">
            <div className="flex items-start gap-3">
              <MapPin className="w-5 h-5 text-[#FF6B00] shrink-0 mt-0.5" />
              <span>{settings.store_address || 'Jl. Jend. Sudirman Kav. 52-53, SCBD, Jakarta Selatan 12190'}</span>
            </div>
            <div className="flex items-center gap-3">
              <Mail className="w-5 h-5 text-[#FF6B00] shrink-0" />
              <span>{settings.store_email || 'support@urbanmart.store'}</span>
            </div>
            <div className="flex items-center gap-3">
              <Phone className="w-5 h-5 text-[#FF6B00] shrink-0" />
              <span className="tabular-nums">{settings.store_whatsapp || '+6281234567890'}</span>
            </div>
          </div>
        </div>

        <div className="lg:col-span-7 bg-white rounded-2xl border border-[#E2E8F0] p-6 sm:p-8">
          {sent ? (
            <div className="py-10 text-center space-y-3">
              <CheckCircle2 className="w-10 h-10 text-[#16A34A] mx-auto" />
              <h2 className="text-xl font-bold text-[#172B4D]">Message Sent</h2>
              <p className="text-sm text-[#64748B]">Thank you for reaching out. We typically reply within 1 business day.</p>
              <button type="button" onClick={() => setSent(false)} className="mt-2 text-sm font-semibold text-[#FF6B00] hover:underline">
                Send another message
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-[#64748B] mb-1">Full Name</label>
                <input required value={name} onChange={(e) => setName(e.target.value)} className="w-full h-10 px-3 rounded-lg border border-[#CBD5E1] text-sm" />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#64748B] mb-1">Email Address</label>
                <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} className="w-full h-10 px-3 rounded-lg border border-[#CBD5E1] text-sm" />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#64748B] mb-1">Message</label>
                <textarea required rows={5} value={message} onChange={(e) => setMessage(e.target.value)} className="w-full p-3 rounded-lg border border-[#CBD5E1] text-sm" />
              </div>
              <button type="submit" className="px-6 py-2.5 rounded-lg bg-[#172B4D] text-white text-sm font-semibold hover:bg-[#FF6B00] transition-colors">
                Send Message
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};
