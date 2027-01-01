import React, { useState } from 'react';
import { ShieldCheck, Eye, Zap } from 'lucide-react';

const STAGES = [
    {
        id: 'phase1',
        label: 'Phase 1',
        target: '9.6%',
        goal: '10%',
        drawdown: '1.4% / 5.0%',
        drawdownScale: 0.28,
        status: 'Within Daily Limit',
        accounts: '3 Funded Profiles'
    },
    {
        id: 'phase2',
        label: 'Phase 2',
        target: '4.2%',
        goal: '5%',
        drawdown: '0.8% / 5.0%',
        drawdownScale: 0.16,
        status: 'On Track',
        accounts: '2 Evaluation Accounts'
    },
    {
        id: 'funded',
        label: 'Funded',
        target: '+6.1%',
        goal: 'Payout',
        drawdown: '2.1% / 5.0%',
        drawdownScale: 0.42,
        status: 'Payout Eligible',
        accounts: '4 Live Prop Accounts'
    }
];

const PropManagementSpotlight = () => {
    const [stageIdx, setStageIdx] = useState(0);
    const active = STAGES[stageIdx];

    const features = [
        { icon: <Eye />, text: "Round-the-clock drawdown tracking" },
        { icon: <Zap />, text: "Early alerts near daily loss limits" },
        { icon: <ShieldCheck />, text: "Keep multiple prop accounts in sync" }
    ];

    return (
        <section id="management" className="jtg-below-fold py-16 sm:py-20 lg:py-24 bg-navy-950 border-t border-white/10">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-center">
                    {/* Left: Interactive Advisory Command Ledger */}
                    <div className="lg:col-span-6 order-2 lg:order-1">
                        <div className="rounded-3xl bg-navy-900 border border-white/15 overflow-hidden shadow-2xl">
                            <div className="bg-navy-950/70 px-6 py-3.5 border-b border-white/10 flex flex-wrap items-center justify-between gap-2">
                                <h3 className="text-xs text-amber-300 font-mono tracking-wider uppercase font-bold">
                                    JTG Risk Guard &bull; Rule Monitor Preview
                                </h3>
                                <div className="flex items-center gap-1" role="group" aria-label="Account stage preview">
                                    {STAGES.map((stage, idx) => (
                                        <button
                                            key={stage.id}
                                            type="button"
                                            onClick={() => setStageIdx(idx)}
                                            aria-pressed={stageIdx === idx}
                                            className={`jtg-press px-2.5 py-1 rounded-lg text-xs font-mono font-bold cursor-pointer ${
                                                stageIdx === idx
                                                    ? 'bg-emerald text-navy-950'
                                                    : 'text-slate-300 hover:text-white bg-navy-900 border border-white/10'
                                            }`}
                                        >
                                            {stage.label}
                                        </button>
                                    ))}
                                </div>
                            </div>

                            <div className="p-6 font-mono tabular-nums space-y-5">
                                <div className="flex flex-wrap items-center justify-between gap-4 pb-5 border-b border-white/10">
                                    <div>
                                        <div className="text-xs text-slate-400 mb-1">SAMPLE PROFIT TARGET</div>
                                        <div className="text-3xl font-black text-emerald-bright">
                                            {active.target} <span className="text-slate-400 text-lg font-bold">/ {active.goal}</span>
                                        </div>
                                    </div>
                                    <span className="px-3 py-1.5 rounded-full bg-emerald/15 border border-emerald/30 text-emerald-bright text-xs font-bold">
                                        {active.status}
                                    </span>
                                </div>

                                <div className="space-y-3 pb-5 border-b border-white/10">
                                    <div className="flex justify-between items-center text-xs">
                                        <span className="text-slate-300 uppercase">Max Daily Drawdown Used</span>
                                        <span className="text-amber-300 font-bold">{active.drawdown}</span>
                                    </div>
                                    <div className="w-full h-2.5 bg-navy-950 overflow-hidden rounded-full">
                                        <div
                                            className="h-full w-full bg-emerald origin-left transition-transform duration-300 ease-out"
                                            style={{ transform: `scaleX(${active.drawdownScale})` }}
                                        />
                                    </div>
                                </div>

                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pb-4 border-b border-white/10">
                                    <div>
                                        <div className="text-xs text-slate-400 mb-1">SYNCED ACCOUNTS</div>
                                        <div className="text-sm font-bold text-white">{active.accounts}</div>
                                    </div>
                                    <div>
                                        <div className="text-xs text-amber-300 mb-1">RELEASE STATUS</div>
                                        <div className="text-sm font-bold text-white">In Development</div>
                                    </div>
                                </div>

                                <p className="text-xs text-slate-400 text-pretty">
                                    Illustrative sample figures only &mdash; not actual trading results or financial&nbsp;advice.
                                </p>
                            </div>
                        </div>
                    </div>

                    {/* Right: Editorial Copy */}
                    <div className="lg:col-span-6 order-1 lg:order-2 text-left">
                        <h2 className="text-3xl sm:text-4xl lg:text-5xl font-black text-white mb-3 leading-tight uppercase text-balance">
                            Protect your account from bad days.
                        </h2>
                        <p className="text-amber-300 font-bold tracking-wide text-xs sm:text-sm mb-5 uppercase">
                            Risk Guard &amp; Prop Rules (Coming Soon)
                        </p>
                        <p className="text-slate-300 text-base sm:text-lg mb-7 leading-relaxed text-pretty">
                            Keep automated software drawdown limits across your evaluation and funded rulesets so one rough session doesn&apos;t undo weeks of steady work.
                        </p>
                        <ul className="space-y-3.5">
                            {features.map((feature, index) => (
                                <li key={index} className="flex items-center gap-3">
                                    <div className="h-6 w-6 rounded-full bg-emerald/15 border border-emerald/30 flex items-center justify-center shrink-0">
                                        {React.cloneElement(feature.icon, { size: 14, className: "text-emerald-bright", "aria-hidden": "true" })}
                                    </div>
                                    <span className="text-slate-200 text-sm sm:text-base font-medium">{feature.text}</span>
                                </li>
                            ))}
                        </ul>
                    </div>
                </div>
            </div>
        </section>
    );
};

export default PropManagementSpotlight;
