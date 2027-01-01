import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, Shield, FileText } from 'lucide-react';
import logo from '../assets/logo.png';

const EFFECTIVE_DATE = 'January 1, 2027';
const SUPPORT_EMAIL = 'nwabuezejohnad11@gmail.com';

const LegalPage = ({ type = 'privacy' }) => {
  const isPrivacy = type === 'privacy';

  return (
    <div className="min-h-screen bg-navy-950 text-white selection:bg-emerald/30 pb-28">
      <header className="sticky top-0 z-40 bg-navy-950/90 backdrop-blur-md border-b border-white/10">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 min-h-[4.5rem] flex items-center justify-between gap-4">
          <Link to="/" className="jtg-press flex items-center gap-2.5 group">
            <img src={logo} alt="JTG Logo" className="h-9 w-auto" />
            <span className="text-base sm:text-lg font-black uppercase tracking-tight text-white group-hover:text-emerald-bright transition-colors">
              Johnad Traders Group
            </span>
          </Link>

          <Link
            to="/"
            className="jtg-press min-h-[44px] px-3.5 py-2 rounded-xl bg-white/5 hover:bg-white/10 border border-white/15 text-xs font-bold text-slate-200 hover:text-white inline-flex items-center gap-1.5"
          >
            <ArrowLeft size={15} aria-hidden="true" />
            <span>Back to Home</span>
          </Link>
        </div>
      </header>

      <main className="max-w-2xl mx-auto px-4 sm:px-6 pt-12 sm:pt-16">
        <div className="flex items-center gap-3 mb-3">
          <div className="p-2.5 rounded-xl bg-emerald/15 border border-emerald/30 text-emerald-bright shrink-0">
            {isPrivacy ? <Shield size={20} aria-hidden="true" /> : <FileText size={20} aria-hidden="true" />}
          </div>
          <h1 className="text-3xl sm:text-5xl font-black uppercase tracking-tight text-white">
            {isPrivacy ? 'Privacy Policy' : 'Terms of Service'}
          </h1>
        </div>
        <p className="text-xs font-mono text-emerald-bright mb-4">
          Effective {EFFECTIVE_DATE}
        </p>
        <p className="text-slate-300 text-sm sm:text-base leading-relaxed pb-8 border-b border-white/10 text-pretty">
          {isPrivacy
            ? 'How Johnad Traders Group (JTG) collects, uses, stores, and protects your account information across the JTG Ecosystem.'
            : 'Rules, risk disclosures, and software terms governing your use of Johnad Traders Group websites, tools, and digital products.'}
        </p>

        {isPrivacy ? (
          <div className="mt-8 max-w-[62ch] space-y-8 text-slate-300 text-sm sm:text-base leading-relaxed text-pretty">
            <section className="space-y-2.5">
              <h2 className="text-lg sm:text-xl font-bold text-white">1. Information We Collect</h2>
              <p>
                When you create an account or sign in with Google or email, we collect your email address, display name, profile photo URL (if provided by Google), and your chosen <span className="font-mono text-white">@username</span>. If you update your profile on the Dashboard, we also save the trading style, primary asset preference, and bio you enter.
              </p>
              <p>
                If you contact support through email or Discord, we receive the message and contact details you choose to share.
              </p>
            </section>

            <section className="space-y-2.5">
              <h2 className="text-lg sm:text-xl font-bold text-white">2. How We Use &amp; Store Your Data</h2>
              <p>
                We use your account data solely to authenticate your session, reserve your unique JTG handle, synchronize your profile across JTG tools (such as JTG Journal and JTG Themes), and respond to support requests. We do not sell, rent, or trade your personal information to third parties.
              </p>
              <p>
                Authentication and account records are processed through Google Firebase Authentication and Cloud Firestore. Your browser also stores session timestamps and non-sensitive profile preferences in local storage, plus a <span className="font-mono text-white">jtg_username</span> cookie across <span className="font-mono text-white">*.johnadtradersgroup.name.ng</span> for 24 hours so linked tools recognize your handle.
              </p>
            </section>

            <section className="space-y-2.5">
              <h2 className="text-lg sm:text-xl font-bold text-white">3. Your Rights &amp; Account Deletion</h2>
              <p>
                You can update your profile details or permanently delete your JTG account at any time from <strong className="text-white">Dashboard &rarr; Edit Profile &rarr; Delete Account</strong>. Deleting your account removes your Firebase login, profile record, and reserved handle.
              </p>
              <p>
                To request data access, correction, or manual deletion, email{' '}
                <a href={`mailto:${SUPPORT_EMAIL}`} className="text-emerald-bright hover:underline font-medium">
                  {SUPPORT_EMAIL}
                </a>.
              </p>
            </section>
          </div>
        ) : (
          <div className="mt-8 max-w-[62ch] space-y-8 text-slate-300 text-sm sm:text-base leading-relaxed text-pretty">
            <section className="space-y-2.5">
              <h2 className="text-lg sm:text-xl font-bold text-white">1. Software &amp; Educational Purpose Only</h2>
              <p>
                Johnad Traders Group provides trading software utilities (including JTG Journal), digital workspace themes (JTG Themes), and educational content. <strong className="text-white">Nothing on this website or inside any JTG tool constitutes financial, investment, brokerage, legal, or tax advice</strong>, nor a solicitation or recommendation to buy or sell any financial instrument.
              </p>
            </section>

            <section className="space-y-2.5">
              <h2 className="text-lg sm:text-xl font-bold text-white">2. Risk Disclosure &amp; Illustrative Samples</h2>
              <p>
                Trading forex, indices, commodities, equities, and digital assets involves substantial risk of loss and is not suitable for every person. You are solely responsible for your trading decisions, lot sizes, and risk limits.
              </p>
              <p>
                Any sample trade logs, win rates, profit factors, or drawdown metrics displayed in product previews are strictly illustrative examples and do not represent actual trading performance or guarantee future results.
              </p>
            </section>

            <section className="space-y-2.5">
              <h2 className="text-lg sm:text-xl font-bold text-white">3. Accounts &amp; Digital Licenses</h2>
              <p>
                You are responsible for keeping your account credentials secure. Digital wallpapers, themes, and software assets offered through JTG Themes are licensed for personal, non-commercial use on your own devices unless stated otherwise; redistribution or resale is prohibited.
              </p>
            </section>

            <section className="space-y-2.5">
              <h2 className="text-lg sm:text-xl font-bold text-white">4. Service Availability &amp; Liability</h2>
              <p>
                JTG tools are provided on an &ldquo;as is&rdquo; and &ldquo;as available&rdquo; basis without warranties of uninterrupted availability or specific trading outcomes. To the fullest extent permitted by law, Johnad Traders Group is not liable for trading losses, lost profits, or indirect damages arising from use of the platform.
              </p>
              <p>
                Questions regarding these terms can be sent to{' '}
                <a href={`mailto:${SUPPORT_EMAIL}`} className="text-emerald-bright hover:underline font-medium">
                  {SUPPORT_EMAIL}
                </a>.
              </p>
            </section>
          </div>
        )}

        <div className="mt-12 pt-6 border-t border-white/10 flex flex-wrap items-center justify-between gap-4 text-xs text-slate-400">
          <span>&copy; {new Date().getFullYear()} Johnad Traders Group</span>
          <div className="flex items-center gap-4">
            <Link to="/privacy" className={`hover:text-white ${isPrivacy ? 'text-emerald-bright font-bold' : ''}`}>
              Privacy Policy
            </Link>
            <Link to="/terms" className={`hover:text-white ${!isPrivacy ? 'text-emerald-bright font-bold' : ''}`}>
              Terms of Service
            </Link>
          </div>
        </div>
      </main>
    </div>
  );
};

export default LegalPage;
