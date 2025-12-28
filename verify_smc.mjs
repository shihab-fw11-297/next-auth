import { analyzeSMC } from './src/lib/smc.js';

// Mock Data
const candles = Array.from({ length: 100 }, (_, i) => ({
    timestamp: Date.now() + i * 60000,
    open: 100 + Math.random() * 5,
    high: 105 + Math.random() * 5,
    low: 95 + Math.random() * 5,
    close: 100 + Math.random() * 5,
    volume: 1000
}));

// Run Analysis
try {
    console.log("Running SMC Analysis...");
    const result = analyzeSMC(candles);

    console.log("Analysis Complete.");
    console.log("Swings:", result.swings.length);
    console.log("FVGs:", result.fvgs.length);
    console.log("OBs:", result.obs.length);
    console.log("Liquidity Pools:", result.pools ? result.pools.length : 'MISSING');
    console.log("Inversion FVGs:", result.ifvgs ? result.ifvgs.length : 'MISSING');
    console.log("Mitigation Blocks:", result.mitigationBlocks ? result.mitigationBlocks.length : 'MISSING');
    console.log("IRPs:", result.irps ? result.irps.length : 'MISSING');

    console.log("Volume Imbalances:", result.volumeImbalances ? result.volumeImbalances.length : 'MISSING');
    console.log("Asian Ranges:", result.asianRanges ? result.asianRanges.length : 'MISSING');
    console.log("AMD Patterns:", result.amdPatterns ? result.amdPatterns.length : 'MISSING');

    // Check OTE
    if (!result.pdZones || !result.pdZones.ote62 || !result.pdZones.ote705) {
        throw new Error("OTE Fibonacci Levels Missing from PD Zones!");
    }

    if (!result.pools || !result.breakers || !result.openingPrices || !result.signals || !result.ifvgs || !result.mitigationBlocks || !result.irps || !result.volumeImbalances || !result.asianRanges || !result.amdPatterns) {
        throw new Error("Missing new properties in analysis result!");
    }

    // Check swing quality
    if (result.swings.length > 0 && !result.swings[0].quality) {
        throw new Error("Swing Quality Analysis Missing!");
    }

    console.log("SUCCESS: All SMC features detected (Liquidity, Breakers, Signals, IFVG, Mitigation, IRPs).");
} catch (error) {
    console.error("FAILED:", error);
    process.exit(1);
}
