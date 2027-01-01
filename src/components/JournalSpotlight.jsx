import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { BarChart3, ShieldCheck, Target, ArrowRight, Bot, Calendar } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { buildSubsidiaryUrl } from '../utils/subsidiarySync';

const PAIRS = [
    { symbol: 'XAUUSD', stopPips: 25, pipValuePerLot: 10 },
    { symbol: 'EURUSD', stopPips: 20, pipValuePerLot: 10 },
    { symbol: 'NAS100', stopPips: 50, pipValuePerLot: 1 }
];

const RISK_PRESETS = [0.5, 1.0, 2.0];

const SYNCED_ACCOUNTS = [
    { account: 'Prop Challenge #104', pair: 'XAUUSD', mode: 'EA Auto Journal', pnl: '+$1,240', r: '+2.48R', positive: true },
    { account: 'Personal Raw ECN', pair: 'EURUSD', mode: 'Calendar Log', pnl: '+$620', r: '+1.24R', positive: true },
    { account: 'Prop Funded 50K', pair: 'NAS100', mode: 'Risk Guard', pnl: '-$250', r: '-0.50R', positive: false }
];

const JournalSpotlight = () => {
    const { user, userData } = useAuth();
    const activeUsername = userData?.username || user?.displayName?.replace(/[^a-zA-Z0-9_]/g, '').toLowerCase() || '';

    const [activeTab, setActiveTab] = useState('calculator');
    const [riskPercent, setRiskPercent] = useState(1.0);
    const [pairIndex, setPairIndex] = useState(0);

    const accountBalance = 50000;
    const activePair = PAIRS[pairIndex];
    const totalRisk = (accountBalance * riskPercent) / 100;
    const lots = totalRisk / (activePair.stopPips * activePair.pipValuePerLot);

    const journalUrl = buildSubsidiaryUrl('https://jtgjournal.johnadtradersgroup.name.ng/', activeUsername);

    const features = [
        { icon: <Target />, text: 'Risk calculation & exact lot sizing before entry' },
        { icon: <ShieldCheck />, text: 'Trade journals & account analysis across multiple accounts' },
        { icon: <Bot />, text: 'EA auto journal sync and session trading calendar' }
    ];

    return (
        <section id="journal" className="jtg-below-fold py-16 sm:py-20 lg:py-24 bg-navy-950 border-t border-white/10">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-center">
                    {/* Copy Column */}
                    <div className="lg:col-span-5 text-left">
                        <h2 className="text-3xl sm:text-4xl lg:text-5xl font-black text-white mb-3 leading-tight uppercase text-balance">
                            Size every trade before you enter.
                        </h2>
                        <p className="text-emerald-bright font-bold tracking-wide text-xs sm:text-sm mb-5 uppercase">
                            JTG Journal &bull; Free Trading System
                        </p>
                        <p className="text-slate-300 text-base sm:text-lg mb-7 leading-relaxed text-pretty">
                            Run exact risk calculations, log trade journals across multiple accounts, review account analysis, sync with EA auto journal, track sessions on your calendar, and more.
                        </p>

                        <ul className="space-y-3.5 mb-8">
                            {features.map((feature, index) => (
                                <li key={index} className="flex items-center gap-3">
                                    <div className="h-6 w-6 rounded-full bg-emerald/15 border border-emerald/30 flex items-center justify-center shrink-0">
                                        {React.cloneElement(feature.icon, { size: 14, className: 'text-emerald-bright', 'aria-hidden': 'true' })}
                                    </div>
                                    <span className="text-slate-200 text-sm sm:text-base font-medium">{feature.text}</span>
                                </li>
                            ))}
                        </ul>

                        {user ? (
                            <a
                                href={journalUrl}
                                className="jtg-press jtg-row min-h-[44px] inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-emerald hover:bg-emerald-bright text-navy-950 font-bold text-sm"
                            >
                                <span>Open JTG Journal</span>
                                <ArrowRight size={16} className="jtg-row-arrow" aria-hidden="true" />
                            </a>
                        ) : (
                            <Link
                                to="/auth?redirect=/ecosystem"
                                className="jtg-press jtg-row min-h-[44px] inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-emerald hover:bg-emerald-bright text-navy-950 font-bold text-sm"
                            >
                                <span>Try JTG Journal</span>
                                <ArrowRight size={16} className="jtg-row-arrow" aria-hidden="true" />
                            </Link>
                        )}
                    </div>

                    {/* Interactive Workbench Column */}
                    <div className="lg:col-span-7">
                        <div className="bg-navy-900 rounded-3xl border border-white/15 overflow-hidden shadow-2xl">
                            {/* Workbench Mode Switcher */}
                            <div className="bg-navy-950/70 px-6 sm:px-7 py-3.5 border-b border-white/10 flex flex-wrap items-center justify-between gap-3">
                                <div className="flex flex-wrap items-center gap-1.5" role="tablist" aria-label="Journal preview views">
                                    <button
                                        type="button"
                                        role="tab"
                                        aria-selected={activeTab === 'calculator'}
                                        onClick={() => setActiveTab('calculator')}
                                        className={`jtg-press min-h-[36px] px-3 py-1.5 rounded-lg text-xs font-mono font-bold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap ${
                                            activeTab === 'calculator'
                                                ? 'bg-emerald text-navy-950'
                                                : 'text-slate-300 hover:text-white bg-navy-900 border border-white/10'
                                        }`}
                                    >
                                        <Target size={13} aria-hidden="true" />
                                        <span>Risk Calculation</span>
                                    </button>
                                    <button
                                        type="button"
                                        role="tab"
                                        aria-selected={activeTab === 'accounts'}
                                        onClick={() => setActiveTab('accounts')}
                                        className={`jtg-press min-h-[36px] px-3 py-1.5 rounded-lg text-xs font-mono font-bold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap ${
                                            activeTab === 'accounts'
                                                ? 'bg-emerald text-navy-950'
                                                : 'text-slate-300 hover:text-white bg-navy-900 border border-white/10'
                                        }`}
                                    >
                                        <Calendar size={13} aria-hidden="true" />
                                        <span>EA &amp; Multi-Account</span>
                                    </button>
                                </div>
                                <span className="text-xs font-mono text-emerald-bright font-semibold">
                                    Interactive Preview
                                </span>
                            </div>

                            {activeTab === 'calculator' ? (
                                <div className="p-6 sm:p-7 font-mono tabular-nums">
                                    <div className="grid grid-cols-1 sm:grid-cols-2 divide-y sm:divide-y-0 sm:divide-x divide-white/10 border-b border-white/10 pb-5 mb-5">
                                        <div className="pb-4 sm:pb-0 sm:pr-4">
                                            <div className="text-xs text-slate-400 mb-1">ACCOUNT BALANCE</div>
                                            <div className="text-2xl font-bold text-white">$50,000.00</div>
                                        </div>
                                        <div className="pt-4 sm:pt-0 sm:pl-6">
                                            <div className="text-xs text-slate-400 mb-1.5">RISK PERCENT</div>
                                            <div className="flex items-center gap-1.5" role="group" aria-label="Risk percentage presets">
                                                {RISK_OPTIONS_LIST(RISK_PRESETS, riskPercent, setRiskPercent)}
                                            </div>
                                        </div>
                                    </div>

                                    <div className="space-y-4">
                                        <div className="flex justify-between items-center text-sm border-b border-white/10 pb-2.5">
                                            <span className="text-slate-300">Stop Loss (Pips / Pts)</span>
                                            <span className="text-white font-bold">{activePair.stopPips.toFixed(1)}</span>
                                        </div>
                                        <div className="flex flex-wrap justify-between items-center gap-2 text-sm border-b border-white/10 pb-3">
                                            <span className="text-slate-300">Pair Selection</span>
                                            <div className="flex items-center gap-1.5" role="group" aria-label="Pair selection presets">
                                                {PAIRS.map((p, idx) => (
                                                    <button
                                                        key={p.symbol}
                                                        type="button"
                                                        onClick={() => setPairIndex(idx)}
                                                        aria-pressed={pairIndex === idx}
                                                        className={`jtg-press px-2.5 py-1 rounded-lg text-xs font-bold cursor-pointer ${
                                                            pairIndex === idx
                                                                ? 'bg-white/15 text-emerald-bright border border-emerald/40'
                                                                : 'text-slate-300 hover:text-white border border-transparent'
                                                        }`}
                                                    >
                                                        {p.symbol}
                                                    </button>
                                                ))}
                                            </div>
                                        </div>
                                        <div className="pt-3 flex flex-col items-center justify-center text-center">
                                            <div className="text-xs text-emerald-bright font-bold mb-1 tracking-wider uppercase">
                                                Position Size
                                            </div>
                                            <div className="text-3xl sm:text-4xl font-black text-white">
                                                {lots.toFixed(2)} LOTS
                                            </div>
                                            <div className="text-xs text-slate-300 mt-1.5">
                                                TOTAL RISK: ${totalRisk.toFixed(2)}
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            ) : (
                                <div className="p-6 sm:p-7 font-mono tabular-nums space-y-5">
                                    <div className="grid grid-cols-3 divide-x divide-white/10 pb-5 border-b border-white/10 text-center sm:text-left">
                                        <div className="pr-3">
                                            <div className="text-xs text-slate-400">WIN RATE</div>
                                            <div className="text-xl sm:text-2xl font-black text-white mt-0.5">64.2%</div>
                                        </div>
                                        <div className="px-3">
                                            <div className="text-xs text-slate-400">PROFIT FACTOR</div>
                                            <div className="text-xl sm:text-2xl font-black text-emerald-bright mt-0.5">2.31</div>
                                        </div>
                                        <div className="pl-3">
                                            <div className="text-xs text-slate-400">ACCOUNTS</div>
                                            <div className="text-xl sm:text-2xl font-black text-white mt-0.5">3 Synced</div>
                                        </div>
                                    </div>

                                    <div className="divide-y divide-white/10">
                                        {SYNCED_ACCOUNTS.map((entry) => (
                                            <div key={entry.account} className="py-3 flex items-center justify-between gap-3 text-xs sm:text-sm">
                                                <div className="min-w-0">
                                                    <div className="font-bold text-white truncate">{entry.account}</div>
                                                    <div className="text-xs text-slate-400 mt-0.5">
                                                        {entry.pair} &bull; {entry.mode}
                                                    </div>
                                                </div>
                                                <div className="text-right shrink-0">
                                                    <div className={`font-bold ${entry.positive ? 'text-emerald-bright' : 'text-red-300'}`}>
                                                        {entry.pnl}
                                                    </div>
                                                    <div className="text-xs text-slate-400">{entry.r}</div>
                                                </div>
                                            </div>
                                        ))}
                                    </div>

                                    <div className="pt-2 flex items-center justify-between text-xs text-slate-300">
                                        <span className="inline-flex items-center gap-1.5 text-emerald-bright font-semibold">
                                            <BarChart3 size={14} aria-hidden="true" />
                                            <span>Account Analysis &amp; Calendar Sync</span>
                                        </span>
                                        <span className="text-slate-400">Illustrative sample data only</span>
                                    </div>
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            </div>
        </section>
    );
};

function RISK_OPTIONS_LIST(presets, riskPercent, setRiskPercent) {
    return presets.map((preset) => (
        <button
            key={preset}
            type="button"
            onClick={() => setRiskPercent(preset)}
            aria-pressed={riskPercent === preset}
            className={`jtg-press px-2.5 py-1.5 rounded-lg text-xs font-bold cursor-pointer ${
                riskPercent === preset
                    ? 'bg-emerald text-navy-950'
                    : 'bg-navy-950 text-slate-300 hover:text-white border border-white/10'
            }`}
        >
            {preset.toFixed(1)}%
        </button>
    ));
}

export default JournalSpotlight;
