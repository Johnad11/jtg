import React from 'react';
import { useNavigate } from 'react-router-dom';
import { Calculator, GraduationCap, Palette, Shield, ArrowUpRight, Lock, Clock } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { buildSubsidiaryUrl } from '../utils/subsidiarySync';

const Ecosystem = () => {
    const { user, userData } = useAuth();
    const navigate = useNavigate();
    const activeUsername = userData?.username || user?.displayName?.replace(/[^a-zA-Z0-9_]/g, '').toLowerCase() || '';

    const products = [
        {
            title: "Journal",
            icon: (
                <div className="relative">
                    <Calculator className="text-emerald" size={24} aria-hidden="true" />
                    <Lock size={12} className="absolute -bottom-1 -right-1 text-emerald-bright bg-navy-900 rounded-full" aria-hidden="true" />
                </div>
            ),
            text: "Risk calculation, trade journals, multiple accounts, account analysis, EA auto journal, calendar, and more.",
            badge: "FREE TOOL",
            targetUrl: "https://jtgjournal.johnadtradersgroup.name.ng/",
            cta: "Open Journal",
            requiresAuth: true,
            isLive: true
        },
        {
            title: "Themes",
            icon: <Palette className="text-emerald" size={24} aria-hidden="true" />,
            text: "Forex/Crypto wallpapers, live wallpapers, finance wallpapers, motivation wallpapers, themes, and more.",
            badge: "LIVE",
            targetUrl: "https://themes.johnadtradersgroup.name.ng/",
            cta: "Open JTG Themes",
            requiresAuth: false,
            isLive: true
        },
        {
            title: "Education",
            icon: <GraduationCap className="text-amber-300" size={24} aria-hidden="true" />,
            text: "Plain, practical lessons on reading price, managing emotions, and sticking to a trading plan.",
            badge: "COMING SOON",
            targetUrl: "#",
            cta: "In Development",
            requiresAuth: false,
            isLive: false
        },
        {
            title: "Risk Guard",
            icon: <Shield className="text-amber-300" size={24} aria-hidden="true" />,
            text: "Automated drawdown alerts, daily loss limits, and software checklists to help monitor funded and challenge rules.",
            badge: "COMING SOON",
            targetUrl: "#",
            cta: "In Development",
            requiresAuth: false,
            isLive: false
        }
    ];

    const handleArmClick = (e, product) => {
        if (!product.isLive) {
            e.preventDefault();
            return;
        }
        if (product.requiresAuth && !user) {
            e.preventDefault();
            navigate('/auth?redirect=/ecosystem');
            return;
        }
        if (product.targetUrl.startsWith('http')) {
            e.preventDefault();
            const dest = user ? buildSubsidiaryUrl(product.targetUrl, activeUsername) : product.targetUrl;
            window.location.assign(dest);
        }
    };

    return (
        <section id="ecosystem" className="py-16 sm:py-20 lg:py-24 bg-navy-950">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                <div className="text-center mb-12 sm:mb-16">
                    <h2 className="text-3xl sm:text-4xl lg:text-5xl font-black text-white uppercase tracking-tight text-balance">
                        Four Tools, One Account
                    </h2>
                    <p className="mt-3 text-slate-300 text-sm sm:text-base max-w-xl mx-auto text-pretty">
                        Live trading tools and upcoming releases connected to one JTG identity.
                    </p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-6">
                    {products.map((product) => {
                        const dest = product.requiresAuth && !user
                            ? '/auth?redirect=/ecosystem'
                            : user && product.targetUrl.startsWith('http')
                            ? buildSubsidiaryUrl(product.targetUrl, activeUsername)
                            : product.targetUrl;

                        return (
                            <article key={product.title} className="jtg-card h-full">
                                <div
                                    className={`jtg-card-surface p-6 sm:p-7 rounded-2xl bg-navy-900 border flex flex-col h-full shadow-lg ${
                                        product.isLive
                                            ? 'border-white/15 hover:border-emerald/50'
                                            : 'border-white/10'
                                    }`}
                                >
                                    <div className="flex justify-between items-start gap-3 mb-6">
                                        <div className="p-3 bg-navy-950 rounded-xl border border-white/10">
                                            {product.icon}
                                        </div>
                                        <span className={`text-xs font-bold px-2.5 py-1 rounded border inline-flex items-center gap-1 whitespace-nowrap ${
                                            product.isLive
                                                ? 'bg-emerald/15 text-emerald-bright border-emerald/30'
                                                : 'bg-amber-500/15 text-amber-300 border-amber-400/30'
                                        }`}>
                                            {!product.isLive && <Clock size={12} aria-hidden="true" />}
                                            {product.badge}
                                        </span>
                                    </div>

                                    <div className="flex-grow">
                                        <h3 className="text-xl font-bold text-white mb-2">
                                            {product.title}
                                        </h3>
                                        <p className="text-slate-300 text-sm leading-relaxed mb-8 text-pretty">
                                            {product.text}
                                        </p>
                                    </div>

                                    {product.isLive ? (
                                        <a
                                            href={dest}
                                            onClick={(e) => handleArmClick(e, product)}
                                            className={`jtg-press jtg-row min-h-[44px] inline-flex items-center justify-center w-full py-3 px-4 rounded-xl text-sm font-bold gap-2 ${
                                                product.requiresAuth
                                                    ? 'bg-white/10 hover:bg-emerald hover:text-navy-950 border border-white/15 hover:border-emerald text-white'
                                                    : 'bg-emerald hover:bg-emerald-bright text-navy-950'
                                            }`}
                                        >
                                            <span>{product.cta}</span>
                                            <ArrowUpRight size={16} className="jtg-row-arrow" aria-hidden="true" />
                                        </a>
                                    ) : (
                                        <p className="min-h-[44px] flex items-center justify-center w-full py-3 px-4 rounded-xl bg-navy-950 border border-white/10 text-slate-300 text-xs font-semibold gap-2">
                                            <Clock size={14} className="text-amber-300 shrink-0" aria-hidden="true" />
                                            <span>In development</span>
                                        </p>
                                    )}
                                </div>
                            </article>
                        );
                    })}
                </div>
            </div>
        </section>
    );
};

export default Ecosystem;
