import React from 'react';
import { GraduationCap, PlayCircle, BookOpen, BarChart3 } from 'lucide-react';
import SpotlightLayout from './SpotlightLayout';

const EducationSpotlight = () => {
    const features = [
        { icon: <BookOpen />, text: "Step-by-step trading playbooks" },
        { icon: <PlayCircle />, text: "Honest guides on trading psychology" },
        { icon: <BarChart3 />, text: "Regular market breakdowns" }
    ];

    const mockup = (
        <div className="flex flex-col h-full bg-[#020617]">
            <div className="bg-navy-800/50 px-4 py-3 border-b border-white/5 flex items-center justify-between">
                <div className="flex gap-2">
                    <div className="w-3 h-3 rounded-full bg-red-500/50"></div>
                    <div className="w-3 h-3 rounded-full bg-yellow-500/50"></div>
                    <div className="w-3 h-3 rounded-full bg-green-500/50"></div>
                </div>
                <div className="text-[10px] text-amber-400 font-mono tracking-widest uppercase">JTG Education • Coming Soon</div>
                <div className="w-12"></div>
            </div>

            <div className="p-8">
                <div className="mb-8">
                    <div className="text-[10px] text-amber-400 font-bold mb-2 tracking-widest uppercase">Next Lesson • In Progress</div>
                    <div className="text-xl font-bold text-white">Liquidity & Order Blocks</div>
                    <div className="flex items-center gap-4 mt-2">
                        <div className="flex-1 h-1 bg-white/5 rounded-full overflow-hidden">
                            <div className="h-full bg-amber-400 w-[65%]"></div>
                        </div>
                        <span className="text-[10px] text-amber-400/80 font-mono">IN PROGRESS</span>
                    </div>
                </div>

                <div className="space-y-4">
                    <div className="p-4 rounded-xl bg-white/5 border border-white/10 hover:border-amber-400/30 transition-colors cursor-pointer group/item">
                        <div className="flex items-center gap-4">
                            <div className="h-10 w-10 rounded-lg bg-navy-900 border border-white/5 flex items-center justify-center group-hover/item:border-amber-400/50 transition-colors">
                                <PlayCircle size={20} className="text-gray-500 group-hover/item:text-amber-400" />
                            </div>
                            <div className="flex-1">
                                <div className="text-sm font-bold text-white">Lesson 04: Reading Market Direction</div>
                                <div className="text-[10px] text-gray-500">24 mins • Intermediate</div>
                            </div>
                        </div>
                    </div>

                    <div className="p-4 rounded-xl bg-white/5 border border-white/10 opacity-50 relative overflow-hidden">
                        <div className="flex items-center gap-4">
                            <div className="h-10 w-10 rounded-lg bg-navy-900 border border-white/5 flex items-center justify-center">
                                <BookOpen size={20} className="text-gray-700" />
                            </div>
                            <div className="flex-1">
                                <div className="text-sm font-bold text-gray-600">Lesson 05: Sizing Up Safely</div>
                                <div className="text-[10px] text-gray-700 font-bold uppercase tracking-widest mt-1">LOCKED</div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );

    return (
        <SpotlightLayout
            id="education"
            badge="Education (Coming Soon)"
            headline="Data over guesswork."
            description="Clear lessons on how price moves, how to manage your emotions, and how to follow a trading plan. No hype, just practical material you can apply."
            features={features}
            mockup={mockup}
            reverse={true}
        />
    );
};

export default EducationSpotlight;
