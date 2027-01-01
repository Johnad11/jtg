import React, { useState } from 'react';
import { PlayCircle, BookOpen, BarChart3, Lock } from 'lucide-react';

const MODULES = [
    {
        id: 'mod-1',
        title: 'Reading Market Direction & Liquidity',
        meta: '24 mins • Playbook',
        summary: 'Identify higher-timeframe liquidity sweeps and clean session structure before entering during London or New York.',
        locked: false
    },
    {
        id: 'mod-2',
        title: 'Risk & Sizing Under Drawdown',
        meta: '18 mins • Risk Rules',
        summary: 'Scale down automatically after consecutive losses so funded challenges survive choppy weeks.',
        locked: false
    },
    {
        id: 'mod-3',
        title: 'Scaling Up After Payouts',
        meta: 'Upcoming Release',
        summary: 'Step lot exposure up methodically only after repeatable execution across two payout cycles.',
        locked: true
    }
];

const EducationSpotlight = () => {
    const [selectedIdx, setSelectedIdx] = useState(0);
    const active = MODULES[selectedIdx];

    return (
        <section id="education" className="jtg-below-fold py-16 sm:py-20 lg:py-24 bg-navy-900/40 border-t border-white/10">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                {/* Curriculum Header */}
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start">
                    <div className="lg:col-span-5">
                        <h2 className="text-3xl sm:text-4xl lg:text-5xl font-black text-white mb-3 leading-tight uppercase text-balance">
                            Data over guesswork.
                        </h2>
                        <p className="text-amber-300 font-bold tracking-wide text-xs sm:text-sm mb-5 uppercase">
                            Education (Coming Soon)
                        </p>
                        <p className="text-slate-300 text-base sm:text-lg leading-relaxed mb-7 text-pretty">
                            Clear lessons on how price moves, how to manage your emotions, and how to follow a trading plan. No hype, just practical material you can apply.
                        </p>
                        <ul className="space-y-3 text-sm sm:text-base text-slate-200 font-medium">
                            <li className="flex items-center gap-3">
                                <BookOpen size={16} className="text-emerald-bright shrink-0" aria-hidden="true" />
                                <span>Step-by-step trading playbooks</span>
                            </li>
                            <li className="flex items-center gap-3">
                                <PlayCircle size={16} className="text-emerald-bright shrink-0" aria-hidden="true" />
                                <span>Honest guides on trading psychology</span>
                            </li>
                            <li className="flex items-center gap-3">
                                <BarChart3 size={16} className="text-emerald-bright shrink-0" aria-hidden="true" />
                                <span>Regular market breakdowns</span>
                            </li>
                        </ul>
                    </div>

                    {/* Interactive Indexed Curriculum List */}
                    <div className="lg:col-span-7">
                        <div className="border-t border-b border-white/15 divide-y divide-white/10">
                            {MODULES.map((mod, idx) => {
                                const isSelected = selectedIdx === idx;
                                return (
                                    <button
                                        key={mod.id}
                                        type="button"
                                        onClick={() => setSelectedIdx(idx)}
                                        aria-pressed={isSelected}
                                        className={`jtg-press w-full py-5 px-4 text-left cursor-pointer transition-colors ${
                                            isSelected ? 'bg-navy-900/90' : 'hover:bg-white/[0.02]'
                                        }`}
                                    >
                                        <div className="flex items-center justify-between gap-4">
                                            <div className="flex items-center gap-3.5 min-w-0">
                                                <div className="h-10 w-10 rounded-xl bg-navy-950 border border-white/10 flex items-center justify-center shrink-0">
                                                    {mod.locked ? (
                                                        <Lock size={17} className="text-slate-300" aria-hidden="true" />
                                                    ) : (
                                                        <PlayCircle size={19} className="text-emerald-bright" aria-hidden="true" />
                                                    )}
                                                </div>
                                                <div className="min-w-0">
                                                    <h3 className={`text-base sm:text-lg font-bold truncate ${isSelected ? 'text-emerald-bright' : 'text-white'}`}>
                                                        {mod.title}
                                                    </h3>
                                                    <p className="text-xs font-mono text-slate-400 mt-0.5">{mod.meta}</p>
                                                </div>
                                            </div>
                                            <span className="text-xs font-mono text-slate-400 shrink-0">
                                                {isSelected ? 'Reading' : 'Preview'}
                                            </span>
                                        </div>

                                        {isSelected && (
                                            <p className="mt-3 pl-[3.375rem] text-sm text-slate-300 leading-relaxed text-pretty">
                                                {active.summary}
                                            </p>
                                        )}
                                    </button>
                                );
                            })}
                        </div>
                    </div>
                </div>
            </div>
        </section>
    );
};

export default EducationSpotlight;
