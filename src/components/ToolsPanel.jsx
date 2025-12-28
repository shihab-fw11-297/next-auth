"use client";
import React, { useState } from 'react';
import { Calculator, ClipboardList, BookOpen, ShieldCheck } from 'lucide-react';
// import RiskCalculator from './RiskCalculator';
// import RoutineChecklist from './RoutineChecklist';
// import TradingJournal from './TradingJournal';
import PreTradeModal from './PreTradeModal';
import { Card } from "@/components/ui/card";

const ToolsPanel = () => {
    const [activeTab, setActiveTab] = useState('risk');

    const tools = [
        // { id: 'risk', icon: Calculator, label: 'Risk Calc', component: <RiskCalculator /> },
        // { id: 'routine', icon: ClipboardList, label: 'Routine', component: <RoutineChecklist /> },
        // { id: 'journal', icon: BookOpen, label: 'Journal', component: <TradingJournal /> },
    ];

    return (
        <div className="h-full flex flex-col bg-card/20 rounded-lg overflow-hidden border border-border/50">
            {/* Header Tabs */}
            <div className="flex border-b border-border/50 bg-card/50">
                {tools.map(tool => (
                    <button
                        key={tool.id}
                        onClick={() => setActiveTab(tool.id)}
                        className={`flex-1 flex flex-col items-center justify-center p-3 gap-1 transition-colors hover:bg-card ${activeTab === tool.id
                            ? 'border-b-2 border-blue-500 text-blue-400 bg-card/80'
                            : 'text-gray-500 hover:text-gray-300'
                            }`}
                    >
                        <tool.icon size={16} />
                        <span className="text-[10px] uppercase font-bold tracking-wider">{tool.label}</span>
                    </button>
                ))}
            </div>

            {/* Content Area */}
            <div className="flex-1 overflow-hidden p-2 relative">
                {tools.find(t => t.id === activeTab)?.component}
            </div>

            {/* Footer Action (Pre-Trade) */}
            <div className="p-2 border-t border-border/50 bg-card/30">
                <PreTradeModal />
            </div>
        </div>
    );
};

export default ToolsPanel;
