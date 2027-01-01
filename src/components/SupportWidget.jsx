import React, { useState } from 'react';
import {
  X,
  Send,
  Gamepad2,
  Mail,
  ExternalLink,
  ShieldCheck,
  CheckCircle2,
  Sparkles,
  Headphones,
  Copy,
  Check
} from 'lucide-react';
import AccessibleModal from './AccessibleModal';
import { useAuth } from '../context/AuthContext';

const SUPPORT_EMAIL = 'nwabuezejohnad11@gmail.com';

const SupportWidget = () => {
  const { user, userData } = useAuth();
  const [isOpen, setIsOpen] = useState(false);
  const [messageSent, setMessageSent] = useState(false);
  const [copied, setCopied] = useState(false);
  const [formData, setFormData] = useState({ name: '', email: '', message: '' });

  const handleOpen = () => {
    if (user) {
      setFormData((prev) => ({
        name: prev.name || userData?.username || user.displayName || '',
        email: prev.email || user.email || '',
        message: prev.message
      }));
    }
    setIsOpen(true);
  };

  const contactMethods = [
    {
      name: 'Discord Community',
      label: 'Chat with other traders and get help',
      icon: <Gamepad2 size={20} className="text-emerald" aria-hidden="true" />,
      link: 'https://discord.gg/Zd6nzv9AJy',
      badge: 'DISCORD',
      badgeColor: 'bg-emerald/15 text-emerald-bright border-emerald/30'
    },
    {
      name: 'Email Support',
      label: SUPPORT_EMAIL,
      icon: <Mail size={20} className="text-emerald" aria-hidden="true" />,
      link: `mailto:${SUPPORT_EMAIL}?subject=JTG%20Support%20Inquiry`,
      badge: 'EMAIL',
      badgeColor: 'bg-sky-500/15 text-sky-300 border-sky-400/30'
    }
  ];

  const handleQuickSubmit = (e) => {
    e.preventDefault();
    if (!formData.message.trim()) return;
    const subject = encodeURIComponent(`JTG Support Message from ${formData.name || formData.email || 'Visitor'}`);
    const body = encodeURIComponent(
      `Name: ${formData.name || 'Not provided'}\nEmail: ${formData.email}\n\nMessage:\n${formData.message}`
    );
    window.location.href = `mailto:${SUPPORT_EMAIL}?subject=${subject}&body=${body}`;
    setMessageSent(true);
    setCopied(false);
  };

  const handleCopyFallback = async () => {
    const formatted = `To: ${SUPPORT_EMAIL}\nName: ${formData.name || 'Not provided'}\nEmail: ${formData.email}\n\n${formData.message}`;
    try {
      await navigator.clipboard.writeText(formatted);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      setCopied(false);
    }
  };

  const handleClose = () => {
    setIsOpen(false);
    setMessageSent(false);
    setCopied(false);
  };

  return (
    <>
      {/* Floating Support Trigger respecting safe-area bottom inset */}
      <div
        className="fixed right-4 sm:right-6 z-40"
        style={{ bottom: 'max(1rem, env(safe-area-inset-bottom))' }}
      >
        <button
          type="button"
          onClick={handleOpen}
          aria-label="Open JTG Support"
          aria-haspopup="dialog"
          aria-expanded={isOpen}
          className="jtg-press min-h-[44px] min-w-[44px] flex items-center justify-center gap-2 px-3.5 sm:px-4 py-2.5 rounded-full bg-navy-900 border border-emerald/60 hover:border-emerald text-white shadow-xl cursor-pointer"
        >
          <span className="h-2.5 w-2.5 rounded-full bg-emerald shrink-0" aria-hidden="true" />
          <Headphones size={18} className="text-emerald shrink-0" aria-hidden="true" />
          <span className="hidden sm:inline text-xs font-bold tracking-wide text-slate-100">
            Support
          </span>
        </button>
      </div>

      {/* Accessible Support Modal */}
      <AccessibleModal
        isOpen={isOpen}
        onClose={handleClose}
        labelledBy="support-modal-title"
        describedBy="support-modal-desc"
        maxWidthClass="max-w-md"
      >
        {/* Modal Header */}
        <div className="flex items-start justify-between gap-3 pb-4 border-b border-white/10 mb-5">
          <div>
            <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-emerald/15 border border-emerald/30 text-emerald-bright text-xs font-bold uppercase tracking-wider mb-2">
              <ShieldCheck size={13} aria-hidden="true" />
              <span>Help &amp; Support</span>
            </div>
            <h2 id="support-modal-title" className="text-2xl font-black uppercase text-white tracking-tight">
              Contact Us
            </h2>
            <p id="support-modal-desc" className="text-xs text-slate-300 mt-1">
              Reach our team on Discord or send us an email.
            </p>
          </div>

          <button
            type="button"
            onClick={handleClose}
            aria-label="Close support dialog"
            className="min-w-[44px] min-h-[44px] text-slate-300 hover:text-white rounded-xl bg-white/5 hover:bg-white/10 transition-colors cursor-pointer flex items-center justify-center shrink-0"
          >
            <X size={18} aria-hidden="true" />
          </button>
        </div>

        {/* Discord & Email Channels */}
        <div className="space-y-3 mb-5">
          {contactMethods.map((method, idx) => (
            <a
              key={idx}
              href={method.link}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center justify-between gap-3 p-3.5 rounded-2xl bg-navy-950 border border-white/10 hover:border-emerald/50 transition-colors group"
            >
              <div className="flex items-center gap-3 min-w-0">
                <div className="p-2.5 rounded-xl bg-white/5 border border-white/10 shrink-0">
                  {method.icon}
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <h3 className="text-sm font-bold text-white group-hover:text-emerald-bright transition-colors">
                      {method.name}
                    </h3>
                    <span className={`text-xs font-bold font-mono px-2 py-0.5 rounded-full border ${method.badgeColor}`}>
                      {method.badge}
                    </span>
                  </div>
                  <p className="text-xs text-slate-300 mt-0.5 font-mono truncate">
                    {method.label}
                  </p>
                </div>
              </div>

              <ExternalLink size={16} className="text-slate-400 group-hover:text-emerald-bright shrink-0" aria-hidden="true" />
            </a>
          ))}
        </div>

        {/* Quick Message Box */}
        <div className="pt-5 border-t border-white/10">
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-200 mb-3 flex items-center gap-2">
            <Sparkles size={14} className="text-emerald" aria-hidden="true" />
            <span>Send a Message</span>
          </h3>

          {messageSent ? (
            <div className="space-y-3">
              <div role="status" className="p-4 rounded-xl bg-emerald/15 border border-emerald/30 text-slate-100 text-xs space-y-2">
                <div className="flex items-start gap-2.5 text-emerald-bright font-semibold">
                  <CheckCircle2 size={18} className="shrink-0 mt-0.5" aria-hidden="true" />
                  <span>Your email app was triggered. If nothing opened on this device, copy your message below and email {SUPPORT_EMAIL}.</span>
                </div>
              </div>

              <div className="flex flex-col sm:flex-row gap-2.5">
                <button
                  type="button"
                  onClick={handleCopyFallback}
                  className="flex-1 min-h-[44px] px-3 py-2.5 rounded-xl bg-white/10 hover:bg-white/15 border border-white/15 text-xs font-bold text-white flex items-center justify-center gap-2 cursor-pointer transition-colors"
                >
                  {copied ? <Check size={14} className="text-emerald-bright" aria-hidden="true" /> : <Copy size={14} aria-hidden="true" />}
                  <span>{copied ? 'Copied to Clipboard' : 'Copy Email & Message'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setMessageSent(false)}
                  className="min-h-[44px] px-4 py-2.5 rounded-xl bg-white/5 hover:bg-white/10 text-xs font-semibold text-slate-300 hover:text-white cursor-pointer transition-colors"
                >
                  Edit
                </button>
                <button
                  type="button"
                  onClick={handleClose}
                  className="min-h-[44px] px-4 py-2.5 rounded-xl bg-emerald hover:bg-emerald-bright text-navy-950 text-xs font-bold cursor-pointer transition-colors"
                >
                  Done
                </button>
              </div>
            </div>
          ) : (
            <form onSubmit={handleQuickSubmit} className="space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label htmlFor="support-name" className="block text-xs font-semibold text-slate-200 mb-1">
                    Your Name
                  </label>
                  <input
                    id="support-name"
                    type="text"
                    autoComplete="name"
                    placeholder="Alex"
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    className="w-full min-h-[44px] px-3.5 py-2.5 bg-navy-950 border border-white/15 rounded-xl text-base sm:text-xs text-white placeholder-slate-400 focus:outline-none focus:border-emerald font-medium"
                  />
                </div>
                <div>
                  <label htmlFor="support-email" className="block text-xs font-semibold text-slate-200 mb-1">
                    Your Email
                  </label>
                  <input
                    id="support-email"
                    type="email"
                    required
                    autoComplete="email"
                    placeholder="you@domain.com"
                    value={formData.email}
                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                    className="w-full min-h-[44px] px-3.5 py-2.5 bg-navy-950 border border-white/15 rounded-xl text-base sm:text-xs text-white placeholder-slate-400 focus:outline-none focus:border-emerald font-medium"
                  />
                </div>
              </div>
              <div>
                <label htmlFor="support-message" className="block text-xs font-semibold text-slate-200 mb-1">
                  Message
                </label>
                <textarea
                  id="support-message"
                  required
                  rows={3}
                  placeholder="How can we help?"
                  value={formData.message}
                  onChange={(e) => setFormData({ ...formData, message: e.target.value })}
                  className="w-full px-3.5 py-2.5 bg-navy-950 border border-white/15 rounded-xl text-base sm:text-xs text-white placeholder-slate-400 focus:outline-none focus:border-emerald resize-none font-medium"
                />
              </div>
              <button
                type="submit"
                className="w-full min-h-[44px] py-2.5 bg-emerald hover:bg-emerald-bright text-navy-950 font-bold text-xs rounded-xl flex items-center justify-center gap-2 transition-colors cursor-pointer"
              >
                <Send size={14} aria-hidden="true" />
                <span>Send Message</span>
              </button>
            </form>
          )}
        </div>
      </AccessibleModal>
    </>
  );
};

export default SupportWidget;
