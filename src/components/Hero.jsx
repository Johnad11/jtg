import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Layers } from 'lucide-react';

const Hero = () => {
    return (
        <section className="relative pt-28 pb-16 sm:pt-36 sm:pb-20 lg:pt-44 lg:pb-28 overflow-hidden bg-navy-950 border-b border-white/10">
            {/* Subtle static radial atmospheric glow */}
            <div
                aria-hidden="true"
                className="absolute top-12 left-1/2 -translate-x-1/2 w-[720px] h-[380px] bg-electric-blue/15 rounded-full blur-[120px] pointer-events-none"
            />

            <div className="relative max-w-5xl mx-auto px-4 sm:px-6 text-center">
                {/* Official JTG Tagline */}
                <h1 className="jtg-enter jtg-enter-1 text-4xl sm:text-6xl md:text-7xl lg:text-[5.25rem] font-black text-white leading-[1.05] tracking-tight mb-6 sm:mb-8 text-balance">
                    STOP GAMBLING, <br />
                    <span className="text-emerald-bright">
                        START SCALING.
                    </span>
                </h1>

                {/* Description */}
                <p className="jtg-enter jtg-enter-2 text-slate-300 text-base sm:text-lg md:text-xl max-w-3xl mx-auto mb-8 sm:mb-10 leading-relaxed text-pretty">
                    Trading gets loud fast. JTG is our answer to the noise: practical software to audit your trades, clean setups for your workspace, and structured learning built without the get-rich-quick promises. Use JTG Journal and JTG Themes now. More is on the way, done properly.
                </p>

                {/* Primary & Secondary Actions */}
                <div className="jtg-enter jtg-enter-3 flex flex-col sm:flex-row items-stretch sm:items-center justify-center gap-3.5 sm:gap-4 max-w-md sm:max-w-none mx-auto">
                    <Link
                        to="/auth"
                        className="jtg-press jtg-row w-full sm:w-auto min-h-[48px] inline-flex items-center justify-center gap-2 bg-emerald hover:bg-emerald-bright text-navy-950 px-7 py-3.5 rounded-xl font-bold text-base"
                    >
                        <span>Get Started</span>
                        <ArrowRight size={20} className="jtg-row-arrow" aria-hidden="true" />
                    </Link>
                    <a
                        href="#ecosystem"
                        className="jtg-press w-full sm:w-auto min-h-[48px] inline-flex items-center justify-center gap-2 bg-navy-900 hover:bg-navy-800 text-white border border-white/20 px-7 py-3.5 rounded-xl font-bold text-base"
                    >
                        <Layers size={19} className="text-emerald-bright" aria-hidden="true" />
                        <span>Explore Ecosystem</span>
                    </a>
                </div>

                {/* Live Status Line */}
                <p className="jtg-enter jtg-enter-4 mt-7 text-xs sm:text-sm text-slate-400 font-medium inline-flex items-center justify-center gap-2">
                    <span className="inline-block h-2 w-2 rounded-full bg-emerald" aria-hidden="true" />
                    <span>Journal &amp; Themes live now &bull; One JTG account across every tool</span>
                </p>
            </div>
        </section>
    );
};

export default Hero;
