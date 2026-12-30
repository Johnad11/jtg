import React from 'react';
import { useNavigate } from 'react-router-dom';
import { Calculator, GraduationCap, Palette, Shield, ArrowUpRight, Lock, Clock } from 'lucide-react';
import { motion } from 'framer-motion';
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
                    <Calculator className="text-emerald" size={24} />
                    <Lock size={12} className="absolute -bottom-1 -right-1 text-emerald bg-navy-900 rounded-full" />
                </div>
            ),
            text: "Calculate your lot size before you enter a trade, track your risk, and review your results without second-guessing.",
            badge: "FREE TOOL",
            targetUrl: "https://jtgjournal.johnadtradersgroup.name.ng/",
            cta: "Open Journal",
            isLive: true
        },
        {
            title: "Themes",
            icon: <Palette className="text-emerald" size={24} />,
            text: "Dark-mode wallpapers, lockscreens, and screen packs made for forex, crypto, stock, and DeFi traders.",
            badge: "STORE",
            targetUrl: "https://themes.johnadtradersgroup.name.ng/",
            cta: "Browse Themes",
            isLive: true
        },
        {
            title: "Education",
            icon: <GraduationCap className="text-amber-400" size={24} />,
            text: "Plain, practical lessons on reading price, managing emotions, and sticking to a trading plan.",
            badge: "COMING SOON",
            targetUrl: "#",
            cta: "Coming Soon",
            isLive: false
        },
        {
            title: "Advisory",
            icon: <Shield className="text-amber-400" size={24} />,
            text: "Drawdown checks, risk rules, and straightforward guidance to help you protect funded and personal accounts.",
            badge: "COMING SOON",
            targetUrl: "#",
            cta: "Coming Soon",
            isLive: false
        },
    ];

    const containerVariants = {
        hidden: { opacity: 0 },
        visible: {
            opacity: 1,
            transition: { staggerChildren: 0.12, delayChildren: 0.1 }
        }
    };

    const cardVariants = {
        hidden: { opacity: 0, y: 25 },
        visible: { opacity: 1, y: 0, transition: { duration: 0.5, ease: [0.22, 1, 0.36, 1] } }
    };

    const handleArmClick = (e, product) => {
        if (!product.isLive) {
            e.preventDefault();
            return;
        }

        if (!user) {
            e.preventDefault();
            // If user isn't logged in, redirect them directly to the sign up / login page
            navigate('/auth?redirect=/ecosystem');
        } else if (product.targetUrl.startsWith('http')) {
            e.preventDefault();
            window.open(buildSubsidiaryUrl(product.targetUrl, activeUsername), '_blank', 'noopener,noreferrer');
        }
    };

    return (
        <section id="ecosystem" className="py-24 bg-navy-950">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                <motion.div
                    className="text-center mb-16"
                    initial={{ opacity: 0, y: 20 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true, margin: "-60px" }}
                    transition={{ duration: 0.6 }}
                >
                    <h2 className="text-emerald font-bold tracking-widest text-sm mb-3 uppercase">
                        What We Offer
                    </h2>
                    <h3 className="text-3xl sm:text-4xl lg:text-5xl font-black text-white uppercase tracking-tight">
                        Four Tools, One Account
                    </h3>
                </motion.div>

                <motion.div
                    className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6"
                    variants={containerVariants}
                    initial="hidden"
                    whileInView="visible"
                    viewport={{ once: true, margin: "-60px" }}
                >
                    {products.map((product, index) => {
                        const destination = user
                            ? buildSubsidiaryUrl(product.targetUrl, activeUsername)
                            : '/auth?redirect=/ecosystem';
                        return (
                            <motion.div
                                key={index}
                                variants={cardVariants}
                                whileHover={product.isLive ? { y: -6, transition: { duration: 0.2 } } : { y: -2, transition: { duration: 0.2 } }}
                                className={`group relative p-8 rounded-2xl bg-navy-800/40 backdrop-blur-xl border transition-all flex flex-col h-full shadow-lg ${
                                    product.isLive
                                        ? 'border-white/5 hover:border-emerald/50'
                                        : 'border-white/5 hover:border-amber-500/30'
                                }`}
                            >
                                <div className="flex justify-between items-start mb-6">
                                    <div className={`p-3 bg-navy-900 rounded-xl border transition-all ${
                                        product.isLive
                                            ? 'border-white/5 group-hover:border-emerald/30 group-hover:shadow-[0_0_15px_rgba(27,166,87,0.2)]'
                                            : 'border-white/5 group-hover:border-amber-500/30 group-hover:shadow-[0_0_15px_rgba(245,158,11,0.15)]'
                                    }`}>
                                        {product.icon}
                                    </div>
                                    {product.badge && (
                                        <span className={`text-[10px] font-bold px-2.5 py-1 rounded border flex items-center gap-1 ${
                                            product.isLive
                                                ? 'bg-emerald/10 text-emerald border-emerald/20'
                                                : 'bg-amber-500/10 text-amber-400 border-amber-500/30'
                                        }`}>
                                            {!product.isLive && <Clock size={11} />}
                                            {product.badge}
                                        </span>
                                    )}
                                </div>

                                <div className="flex-grow">
                                    {product.isLive ? (
                                        <a
                                            href={destination}
                                            onClick={(e) => handleArmClick(e, product)}
                                            className="block group-hover:text-emerald transition-colors cursor-pointer"
                                        >
                                            <h3 className="text-xl font-bold text-white mb-2 flex items-center gap-1">
                                                <span>{product.title}</span>
                                                <ArrowUpRight size={16} className="opacity-0 group-hover:opacity-100 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-all text-emerald" />
                                            </h3>
                                        </a>
                                    ) : (
                                        <div className="block cursor-default">
                                            <h3 className="text-xl font-bold text-white mb-2 flex items-center gap-2">
                                                <span>{product.title}</span>
                                                <span className="text-[10px] font-mono uppercase px-2 py-0.5 rounded bg-amber-500/10 text-amber-400/90 border border-amber-500/20 font-semibold">
                                                    In Progress
                                                </span>
                                            </h3>
                                        </div>
                                    )}
                                    <p className="text-gray-400 text-sm leading-relaxed mb-8">
                                        {product.text}
                                    </p>
                                </div>

                                {product.isLive ? (
                                    <a
                                        href={destination}
                                        onClick={(e) => handleArmClick(e, product)}
                                        className="inline-flex items-center justify-center w-full py-3 px-4 rounded-xl bg-white/5 border border-white/10 text-white text-sm font-bold hover:bg-emerald hover:border-emerald hover:text-white transition-all duration-300 gap-2 cursor-pointer group-hover:shadow-[0_0_15px_rgba(27,166,87,0.25)]"
                                    >
                                        <span>{product.cta}</span>
                                        <ArrowUpRight size={16} />
                                    </a>
                                ) : (
                                    <div
                                        className="inline-flex items-center justify-center w-full py-3 px-4 rounded-xl bg-white/[0.03] border border-white/10 text-gray-400 text-sm font-semibold gap-2 cursor-not-allowed select-none"
                                    >
                                        <Clock size={15} className="text-amber-400" />
                                        <span>Coming Soon</span>
                                    </div>
                                )}
                            </motion.div>
                        );
                    })}
                </motion.div>
            </div>
        </section>
    );
};

export default Ecosystem;
