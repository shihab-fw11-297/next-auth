"use client";
import React, { createContext, useContext, useState } from 'react';

const defaultConfig = {
    // Market Structure
    showSwings: true,
    showBOS: true,
    showMSS: true,

    // Order Blocks & Breakers
    showOrderBlocks: true,
    showBreakers: true,
    showMitigationBlocks: true,

    // Fair Value Gaps
    showFVGs: true,
    showInversionFVGs: true,

    // Liquidity
    showLiquidity: true,

    // Kill Zones / Sessions
    showKillZones: true,

    // Reference Points
    showOpeningPrices: true,
    showIRPs: true, // PDH/PDL
    showOTE: true,

    // Volume & Imbalance
    showVolumeImbalance: true,

    // Standard Deviation
    showSDLevels: true,

    // Entry Signals
    showSignals: true,

    // === ADVANCED ICT VOL 2 STRATEGIES ===
    // Opening Gaps
    showNWOG: true, // New Week Opening Gap
    showNDOG: true, // New Day Opening Gap

    // Advanced Concepts
    showTrendlineLiquidity: true,
    showBPR: true, // Balanced Price Range
    show2022Model: true, // ICT 2022 Mentorship Model
    showOPR: true, // Opening Price Range
    showConfluenceZones: true, // Hybrid Confluence
    showInstitutionalCandles: true,
    showWeeklyProfile: true, // Day-of-week labels
    showQuarterlyTheory: true, // Quarterly shifts
    showPositionScaling: false, // Multiple entry levels (off by default)

    // === UMAR PUNJABI GOLD STRATEGY ===
    showUmarPunjabi: true,
    showAsiaSessions: true,
    showPreLondonWindow: true,
    showLondonEntryWindow: true,
    skipMondaysUP: false, // Monday filter for Umar Punjabi

    // === 200 EMA POLARITY STRATEGY ===
    show200EMA: true,
    show200EMACrosses: true,
    show200EMAPullbacks: true,
    show200EMARangeBreaks: true,
};

const StrategyContext = createContext();

export function StrategyProvider({ children }) {
    const [config, setConfig] = useState(defaultConfig);

    const toggleStrategy = (key) => {
        setConfig(prev => ({ ...prev, [key]: !prev[key] }));
    };

    const resetToDefaults = () => {
        setConfig(defaultConfig);
    };

    const setDrawingsVisibility = (visible) => {
        setConfig(prev => {
            const newConfig = { ...prev };
            Object.keys(newConfig).forEach(key => {
                if (key !== 'showSignals') {
                    newConfig[key] = visible;
                }
            });
            return newConfig;
        });
    };

    return (
        <StrategyContext.Provider value={{ config, toggleStrategy, resetToDefaults, setDrawingsVisibility }}>
            {children}
        </StrategyContext.Provider>
    );
}

export function useStrategy() {
    const context = useContext(StrategyContext);
    if (!context) {
        throw new Error('useStrategy must be used within StrategyProvider');
    }
    return context;
}
