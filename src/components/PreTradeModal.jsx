"use client";
import React, { useState } from 'react';
import { AlertTriangle, CheckCircle, XCircle } from 'lucide-react';
import { Button } from "@/components/ui/button";
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
    DialogTrigger,
} from "@/components/ui/dialog";

const PreTradeModal = () => {
    const [checks, setChecks] = useState({
        bias_aligned: false,
        liquidity_swept: false,
        fvg_present: false,
        risk_verified: false,
        mental_state: false
    });

    const allChecked = Object.values(checks).every(Boolean);

    const toggleCheck = (key) => {
        setChecks(prev => ({ ...prev, [key]: !prev[key] }));
    };

    const resetChecks = () => {
        // Reset on close or confirm
        setChecks({
            bias_aligned: false,
            liquidity_swept: false,
            fvg_present: false,
            risk_verified: false,
            mental_state: false
        });
    };

    return (
        <Dialog onOpenChange={(open) => !open && resetChecks()}>
            <DialogTrigger asChild>
                <Button variant="destructive" className="w-full gap-2 font-bold uppercase tracking-wider text-xs">
                    <AlertTriangle size={16} /> Confirm Entry
                </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-[425px] bg-gray-950 border-gray-800 text-gray-100">
                <DialogHeader>
                    <DialogTitle className="text-xl font-bold text-center text-white">Pre-Flight Checklist</DialogTitle>
                    <DialogDescription className="text-center text-gray-400">
                        Discipline is the bridge between goals and accomplishment. Do not skip steps.
                    </DialogDescription>
                </DialogHeader>

                <div className="py-4 space-y-4">

                    <div className="bg-blue-900/10 border border-blue-900/50 p-3 rounded-lg flex items-center gap-3 cursor-pointer hover:bg-blue-900/20 transition-colors" onClick={() => toggleCheck('bias_aligned')}>
                        {checks.bias_aligned ? <CheckCircle className="text-green-500" /> : <div className="w-6 h-6 rounded-full border-2 border-gray-600" />}
                        <div>
                            <h4 className="font-bold text-sm">HTF Bias Aligned?</h4>
                            <p className="text-xs text-gray-400">Are you trading with the higher timeframe flow?</p>
                        </div>
                    </div>

                    <div className="bg-blue-900/10 border border-blue-900/50 p-3 rounded-lg flex items-center gap-3 cursor-pointer hover:bg-blue-900/20 transition-colors" onClick={() => toggleCheck('liquidity_swept')}>
                        {checks.liquidity_swept ? <CheckCircle className="text-green-500" /> : <div className="w-6 h-6 rounded-full border-2 border-gray-600" />}
                        <div>
                            <h4 className="font-bold text-sm">Liquidity Stolen?</h4>
                            <p className="text-xs text-gray-400">Has an Old High/Low been swept recently?</p>
                        </div>
                    </div>

                    <div className="bg-blue-900/10 border border-blue-900/50 p-3 rounded-lg flex items-center gap-3 cursor-pointer hover:bg-blue-900/20 transition-colors" onClick={() => toggleCheck('fvg_present')}>
                        {checks.fvg_present ? <CheckCircle className="text-green-500" /> : <div className="w-6 h-6 rounded-full border-2 border-gray-600" />}
                        <div>
                            <h4 className="font-bold text-sm">Valid PD Array?</h4>
                            <p className="text-xs text-gray-400">Is entry at a valid FVG, OB, or Breaker?</p>
                        </div>
                    </div>

                    <div className="bg-blue-900/10 border border-blue-900/50 p-3 rounded-lg flex items-center gap-3 cursor-pointer hover:bg-blue-900/20 transition-colors" onClick={() => toggleCheck('risk_verified')}>
                        {checks.risk_verified ? <CheckCircle className="text-green-500" /> : <div className="w-6 h-6 rounded-full border-2 border-gray-600" />}
                        <div>
                            <h4 className="font-bold text-sm">Risk Calculated?</h4>
                            <p className="text-xs text-gray-400">Is risk &lt; 1%? Stop Loss logic is solid?</p>
                        </div>
                    </div>

                    <div className="bg-blue-900/10 border border-blue-900/50 p-3 rounded-lg flex items-center gap-3 cursor-pointer hover:bg-blue-900/20 transition-colors" onClick={() => toggleCheck('mental_state')}>
                        {checks.mental_state ? <CheckCircle className="text-green-500" /> : <div className="w-6 h-6 rounded-full border-2 border-gray-600" />}
                        <div>
                            <h4 className="font-bold text-sm">Mental State Clear?</h4>
                            <p className="text-xs text-gray-400">No FOMO. No Revenge. Pure Execution.</p>
                        </div>
                    </div>

                </div>

                <DialogFooter>
                    {allChecked ? (
                        <Button className="w-full bg-green-600 hover:bg-green-700 font-bold text-white">
                            EXECUTE TRADE
                        </Button>
                    ) : (
                        <Button disabled className="w-full bg-gray-700 text-gray-400 cursor-not-allowed">
                            Complete Checklist to Execute
                        </Button>
                    )}
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
};

export default PreTradeModal;
