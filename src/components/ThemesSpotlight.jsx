import React from 'react';
import { ArrowUpRight, Monitor, Smartphone } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { buildSubsidiaryUrl } from '../utils/subsidiarySync';
import ledgerPreview from '../assets/themes/ledger-preview.jpg';
import dipsDiscountsPreview from '../assets/themes/dips-discounts-preview.jpg';
import risk1Preview from '../assets/themes/risk-1-preview.jpg';
import showUpPreview from '../assets/themes/show-up-preview.jpg';

const THEMES_URL = 'https://themes.johnadtradersgroup.name.ng/';

const ThemesSpotlight = () => {
    const { user, userData } = useAuth();
    const activeUsername = userData?.username || user?.displayName?.replace(/[^a-zA-Z0-9_]/g, '').toLowerCase() || '';
    const themesHref = user ? buildSubsidiaryUrl(THEMES_URL, activeUsername) : THEMES_URL;

    const handleThemesClick = (e) => {
        e.preventDefault();
        window.location.assign(themesHref);
    };

    const previews = [
        {
            title: 'The Ledger',
            tag: 'FINANCE WALLPAPER',
            description: "A trader's honest account ledger for tablet & iPad setups.",
            image: ledgerPreview,
            alt: 'JTG Themes preview of The Ledger wallpaper on a tablet'
        },
        {
            title: 'Dips Are Discounts',
            tag: 'FOREX / CRYPTO',
            description: 'Minimalist buy-zone chart lockscreen built for mobile desks.',
            image: dipsDiscountsPreview,
            alt: 'JTG Themes preview of Dips Are Discounts wallpaper on a phone'
        },
        {
            title: 'Risk 1% (99 Lives Left)',
            tag: 'DARK OLED',
            description: 'Capital-protection lockscreen reminding you to risk 1% per trade.',
            image: risk1Preview,
            alt: 'JTG Themes preview of Risk 1% dark wallpaper on a phone'
        },
        {
            title: 'Show Up.',
            tag: 'MOTIVATION',
            description: 'Daily consistency tracker lockscreen for disciplined sessions.',
            image: showUpPreview,
            alt: 'JTG Themes preview of Show Up motivation wallpaper on a phone'
        }
    ];

    return (
        <section id="themes" className="jtg-below-fold py-16 sm:py-20 lg:py-24 bg-navy-900/40 border-t border-white/10">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                {/* Editorial Wide Header */}
                <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-10 sm:mb-12">
                    <div className="max-w-2xl">
                        <h2 className="text-3xl sm:text-4xl lg:text-5xl font-black text-white leading-tight uppercase text-balance">
                            Wallpapers &amp; Themes for Every Desk.
                        </h2>
                        <p className="mt-4 text-slate-300 text-base sm:text-lg leading-relaxed text-pretty">
                            Forex/Crypto wallpapers, live wallpapers, finance wallpapers, motivation wallpapers, themes, and more — built for desktop, tablet, and phone.
                        </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-4 shrink-0">
                        <span className="inline-flex items-center gap-2 text-xs font-mono text-slate-300">
                            <Monitor size={15} className="text-emerald-bright" aria-hidden="true" />
                            <Smartphone size={15} className="text-emerald-bright" aria-hidden="true" />
                            <span>Desktop &bull; Tablet &bull; Phone</span>
                        </span>
                        <a
                            href={themesHref}
                            onClick={handleThemesClick}
                            className="jtg-press jtg-row min-h-[44px] inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-emerald hover:bg-emerald-bright text-navy-950 font-bold text-sm"
                        >
                            <span>Open JTG Themes</span>
                            <ArrowUpRight size={16} className="jtg-row-arrow" aria-hidden="true" />
                        </a>
                    </div>
                </div>

                {/* 4-Card Real Wallpaper Preview Gallery */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
                    {previews.map((item) => (
                        <a
                            key={item.title}
                            href={themesHref}
                            onClick={handleThemesClick}
                            className="jtg-card jtg-press jtg-row block h-full"
                        >
                            <div className="jtg-card-surface h-full rounded-2xl bg-navy-950 border border-white/15 hover:border-emerald/50 overflow-hidden flex flex-col justify-between">
                                <div className="aspect-[3/2] w-full overflow-hidden border-b border-white/10 bg-navy-900">
                                    <img
                                        src={item.image}
                                        alt={item.alt}
                                        loading="lazy"
                                        className="jtg-art-zoom w-full h-full object-cover"
                                    />
                                </div>

                                <div className="p-5 flex-1 flex flex-col justify-between gap-3">
                                    <div>
                                        <div className="flex items-center justify-between gap-2 mb-2">
                                            <span className="text-xs font-mono font-bold text-emerald-bright">
                                                {item.tag}
                                            </span>
                                            <ArrowUpRight size={15} className="jtg-row-arrow text-slate-400 shrink-0" aria-hidden="true" />
                                        </div>
                                        <h3 className="text-base font-bold text-white mb-1.5">
                                            {item.title}
                                        </h3>
                                        <p className="text-xs sm:text-sm text-slate-300 leading-relaxed text-pretty">
                                            {item.description}
                                        </p>
                                    </div>
                                </div>
                            </div>
                        </a>
                    ))}
                </div>
            </div>
        </section>
    );
};

export default ThemesSpotlight;
