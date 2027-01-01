import React from 'react';
import { Link } from 'react-router-dom';
import { Gamepad2, Mail, ArrowRight } from 'lucide-react';
import logo from '../assets/logo.png';
import { useAuth } from '../context/AuthContext';
import { buildSubsidiaryUrl } from '../utils/subsidiarySync';

const THEMES_URL = 'https://themes.johnadtradersgroup.name.ng/';

const Footer = () => {
    const { user, userData } = useAuth();
    const activeUsername = userData?.username || user?.displayName?.replace(/[^a-zA-Z0-9_]/g, '').toLowerCase() || '';
    const themesHref = user ? buildSubsidiaryUrl(THEMES_URL, activeUsername) : THEMES_URL;

    return (
        <footer id="contact" className="jtg-below-fold bg-navy-950 border-t border-white/10 pt-14 pb-24 sm:pb-12">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                {/* Closing Action Band */}
                <div className="pb-12 mb-10 border-b border-white/10 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
                    <div>
                        <h2 className="text-2xl sm:text-4xl font-black text-white uppercase tracking-tight text-balance">
                            Stop gambling, start scaling.
                        </h2>
                        <p className="mt-2 text-sm sm:text-base text-slate-300 max-w-xl text-pretty">
                            Create one JTG account for your lot sizing, trade journals, and trading desk themes.
                        </p>
                    </div>
                    <div className="flex flex-col sm:flex-row gap-3 shrink-0">
                        <Link
                            to="/auth"
                            className="jtg-press jtg-row min-h-[44px] px-6 py-3 rounded-xl bg-emerald hover:bg-emerald-bright text-navy-950 font-bold text-sm inline-flex items-center justify-center gap-2"
                        >
                            <span>Create Free Account</span>
                            <ArrowRight size={16} className="jtg-row-arrow" aria-hidden="true" />
                        </Link>
                        <a
                            href={themesHref}
                            className="jtg-press min-h-[44px] px-6 py-3 rounded-xl bg-navy-900 hover:bg-navy-800 border border-white/15 text-white font-bold text-sm inline-flex items-center justify-center gap-2"
                        >
                            <span>Open JTG Themes</span>
                        </a>
                    </div>
                </div>

                {/* Brand & Contact Row */}
                <div className="flex flex-col md:flex-row justify-between items-center gap-6">
                    <div className="flex items-center gap-3">
                        <img src={logo} alt="JTG Logo" className="h-8 w-auto" />
                        <span className="text-lg sm:text-xl font-bold tracking-tight text-white uppercase">
                            Johnad Traders Group
                        </span>
                    </div>

                    <div className="flex flex-wrap items-center justify-center gap-3 sm:gap-6">
                        <a
                            href="https://discord.gg/Zd6nzv9AJy"
                            target="_blank"
                            rel="noopener noreferrer"
                            className="jtg-press min-h-[44px] px-3 text-slate-300 hover:text-emerald-bright inline-flex items-center gap-2 font-bold text-xs uppercase"
                        >
                            <Gamepad2 size={18} className="text-emerald" aria-hidden="true" />
                            <span>Discord</span>
                        </a>

                        <a
                            href="mailto:nwabuezejohnad11@gmail.com"
                            className="jtg-press min-h-[44px] px-3 text-slate-300 hover:text-emerald-bright inline-flex items-center gap-2 font-bold text-xs uppercase"
                        >
                            <Mail size={18} className="text-emerald" aria-hidden="true" />
                            <span>Support Email</span>
                        </a>
                    </div>
                </div>

                <div className="mt-10 pt-8 border-t border-white/10 text-center space-y-3">
                    <div className="flex flex-wrap items-center justify-center gap-6">
                        <Link
                            to="/privacy"
                            className="inline-flex items-center min-h-[44px] text-xs font-medium text-slate-300 hover:text-white transition-colors"
                        >
                            Privacy Policy
                        </Link>
                        <Link
                            to="/terms"
                            className="inline-flex items-center min-h-[44px] text-xs font-medium text-slate-300 hover:text-white transition-colors"
                        >
                            Terms of Service
                        </Link>
                    </div>
                    <p className="text-slate-300 text-xs tracking-wide font-medium">
                        &copy; {new Date().getFullYear()} Johnad Traders Group. All rights reserved.
                    </p>
                    <p className="text-slate-400 text-xs leading-relaxed max-w-2xl mx-auto">
                        Trading financial markets involves substantial risk of loss. JTG provides software tools and educational content only&mdash;nothing on this site is financial, investment, or tax advice.
                    </p>
                </div>
            </div>
        </footer>
    );
};

export default Footer;
