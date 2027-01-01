import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';

const SpotlightLayout = ({
    badge,
    headline,
    description,
    features,
    mockup,
    cta,
    reverse = false,
    id,
    surfaceClass = 'bg-navy-950'
}) => {
    return (
        <section id={id} className={`jtg-below-fold py-14 sm:py-18 lg:py-24 ${surfaceClass} overflow-hidden border-t border-white/10`}>
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                <div className={`flex flex-col ${reverse ? 'lg:flex-row-reverse' : 'lg:flex-row'} items-center gap-10 lg:gap-16`}>
                    {/* Content Side */}
                    <div className="flex-1 text-left w-full">
                        <h2 className="text-3xl sm:text-4xl lg:text-5xl font-black text-white mb-3 leading-tight uppercase text-balance">
                            {headline}
                        </h2>
                        <p className="text-emerald-bright font-bold tracking-wide text-xs sm:text-sm mb-5 uppercase">
                            {badge}
                        </p>
                        <p className="text-slate-300 text-base sm:text-lg mb-7 leading-relaxed text-pretty max-w-2xl">
                            {description}
                        </p>
                        <ul className="space-y-3.5">
                            {features.map((feature, index) => (
                                <li key={index} className="flex items-center gap-3">
                                    <div className="h-6 w-6 rounded-full bg-emerald/15 border border-emerald/30 flex items-center justify-center flex-shrink-0">
                                        {React.cloneElement(feature.icon, { size: 14, className: "text-emerald-bright", "aria-hidden": "true" })}
                                    </div>
                                    <span className="text-slate-200 text-sm sm:text-base font-medium">{feature.text}</span>
                                </li>
                            ))}
                        </ul>

                        {cta && (
                            <div className="mt-8">
                                {cta.to ? (
                                    <Link
                                        to={cta.to}
                                        className="jtg-press jtg-row min-h-[44px] inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-emerald hover:bg-emerald-bright text-navy-950 font-bold text-sm"
                                    >
                                        <span>{cta.label}</span>
                                        <ArrowRight size={16} className="jtg-row-arrow" aria-hidden="true" />
                                    </Link>
                                ) : (
                                    <a
                                        href={cta.href}
                                        onClick={cta.onClick}
                                        className={`jtg-press jtg-row min-h-[44px] inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl font-bold text-sm ${
                                            cta.primary
                                                ? 'bg-emerald hover:bg-emerald-bright text-navy-950'
                                                : 'bg-white/10 hover:bg-emerald hover:text-navy-950 border border-white/15 hover:border-emerald text-white'
                                        }`}
                                    >
                                        <span>{cta.label}</span>
                                        <ArrowRight size={16} className="jtg-row-arrow" aria-hidden="true" />
                                    </a>
                                )}
                            </div>
                        )}
                    </div>

                    {/* Mockup Side */}
                    <div className="flex-1 w-full max-w-2xl">
                        <div className="bg-navy-900 rounded-2xl border border-white/15 overflow-hidden shadow-2xl">
                            {mockup}
                        </div>
                    </div>
                </div>
            </div>
        </section>
    );
};

export default SpotlightLayout;
