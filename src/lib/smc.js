
/**
 * Smart Money Concepts (SMC) Analysis Library
 */

// --- Constants & Config ---
const SWING_LOOKBACK = 2; // Number of candles to check on left/right for swing points

// --- Helper Functions ---

/**
 * Identifies Swing Highs and Lows
 * A Swing High is a candle with a high greater than neighbors
 * A Swing Low is a candle with a low lower than neighbors
 */
export function findSwingPoints(candles) {
    const swings = [];
    if (candles.length < SWING_LOOKBACK * 2 + 1) return swings;

    for (let i = SWING_LOOKBACK; i < candles.length - SWING_LOOKBACK; i++) {
        const current = candles[i];

        // Check Swing High
        let isSwingHigh = true;
        for (let j = 1; j <= SWING_LOOKBACK; j++) {
            if (candles[i - j].high >= current.high || candles[i + j].high > current.high) {
                isSwingHigh = false;
                break;
            }
        }
        if (isSwingHigh) {
            swings.push({ type: 'high', price: current.high, index: i, timestamp: current.timestamp });
        }

        // Check Swing Low
        let isSwingLow = true;
        for (let j = 1; j <= SWING_LOOKBACK; j++) {
            if (candles[i - j].low <= current.low || candles[i + j].low < current.low) {
                isSwingLow = false;
                break;
            }
        }
        if (isSwingLow) {
            swings.push({ type: 'low', price: current.low, index: i, timestamp: current.timestamp });
        }
    }
    return swings;
}

/**
 * Identifies Fair Value Gaps (FVGs)
 * Bullish FVG: Low of candle i > High of candle i-2
 * Bearish FVG: High of candle i < Low of candle i-2
 */
export function findFairValueGaps(candles) {
    const fvgs = [];
    if (candles.length < 3) return fvgs;

    for (let i = 2; i < candles.length; i++) {
        const candle = candles[i];
        const prevCandle = candles[i - 1];
        const prePrevCandle = candles[i - 2];

        // Bullish FVG
        if (candle.low > prePrevCandle.high) {
            fvgs.push({
                type: 'bullish',
                top: candle.low,
                bottom: prePrevCandle.high,
                startIndex: i - 2,
                endIndex: i, // Initially valid here, but extends
                timestamp: prePrevCandle.timestamp,
                mitigated: false
            });
        }

        // Bearish FVG
        if (candle.high < prePrevCandle.low) {
            fvgs.push({
                type: 'bearish',
                top: prePrevCandle.low,
                bottom: candle.high,
                startIndex: i - 2,
                endIndex: i,
                timestamp: prePrevCandle.timestamp,
                mitigated: false
            });
        }
    }

    // Check for mitigation
    // A simplified mitigation check: if price enters the gap subsequently
    // In a real app, this would be more complex (e.g., finding exact mitigation candle)
    for (let fvg of fvgs) {
        for (let j = fvg.endIndex + 1; j < candles.length; j++) {
            const c = candles[j];
            if (fvg.type === 'bullish') {
                if (c.low <= fvg.top) { // Price dips into the gap
                    fvg.mitigated = true;
                    fvg.mitigationIndex = j;
                    break;
                }
            } else {
                if (c.high >= fvg.bottom) { // Price rises into the gap
                    fvg.mitigated = true;
                    fvg.mitigationIndex = j;
                    break;
                }
            }
        }
    }

    return fvgs;
}

/**
 * Identifies Order Blocks (OB)
 * Bullish OB: The last bearish candle before a bullish displacement (strong move up/structure break)
 * Bearish OB: The last bullish candle before a bearish displacement (strong move down)
 * Simplified detection: Look for strong moves and mark previous opposing candle
 */
export function findOrderBlocks(candles, swings) {
    const obs = [];
    // Helper to detect strong move (displacement)
    // We'll define displacement as a candle body > 1.5x ATR or significant size relative to recent candles
    // For simplicity, let's look for a sequence of 3 candles that cover a large range

    // We will look for Swing Points that were broken with displacement
    // This is a more robust way to find OBs associated with BOS

    // TODO: A full robust OB detection requires tracking market structure. 
    // For this implementation, we will use a simplified heuristic:
    // 1. Find a Swing High/Low
    // 2. Look for a subsequent Break of Structure (BOS)
    // 3. The candle originating that move is the OB

    // Let's iterate through candles and find strong impulsive moves
    for (let i = 5; i < candles.length - 1; i++) {
        const c = candles[i];
        const prev = candles[i - 1];

        // Bullish OB Detection:
        // 1. Current candle is strong bullish (close > open)
        // 2. Previous candle was bearish (close < open) - The OB candidate
        // 3. The move creates a FVG (optional but good confirmation)
        // 4. Ideally breaks structure (checked later or implied by strength)

        const isBullishEngulfing = c.close > c.open && c.close > prev.high && prev.close < prev.open;

        if (isBullishEngulfing) {
            // Check for displacement components (e.g. FVG created next)
            const next = candles[i + 1];
            if (next && next.low > prev.high) { // FVG Created
                obs.push({
                    type: 'bullish',
                    top: prev.high,
                    bottom: prev.low,
                    startIndex: i - 1,
                    timestamp: prev.timestamp,
                    mitigated: false
                });
            }
        }

        // Bearish OB Detection
        const isBearishEngulfing = c.close < c.open && c.close < prev.low && prev.close > prev.open;
        if (isBearishEngulfing) {
            const next = candles[i + 1];
            if (next && next.high < prev.low) { // FVG Created
                obs.push({
                    type: 'bearish',
                    top: prev.high,
                    bottom: prev.low,
                    startIndex: i - 1,
                    timestamp: prev.timestamp,
                    mitigated: false
                });
            }
        }
    }

    // Check mitigation
    for (let ob of obs) {
        for (let j = ob.startIndex + 2; j < candles.length; j++) {
            const c = candles[j];
            if (ob.type === 'bullish') {
                if (c.low <= ob.top) {
                    ob.mitigated = true;
                    ob.mitigationIndex = j;
                    // Usually we might keep showing it until invalidation (close below bottom)
                    // But for chart clarity, we might mark it.
                    if (c.close < ob.bottom) ob.invalidated = true;
                    break;
                }
            } else {
                if (c.high >= ob.bottom) {
                    ob.mitigated = true;
                    ob.mitigationIndex = j;
                    if (c.close > ob.top) ob.invalidated = true;
                    break;
                }
            }
        }
    }

    return obs;
}

// @ts-nocheck

/**
 * Identifies Market Structure Shifts (MSS) / Break of Structure (BOS)
 * Iterates through candles and checks if they close beyond previous major swing points.
 */
export function findMarketStructure(candles, swings) {
    const events = [];
    if (swings.length < 2) return events;

    // Sort swings by index just in case
    // We want to find when price *closes* beyond a swing

    // We'll iterate candles. We keep track of the "active" High and Low to break.
    let activeHigh = null;
    let activeLow = null;

    // Initialize with first few swings
    // This is a naive implementation tracking the *last* swing of each type
    // A more robust one tracks the *structure* swing (fractal)

    for (let i = 0; i < candles.length; i++) {
        const c = candles[i];

        // Update active swings that occurred *before* this candle
        // Filter swings where index < i
        const pastSwings = swings.filter(s => s.index < i);
        if (pastSwings.length === 0) continue;

        const lastHigh = pastSwings.filter(s => s.type === 'high').pop();
        const lastLow = pastSwings.filter(s => s.type === 'low').pop();

        if (!lastHigh || !lastLow) continue;

        // Check for Bullish Break (BOS or MSS)
        // If we break a High
        if (c.close > lastHigh.price) {
            // Ensure this break hasn't been recorded for this specific swing yet
            const alreadyBroken = events.find(e => e.swingIndex === lastHigh.index && e.type === 'bullish');
            if (!alreadyBroken) {
                events.push({
                    type: 'bullish', // BOS up or MSS up
                    index: i,
                    price: lastHigh.price,
                    swingIndex: lastHigh.index,
                    timestamp: c.timestamp,
                    label: 'BOS'
                    // In a full implementation, we'd distinguish MSS vs BOS based on trend history
                });
            }
        }

        // Check for Bearish Break
        if (c.close < lastLow.price) {
            const alreadyBroken = events.find(e => e.swingIndex === lastLow.index && e.type === 'bearish');
            if (!alreadyBroken) {
                events.push({
                    type: 'bearish',
                    index: i,
                    price: lastLow.price,
                    swingIndex: lastLow.index,
                    timestamp: c.timestamp,
                    label: 'BOS'
                });
            }
        }
    }

    return events;
}

/**
 * Identifies Trading Sessions / Kill Zones (EST Times)
 * London Open: 02:00 - 05:00
 * NY Open: 07:00 - 10:00
 * London Close: 10:00 - 12:00
 */
export function identifyKillZones(candles) {
    const zones = [];

    // Helper to convert timestamp to EST hours
    // This assumes source timestamp is UTC or consistent
    // For simplicity, we'll extract hours from the Date object constructed from timestamp

    candles.forEach((c, i) => {
        const date = new Date(c.timestamp);
        // We need to handle timezone. Let's assume input is UTC.
        // EST is UTC-5 (Standard) or UTC-4 (Daylight). 
        // For this demo, we'll use a simple offset approximation or UTC hours corresponding to EST.
        // London Open (02:00 EST) ~= 07:00 UTC
        // NY Open (07:00 EST) ~= 12:00 UTC

        const utcHour = date.getUTCHours();

        // London Open (02-05 EST -> 07-10 UTC)
        if (utcHour >= 7 && utcHour < 10) {
            zones.push({ index: i, type: 'London Open', color: 'rgba(50, 100, 255, 0.1)' });
        }
        // NY Open (07-10 EST -> 12-15 UTC)
        else if (utcHour >= 12 && utcHour < 15) {
            zones.push({ index: i, type: 'NY Open', color: 'rgba(255, 100, 50, 0.1)' });
        }
        // NY PM Session (13-16 EST -> 18-21 UTC)
        else if (utcHour >= 18 && utcHour < 21) {
            zones.push({ index: i, type: 'NY PM', color: 'rgba(255, 165, 0, 0.1)' });
        }
        // London Close (10-12 EST -> 15-17 UTC)
        else if (utcHour >= 15 && utcHour < 17) {
            zones.push({ index: i, type: 'London Close', color: 'rgba(100, 255, 100, 0.1)' });
        }
    });

    // Group consecutive indices into blocks would be better for rendering, 
    // but per-candle marking works for now.
    return zones;
}



/**
 * Identify Major (HTF) Swings
 * Simulates HTF structure by using a larger lookback (e.g., 5-8 bars)
 */
export function findMajorSwings(candles) {
    const MAJOR_LOOKBACK = 5;
    const swings = [];
    if (candles.length < MAJOR_LOOKBACK * 2 + 1) return swings;

    for (let i = MAJOR_LOOKBACK; i < candles.length - MAJOR_LOOKBACK; i++) {
        const current = candles[i];

        // Major High
        let isMajorHigh = true;
        for (let j = 1; j <= MAJOR_LOOKBACK; j++) {
            if (candles[i - j].high >= current.high || candles[i + j].high > current.high) {
                isMajorHigh = false;
                break;
            }
        }
        if (isMajorHigh) {
            swings.push({ type: 'high', price: current.high, index: i, timestamp: current.timestamp, label: 'MJR H' });
        }

        // Major Low
        let isMajorLow = true;
        for (let j = 1; j <= MAJOR_LOOKBACK; j++) {
            if (candles[i - j].low <= current.low || candles[i + j].low < current.low) {
                isMajorLow = false;
                break;
            }
        }
        if (isMajorLow) {
            swings.push({ type: 'low', price: current.low, index: i, timestamp: current.timestamp, label: 'MJR L' });
        }
    }
    return swings;
}

/**
 * Calculate Standard Deviation Projections
 * Based on the dealing range (High-Low), project extensions.
 * -1 SD, -2 SD, -2.5 SD, -4 SD
 */
export function calculateStandardDeviations(pdZones) {
    if (!pdZones) return null;
    const { high, low } = pdZones;
    const range = high - low;

    return {
        sd1_high: high + range, // +1 SD Above
        sd2_high: high + (range * 2),
        sd25_high: high + (range * 2.5),
        sd4_high: high + (range * 4),

        sd1_low: low - range, // -1 SD Below
        sd2_low: low - (range * 2),
        sd25_low: low - (range * 2.5),
        sd4_low: low - (range * 4),
    };
}

/**
 * Detect Swing Failure Pattern (SFP)
 * Candle wicks above a Swing High but CLOSES below it.
 * Candle wicks below a Swing Low but CLOSES above it.
 * Often an immediate reversal signal.
 */
export function detectSwingFailurePattern(candles, swings) {
    const sfpSignals = [];
    const RECENT_LOOKBACK = 10;

    const recentCandles = candles.slice(-RECENT_LOOKBACK);

    swings.forEach(swing => {
        // Only check swings older than the recent logic to avoid self-referencing immediately formed swings (though SFP often *creates* the swing)
        // Better: Check if any recent candle swept this swing.

        if (swing.index > candles.length - RECENT_LOOKBACK) return;

        if (swing.type === 'high') {
            recentCandles.forEach((c, idx) => {
                const realIdx = candles.length - RECENT_LOOKBACK + idx;
                if (c.high > swing.price && c.close < swing.price) {
                    sfpSignals.push({
                        index: realIdx,
                        price: c.high, // Marker at the wick high
                        type: 'sell',
                        strategy: 'SFP',
                        timeframe: 'Any',
                        explanation: 'Bearish SFP: Sweep of swing high closing back inside.'
                    });
                }
            });
        }

        if (swing.type === 'low') {
            recentCandles.forEach((c, idx) => {
                const realIdx = candles.length - RECENT_LOOKBACK + idx;
                if (c.low < swing.price && c.close > swing.price) {
                    sfpSignals.push({
                        index: realIdx,
                        price: c.low, // Marker at wick low
                        type: 'buy',
                        strategy: 'SFP',
                        timeframe: 'Any',
                        explanation: 'Bullish SFP: Sweep of swing low closing back inside.'
                    });
                }
            });
        }
    });

    // Deduplicate logic required in real app if multiple candles sweep same level
    return sfpSignals;
}

/**
 * Identifies Volume Imbalance (VI)
 * A gap between the Close of candle i-1 and Open of candle i.
 * Unlike FVG (3 candles), this is just an immediate gap.
 */
export function findVolumeImbalance(candles) {
    const vis = [];
    if (candles.length < 2) return vis;

    for (let i = 1; i < candles.length; i++) {
        const c = candles[i];
        const prev = candles[i - 1];

        // Check for gap between Prev Close and Curr Open
        const gapSize = Math.abs(c.open - prev.close);
        const MIN_GAP = 0.0001; // Filter micro gaps

        if (gapSize > MIN_GAP) {
            vis.push({
                index: i,
                top: Math.max(c.open, prev.close),
                bottom: Math.min(c.open, prev.close),
                type: c.open > prev.close ? 'bullish' : 'bearish',
                label: 'VI'
            });
        }
    }
    return vis;
}

/**
 * Identifies Asian Range (20:00 - 00:00 EST)
 * Used as a consolidation zone for AMD setups.
 */
export function getAsianRange(candles) {
    const ranges = [];

    // Group candles by day+session
    // We are looking for the BLOCK of candles between 20:00 and 00:00
    // Since this crosses midnight (usually), it's the 20:00 of Day T to 00:00 of Day T+1
    // Simplification: Since input is usually continuous, we scan for start/end times.

    let currentRange = null;

    candles.forEach((c, i) => {
        const date = new Date(c.timestamp);
        const utcHour = date.getUTCHours();

        // Asian Range 20:00 EST -> 00:00 UTC (Approx, assumes no DST for simplicity or UTC input)
        // If 20:00 EST is 01:00 UTC next day?
        // Let's stick to standard UTC mappings used before:
        // NY Midnight = 05:00 UTC
        // Asian Open (20:00 EST) = 01:00 UTC (Wait, 20 EST + 5 = 01:00 UTC next day)
        // Asian Close (00:00 EST) = 05:00 UTC

        // So Asian Range is 01:00 UTC to 05:00 UTC

        // Start of Range
        if (utcHour === 1 && (!currentRange)) {
            currentRange = {
                startIndex: i,
                high: c.high,
                low: c.low,
                isValid: true
            };
        }

        if (currentRange) {
            // Update High/Low
            currentRange.high = Math.max(currentRange.high, c.high);
            currentRange.low = Math.min(currentRange.low, c.low);

            // End of Range (05:00 UTC)
            if (utcHour === 5) {
                currentRange.endIndex = i;
                ranges.push(currentRange);
                currentRange = null;
            }
        }
    });

    return ranges;
}

/**
 * Detects Power of 3 (Accumuluation, Manipulation, Distribution) Pattern
 * Logic:
 * 1. Accumulation: Asian Range (Consolidation)
 * 2. Manipulation: Sweep of Asian High/Low (False Break)
 * 3. Distribution: Expansion in opposite direction
 */
export function detectAMDPattern(candles, asianRanges) {
    const patterns = [];

    asianRanges.forEach(range => {
        // Look at price action AFTER the Asian Range
        // Scan for Manipulation (Sweep)

        const scanStart = range.endIndex + 1;
        const scanEnd = Math.min(candles.length - 1, range.endIndex + 20); // Look ahead ~5 hours (20 x 15min)

        let manipulationFound = false;
        let manipulationType = null; // 'bullish' (sweep low -> go high), 'bearish' (sweep high -> go low)
        let sweepPoint = null;

        for (let i = scanStart; i <= scanEnd; i++) {
            const c = candles[i];

            // Check Bearish Manipulation (Sweep High)
            if (c.high > range.high && c.close < range.high) {
                // Wicked above range high
                manipulationFound = true;
                manipulationType = 'bearish';
                sweepPoint = { price: c.high, index: i };
                break;
            }

            // Check Bullish Manipulation (Sweep Low)
            if (c.low < range.low && c.close > range.low) {
                manipulationFound = true;
                manipulationType = 'bullish';
                sweepPoint = { price: c.low, index: i };
                break;
            }
        }

        if (manipulationFound) {
            patterns.push({
                rangeIndex: range.endIndex,
                manipulationIndex: sweepPoint.index,
                type: manipulationType,
                startPrice: manipulationType === 'bullish' ? range.low : range.high,
                targetPrice: manipulationType === 'bullish' ? range.high : range.low, // Basic target is opposite side
                label: 'AMD'
            });
        }
    });

    return patterns;
}


// UPDATED getPremiumDiscountZones to include OTE
export function getPremiumDiscountZones(swings, currentPrice) {
    if (swings.length < 2) return null;

    // Get the most recent major High and Low to define the range
    const relevantSwings = swings.slice(-10); // Look at last 10 swings
    if (relevantSwings.length === 0) return null;

    const rangeHigh = Math.max(...relevantSwings.filter(s => s.type === 'high').map(s => s.price));
    const rangeLow = Math.min(...relevantSwings.filter(s => s.type === 'low').map(s => s.price));

    if (rangeHigh === rangeLow) return null;

    const diff = rangeHigh - rangeLow;

    return {
        high: rangeHigh,
        low: rangeLow,
        equilibrium: rangeLow + diff * 0.5,
        premiumLow: rangeLow + diff * 0.5,
        discountHigh: rangeLow + diff * 0.5,
        // OTE Levels
        ote62: rangeLow + diff * 0.618,
        ote705: rangeLow + diff * 0.705,
        ote79: rangeLow + diff * 0.79
    };
}



/**
 * Identifies Liquidity Pools (Buy-Side and Sell-Side)
 * Concepts: Equal Highs (EQH), Equal Lows (EQL), or major unmitigated swing points.
 */
export function findLiquidityPools(swings, currentPrice) {
    const pools = [];
    const TOLERANCE = 0.0005; // Price tolerance for "Equal" highs/lows

    // Look for relatively equal highs/lows
    for (let i = 0; i < swings.length; i++) {
        const s1 = swings[i];

        // Check for EQH/EQL with subsequent swings
        for (let j = i + 1; j < swings.length; j++) {
            const s2 = swings[j];

            if (s1.type !== s2.type) continue;

            if (Math.abs(s1.price - s2.price) <= TOLERANCE) {
                // Found EQH or EQL
                // Check if already swept (price moved beyond it after the second swing)
                // For simplicity, we just mark it. In a real app, we check if a *later* candle swept it.

                pools.push({
                    type: s1.type === 'high' ? 'BSL' : 'SSL',
                    price: (s1.price + s2.price) / 2,
                    startIndex: s1.index,
                    endIndex: s2.index,
                    label: s1.type === 'high' ? 'EQH' : 'EQL',
                    swept: false // Simplification
                });
            }
        }

        // Also add major single swings as liquidity if they are "exposed"
        // This is a heuristic.
    }
    return pools;
}

/**
 * Identifies Breaker Blocks
 * A Breaker is a failed Order Block that resulted in a structure shift.
 * Logic: Find an OB, check if price broke through it aggressively.
 */
export function findBreakerBlocks(obs, candles) {
    const breakers = [];

    obs.forEach(ob => {
        // If OB is mitigated (touched) but then price continues through it...
        // Strictly speaking, a breaker is when an OB supports price, fails, and then price breaks structure.
        // Simplified Logic: An OB that is fully traversed by a candle body.

        if (ob.mitigated && ob.invalidated) {
            // Check if the invalidation was a strong move (displacement)
            // For now, we just flip the OB polarity and mark as breaker

            // If Bullish OB failed (price went below), it becomes a Bearish Breaker
            // If Bearish OB failed (price went above), it becomes a Bullish Breaker

            breakers.push({
                ...ob,
                type: ob.type === 'bullish' ? 'bearish' : 'bullish', // Flip type
                isBreaker: true,
                label: 'Breaker',
                // Adjust timestamps/indices to start from the break point
                startIndex: ob.mitigationIndex || ob.startIndex
            });
        }
    });

    return breakers;
}

/**
 * Identifies Key Opening Prices
 */
export function getOpeningPrices(candles) {
    const prices = [];

    candles.forEach((c, i) => {
        const date = new Date(c.timestamp);
        const minutes = date.getUTCMinutes();
        const hours = date.getUTCHours(); // UTC time

        // Midnight Open NY (00:00 EST = 05:00 UTC)
        if (hours === 5 && minutes === 0) {
            prices.push({ price: c.open, label: 'Midnight Open', index: i });
        }

        // 08:30 AM NY (08:30 EST = 13:30 UTC)
        if (hours === 13 && minutes === 30) {
            prices.push({ price: c.open, label: '08:30 Open', index: i });
        }

        // London Open (02:00 EST = 07:00 UTC)
        if (hours === 7 && minutes === 0) {
            prices.push({ price: c.open, label: 'London Open', index: i });
        }
    });

    return prices;
}

/**
 * Identifies Inversion Fair Value Gaps (IFVG)
 * An FVG that has been "violated" (closed through) and flips polarity.
 * Bullish IFVG: A Bearish FVG that price closed above. usage: Support.
 * Bearish IFVG: A Bullish FVG that price closed below. usage: Resistance.
 */
export function findInversionFVGs(fvgs, candles) {
    const ifvgs = [];

    fvgs.forEach(fvg => {
        // Only look at mitigated/invalidated FVGs
        // We need to find the specific candle that "broke" the FVG

        let broken = false;
        let breakIndex = -1;

        // Start checking from the FVG end
        const checkStartIndex = fvg.endIndex + 1;

        for (let i = checkStartIndex; i < candles.length; i++) {
            const c = candles[i];

            if (fvg.type === 'bullish') {
                // Bullish FVG (Support) -> Broken if close < bottom
                if (c.close < fvg.bottom) {
                    broken = true;
                    breakIndex = i;
                    break;
                }
            } else {
                // Bearish FVG (Resistance) -> Broken if close > top
                if (c.close > fvg.top) {
                    broken = true;
                    breakIndex = i;
                    break;
                }
            }
        }

        if (broken) {
            ifvgs.push({
                ...fvg,
                type: fvg.type === 'bullish' ? 'bearish' : 'bullish', // FLIP polarity
                isInversion: true,
                startIndex: breakIndex, // Start drawing from the break
                label: 'IFVG'
            });
        }
    });

    return ifvgs;
}

/**
 * Identifies Mitigation Blocks
 * Order Blocks that failed WITHOUT a prior liquidity sweep.
 * Distinct from Breakers (which follow a sweep).
 * Logic: Find OBs that were invalidated. If not marked as Breaker (assuming Breaker logic checks for sweep), call it Mitigation.
 * For simplicity in this codebase: Any failed OB not caught as a Breaker is a Mitigation Block.
 */
export function findMitigationBlocks(obs, breakers, candles) {
    const mitigationBlocks = [];

    // Breakers have already claimed some OBs.
    // We iterate original OBs. If invalidated AND not in breakers list...

    const breakerIDs = new Set(breakers.map(b => b.timestamp)); // Use timestamp as ID

    obs.forEach(ob => {
        if (ob.invalidated && !breakerIDs.has(ob.timestamp)) {
            mitigationBlocks.push({
                ...ob,
                type: ob.type === 'bullish' ? 'bearish' : 'bullish',
                isMitigation: true,
                label: 'Mitigation',
                startIndex: ob.mitigationIndex || ob.startIndex
            });
        }
    });

    return mitigationBlocks;
}

/**
 * Analyzing Structure Quality (Strong vs Weak)
 * Strong High: Swept Liquidity (took out a previous high) AND caused a BOS (broke structure low).
 * Weak High: Failed to break structure.
 */
export function analyzeStructureQuality(swings, structure) {
    return swings.map(swing => {
        let quality = 'Neutral';

        if (swing.type === 'high') {
            // Check if it caused a BOS (Bearish Break after this swing)
            const causedBOS = structure.find(s => s.type === 'bearish' && s.swingIndex > swing.index && s.swingIndex < swing.index + 20); // Heuristic range

            // Check if it took liquidity (swings[i].price > swings[i-2].price etc - simplified)
            // Or if it is a "Turtle Soup" high

            if (causedBOS) {
                quality = 'Strong';
            } else {
                quality = 'Weak'; // Likely target
            }
        } else {
            // Low
            const causedBOS = structure.find(s => s.type === 'bullish' && s.swingIndex > swing.index);
            if (causedBOS) {
                quality = 'Strong';
            } else {
                quality = 'Weak';
            }
        }

        return { ...swing, quality };
    });
}

/**
 * Detect Turtle Soup (False Breakout)
 * Price sweeps a Key High/Low but closes back inside range.
 */
export function detectTurtleSoup(candles, swings) {
    const signals = [];
    if (swings.length < 5) return signals;

    // Look at recent price action (last 10 candles)
    // Did we sweep a swing point from N candles ago?

    const recentCandles = candles.slice(-10);
    const lastCandle = recentCandles[recentCandles.length - 1];
    if (!lastCandle) return signals;

    const TOLERANCE = 0.0002;

    swings.forEach(swing => {
        // Ignore swings that are too recent (part of current leg)
        if (swing.index > candles.length - 10) return;

        // Bullish Turtle Soup (Sweep Low)
        if (swing.type === 'low') {
            // Did any recent candle wick below this low?
            const sweepCandle = recentCandles.find(c => c.low < swing.price && c.close > swing.price);

            if (sweepCandle) {
                // Potential Turtle Soup
                // Confirm invalidation? (Close > swing.price is the confirmation)
                signals.push({
                    index: candles.indexOf(sweepCandle),
                    price: sweepCandle.low,
                    type: 'buy',
                    strategy: 'Turtle Soup',
                    timeframe: 'Any',
                    explanation: 'Liquidity Sweep of Swing Low with immediate reclaim (False Break).'
                });
            }
        }

        // Bearish Turtle Soup (Sweep High)
        if (swing.type === 'high') {
            const sweepCandle = recentCandles.find(c => c.high > swing.price && c.close < swing.price); // Wicks above, closes below

            if (sweepCandle) {
                signals.push({
                    index: candles.indexOf(sweepCandle),
                    price: sweepCandle.high,
                    type: 'sell',
                    strategy: 'Turtle Soup',
                    timeframe: 'Any',
                    explanation: 'Liquidity Sweep of Swing High with immediate rejection (False Break).'
                });
            }
        }
    });

    return signals; // Deduplicate in UI if needed
}

/**
 * Institutional Reference Points (IRPs)
 * Previous Day High/Low (PDH/PDL)
 * Simple calculation assuming Daily candles or aggregating M15 data.
 * Since we only have 'candles' array (likely M15/H1), we need to group by Day.
 */
export function calculateIRPs(candles) {
    const irps = [];
    if (candles.length === 0) return irps;

    // Group by Day (UTC)
    const days = {};
    candles.forEach((c, i) => {
        const date = new Date(c.timestamp).toISOString().split('T')[0];
        if (!days[date]) days[date] = { high: -Infinity, low: Infinity, start: i, end: i };

        days[date].high = Math.max(days[date].high, c.high);
        days[date].low = Math.min(days[date].low, c.low);
        days[date].end = i;
    });

    // Convert to array and sort
    const sortedDays = Object.keys(days).sort();

    // Need at least 2 days to have "Previous Day"
    if (sortedDays.length < 2) return irps;

    const prevDayKey = sortedDays[sortedDays.length - 2];
    const prevDay = days[prevDayKey];

    irps.push({ price: prevDay.high, label: 'PDH', type: 'resistance' });
    irps.push({ price: prevDay.low, label: 'PDL', type: 'support' });

    return irps;
}

/**
 * Detects Advanced Setup Models
 * 1. Silver Bullet (Time + FVG)
 * 2. 2022 Mentorship Model (Sweep + MSS + FVG)
 */
export function detectAdvancedSetups(candles, fvgs, swings, structure) {
    const signals = [];

    // Silver Bullet Logic
    // 10-11 AM EST (15-16 UTC) or 2-3 PM EST (19-20 UTC)
    // Find FVG created in this window

    fvgs.forEach(fvg => {
        // Find candle that created the FVG (the first candle of the gap)
        const candle = candles[fvg.startIndex];
        if (!candle) return;

        const date = new Date(candle.timestamp);
        const hour = date.getUTCHours();

        // Check Time Window (UTC for EST times)
        const isAMSession = hour === 15; // 10 AM EST
        const isPMSession = hour === 19; // 2 PM EST

        if (isAMSession || isPMSession) {
            signals.push({
                index: fvg.startIndex,
                price: fvg.type === 'bullish' ? fvg.top : fvg.bottom,
                type: fvg.type === 'bullish' ? 'buy' : 'sell',
                strategy: 'Silver Bullet',
                timeframe: 'M15/H1', // Heuristic label, ideally passed in
                explanation: `Fair Value Gap formed during the ${isAMSession ? 'AM' : 'PM'} Silver Bullet window (10-11 AM / 2-3 PM NY). Algorithmically high probability time.`
            });
        }
    });

    // 2022 Model Logic
    // Sequence: Liquidity Sweep -> MSS -> FVG
    // Iterate structure shifts (MSS/BOS)

    structure.forEach(event => {
        // 1. Look for a Swing Sweep *before* this MSS
        // Find a swing of the SAME type that was swept recently?
        // Actually, 2022 Model: Price sweeps a High (Liquidity), then breaks Low (MSS).

        // If MSS is Bearish (broke a low), look for a recent Sweep of a High
        if (event.type === 'bearish') {
            const recentHighs = swings.filter(s => s.index < event.index && s.type === 'high');
            if (recentHighs.length > 0) {
                // Check if this high swept a previous high? Or just if price went above a key level?
                // Simplification: If this structure shift was preceded by a "Stop Hunt" (wick above high)

                // 2. Look for FVG *after* or *during* the MSS leg
                const associatedFVG = fvgs.find(f => f.startIndex >= event.swingIndex && f.startIndex <= event.index + 5 && f.type === 'bearish');

                if (associatedFVG) {
                    signals.push({
                        index: associatedFVG.startIndex,
                        price: associatedFVG.bottom,
                        type: 'sell',
                        strategy: '2022 Model',
                        timeframe: 'Any',
                        explanation: 'Bearish Reversal: Liquidity Sweep followed by a Market Structure Shift and FVG displacement.'
                    });
                }
            }
        }

        // Bullish Case
        if (event.type === 'bullish') {
            const associatedFVG = fvgs.find(f => f.startIndex >= event.swingIndex && f.startIndex <= event.index + 5 && f.type === 'bullish');
            if (associatedFVG) {
                signals.push({
                    index: associatedFVG.startIndex,
                    price: associatedFVG.top,
                    type: 'buy',
                    strategy: '2022 Model',
                    timeframe: 'Any',
                    explanation: 'Bullish Reversal: Liquidity Sweep followed by a Market Structure Shift and FVG displacement.'
                });
            }
        }
    });

    return signals;
}

// ============================================================================
// ADVANCED ICT VOL 2 STRATEGIES
// ============================================================================

/**
 * Finds New Week Opening Gap (NWOG)
 * Gap between Friday close and Sunday open
 */
export function findNWOG(candles) {
    const nwogs = [];
    if (candles.length < 2) return nwogs;

    for (let i = 1; i < candles.length; i++) {
        const current = candles[i];
        const prev = candles[i - 1];

        const currentDate = new Date(current.timestamp);
        const prevDate = new Date(prev.timestamp);

        // Check if transition from Friday to Sunday/Monday (new week)
        const prevDay = prevDate.getUTCDay(); // 0=Sun, 5=Fri, 6=Sat
        const currDay = currentDate.getUTCDay();

        // Friday (5) to Sunday (0) or Monday (1)
        if (prevDay === 5 && (currDay === 0 || currDay === 1)) {
            const gapSize = Math.abs(current.open - prev.close);
            if (gapSize > 0.0001) {
                const top = Math.max(current.open, prev.close);
                const bottom = Math.min(current.open, prev.close);
                const ce50 = (top + bottom) / 2;

                // Calculate fill probability based on gap size (pips)
                const gapPips = gapSize / 0.0001;
                let fillProbability = 95;
                if (gapPips > 50) fillProbability = 60;
                else if (gapPips > 20) fillProbability = 85;

                nwogs.push({
                    type: 'NWOG',
                    startPrice: prev.close,
                    endPrice: current.open,
                    gapSize,
                    ce50,
                    top,
                    bottom,
                    fillProbability,
                    startIndex: i - 1,
                    endIndex: i,
                    isActive: true,
                    direction: current.open > prev.close ? 'up' : 'down',
                });
            }
        }
    }

    // Check if gaps have been filled
    nwogs.forEach(gap => {
        for (let i = gap.endIndex + 1; i < candles.length; i++) {
            const c = candles[i];
            if (gap.direction === 'up' && c.low <= gap.bottom) {
                gap.isActive = false;
                gap.fillIndex = i;
                break;
            } else if (gap.direction === 'down' && c.high >= gap.top) {
                gap.isActive = false;
                gap.fillIndex = i;
                break;
            }
        }
    });

    return nwogs;
}

/**
 * Finds New Day Opening Gap (NDOG)
 */
export function findNDOG(candles) {
    const ndogs = [];
    if (candles.length < 2) return ndogs;

    for (let i = 1; i < candles.length; i++) {
        const current = candles[i];
        const prev = candles[i - 1];

        const currentDate = new Date(current.timestamp);
        const prevDate = new Date(prev.timestamp);

        const prevDayNum = prevDate.getUTCDate();
        const currDayNum = currentDate.getUTCDate();

        if (prevDayNum !== currDayNum) {
            const gapSize = Math.abs(current.open - prev.close);
            if (gapSize > 0.0001) {
                const top = Math.max(current.open, prev.close);
                const bottom = Math.min(current.open, prev.close);
                const ce50 = (top + bottom) / 2;

                const gapPips = gapSize / 0.0001;
                let fillProbability = 90;
                if (gapPips > 50) fillProbability = 60;
                else if (gapPips > 20) fillProbability = 80;

                ndogs.push({
                    type: 'NDOG',
                    startPrice: prev.close,
                    endPrice: current.open,
                    gapSize,
                    ce50,
                    top,
                    bottom,
                    fillProbability,
                    startIndex: i - 1,
                    endIndex: i,
                    isActive: true,
                    direction: current.open > prev.close ? 'up' : 'down',
                });
            }
        }
    }

    ndogs.forEach(gap => {
        for (let i = gap.endIndex + 1; i < candles.length; i++) {
            const c = candles[i];
            if (gap.direction === 'up' && c.low <= gap.bottom) {
                gap.isActive = false;
                gap.fillIndex = i;
                break;
            } else if (gap.direction === 'down' && c.high >= gap.top) {
                gap.isActive = false;
                gap.fillIndex = i;
                break;
            }
        }
    });

    return ndogs;
}

/**
 * Detects Trendlines with 3+ touch points
 */
export function detectTrendlines(swings) {
    const trendlines = [];
    if (swings.length < 3) return trendlines;

    const highs = swings.filter(s => s.type === 'high');
    const lows = swings.filter(s => s.type === 'low');

    // Simplified trendline detection
    for (let i = 0; i < lows.length - 2; i++) {
        const touchPoints = [lows[i]];
        for (let j = i + 1; j < Math.min(lows.length, i + 5); j++) {
            const priceDiff = Math.abs(lows[j].price - lows[i].price);
            if (priceDiff < 0.002) {
                touchPoints.push(lows[j]);
            }
        }

        if (touchPoints.length >= 3) {
            trendlines.push({
                type: 'ascending',
                touchPoints,
                isViolated: false,
            });
        }
    }

    for (let i = 0; i < highs.length - 2; i++) {
        const touchPoints = [highs[i]];
        for (let j = i + 1; j < Math.min(highs.length, i + 5); j++) {
            const priceDiff = Math.abs(highs[j].price - highs[i].price);
            if (priceDiff < 0.002) {
                touchPoints.push(highs[j]);
            }
        }

        if (touchPoints.length >= 3) {
            trendlines.push({
                type: 'descending',
                touchPoints,
                isViolated: false,
            });
        }
    }

    return trendlines;
}

/**
 * Detects Balanced Price Ranges (BPR)
 */
export function detectBPR(candles, fvgs, minDuration = 8) {
    const bprs = [];
    if (candles.length < minDuration) return bprs;

    for (let i = 0; i < candles.length - minDuration; i++) {
        const window = candles.slice(i, i + minDuration);
        const high = Math.max(...window.map(c => c.high));
        const low = Math.min(...window.map(c => c.low));
        const midpoint = (high + low) / 2;
        const range = high - low;
        const avgRange = window.reduce((sum, c) => sum + (c.high - c.low), 0) / window.length;

        if (range < avgRange * 3) {
            const hasFVG = fvgs.some(fvg =>
                fvg.startIndex >= i && fvg.startIndex < i + minDuration
            );

            if (!hasFVG) {
                let crossings = 0;
                for (let j = 1; j < window.length; j++) {
                    if ((window[j - 1].close < midpoint && window[j].close > midpoint) ||
                        (window[j - 1].close > midpoint && window[j].close < midpoint)) {
                        crossings++;
                    }
                }

                if (crossings >= 2) {
                    bprs.push({
                        startIndex: i,
                        endIndex: i + minDuration - 1,
                        high,
                        low,
                        midpoint,
                    });
                }
            }
        }
    }

    return bprs;
}

/**
 * Detects Opening Price Range (OPR)
 */
export function detectOPR(candles) {
    const oprs = [];
    let currentOPR = null;

    candles.forEach((c, i) => {
        const date = new Date(c.timestamp);
        const hour = date.getUTCHours();
        const minute = date.getUTCMinutes();

        // London OPR (8:00-9:00 UTC)
        if (hour === 8 && minute === 0) {
            currentOPR = {
                type: 'London',
                high: c.high,
                low: c.low,
                startIndex: i,
                endIndex: i,
            };
        } else if (currentOPR && currentOPR.type === 'London' && hour === 8) {
            currentOPR.high = Math.max(currentOPR.high, c.high);
            currentOPR.low = Math.min(currentOPR.low, c.low);
            currentOPR.endIndex = i;
        } else if (currentOPR && currentOPR.type === 'London' && hour === 9 && minute === 0) {
            oprs.push(currentOPR);
            currentOPR = null;
        }

        // NY OPR (14:30-15:30 UTC)
        if (hour === 14 && minute === 30) {
            currentOPR = {
                type: 'NY',
                high: c.high,
                low: c.low,
                startIndex: i,
                endIndex: i,
            };
        } else if (currentOPR && currentOPR.type === 'NY' && hour === 14) {
            currentOPR.high = Math.max(currentOPR.high, c.high);
            currentOPR.low = Math.min(currentOPR.low, c.low);
            currentOPR.endIndex = i;
        } else if (currentOPR && currentOPR.type === 'NY' && hour === 15 && minute === 30) {
            oprs.push(currentOPR);
            currentOPR = null;
        }
    });

    return oprs;
}

/**
 * Detects Institutional Candle Patterns
 */
export function detectInstitutionalCandles(candles) {
    const institutionalCandles = [];

    candles.forEach((c, i) => {
        const range = c.high - c.low;
        if (range === 0) return;

        const upperWick = c.high - Math.max(c.open, c.close);
        const lowerWick = Math.min(c.open, c.close) - c.low;

        // Bullish IC
        if (lowerWick > range * 0.6 && c.close > c.low + range * 0.75) {
            institutionalCandles.push({
                index: i,
                type: 'bullish',
                price: c.low,
            });
        }

        // Bearish IC
        if (upperWick > range * 0.6 && c.close < c.high - range * 0.75) {
            institutionalCandles.push({
                index: i,
                type: 'bearish',
                price: c.high,
            });
        }
    });

    return institutionalCandles;
}

/**
 * Classifies Weekly Profile
 */
export function classifyWeeklyProfile(candles) {
    const weeklyLabels = [];

    candles.forEach((c, i) => {
        const day = new Date(c.timestamp).getUTCDay();
        let role = '';

        switch (day) {
            case 1: role = 'Judas Swing'; break;
            case 2: role = 'Direction Day'; break;
            case 3: role = 'Retracement'; break;
            case 4: role = 'Expansion'; break;
            case 5: role = 'Consolidation'; break;
        }

        if (role) {
            weeklyLabels.push({ index: i, day, role });
        }
    });

    return weeklyLabels;
}

/**
 * Gets Quarterly Theory Info
 */
export function getQuarterInfo(candles) {
    const quarterlyData = [];

    candles.forEach((c, i) => {
        const month = new Date(c.timestamp).getUTCMonth();
        const quarter = Math.floor(month / 3) + 1;
        const monthRole = month % 3 === 0 ? 'accumulation' : (month % 3 === 1 ? 'expansion' : 'distribution');

        let seasonalBias = 'neutral';
        if (month === 0) seasonalBias = 'bullish';
        if (month === 4 || month === 8) seasonalBias = 'bearish';
        if (month === 10 || month === 11) seasonalBias = 'bullish';

        quarterlyData.push({ index: i, quarter, monthRole, seasonalBias });
    });

    return quarterlyData;
}

/**
 * Detects Confluence Zones
 */
export function detectConfluenceZones(candles, allPDArrays) {
    const confluenceZones = [];
    const recent = candles.slice(-50);

    recent.forEach((c, idx) => {
        const i = candles.length - recent.length + idx;
        const price = c.close;
        const elements = [];
        const TOLERANCE = 0.001;

        // Check all PD arrays
        if (allPDArrays.fvgs) {
            allPDArrays.fvgs.forEach(fvg => {
                if (price >= fvg.bottom - TOLERANCE && price <= fvg.top + TOLERANCE) {
                    elements.push('FVG');
                }
            });
        }

        if (allPDArrays.obs) {
            allPDArrays.obs.forEach(ob => {
                if (price >= ob.bottom - TOLERANCE && price <= ob.top + TOLERANCE) {
                    elements.push('OB');
                }
            });
        }

        if (allPDArrays.gaps) {
            allPDArrays.gaps.forEach(gap => {
                if (Math.abs(price - gap.ce50) < TOLERANCE) {
                    elements.push('Gap');
                }
            });
        }

        const uniqueElements = [...new Set(elements)];

        if (uniqueElements.length >= 3) {
            confluenceZones.push({
                centerIndex: i,
                centerPrice: price,
                elements: uniqueElements,
                confluenceCount: uniqueElements.length,
                confidenceLevel: uniqueElements.length >= 5 ? 'super' : 'high',
            });
        }
    });

    return confluenceZones;
}

// ============================================================================
// SIGNAL GENERATION FOR VOL 2 STRATEGIES
// ============================================================================

/**
 * Generate Gap Fill Signals (NWOG/NDOG)
 */
export function generateGapFillSignals(candles, gaps) {
    const signals = [];
    if (!gaps || gaps.length === 0) return signals;

    const currentPrice = candles[candles.length - 1].close;
    const currentIndex = candles.length - 1;

    gaps.forEach(gap => {
        if (!gap.isActive) return; // Skip filled gaps

        const distanceFromCE = Math.abs(currentPrice - gap.ce50);
        const gapRange = gap.top - gap.bottom;
        const proximityPercent = (distanceFromCE / gapRange) * 100;

        // Generate signal when within 20% proximity of CE50
        if (proximityPercent <= 20) {
            const isBullish = gap.direction === 'down'; // Gap down = bullish fill
            const entry = gap.ce50;
            const stop = isBullish ? gap.bottom - 0.0010 : gap.top + 0.0010; // 10 pip buffer
            const target = isBullish ? gap.top * 0.9 + gap.bottom * 0.1 : gap.bottom * 0.9 + gap.top * 0.1; // 90% fill
            const risk = Math.abs(entry - stop);
            const reward = Math.abs(target - entry);
            const rr = reward / risk;

            signals.push({
                index: currentIndex,
                price: entry,
                type: isBullish ? 'buy' : 'sell',
                strategy: `${gap.type} Gap Fill`,
                timeframe: 'Daily/Weekly',
                entry,
                stopLoss: stop,
                takeProfit: target,
                riskReward: rr.toFixed(2),
                confidence: gap.fillProbability >= 90 ? 'HIGH' : 'MEDIUM',
                explanation: `${isBullish ? 'Bullish' : 'Bearish'} ${gap.type} gap fill setup. Entry at 50% CE (${entry.toFixed(5)}), targeting ${gap.fillProbability}% probability ${isBullish ? 'upside' : 'downside'} fill. RR: 1:${rr.toFixed(1)}`
            });
        }
    });

    return signals;
}

/**
 * Generate Confluence Zone Entry Signals
 */
export function generateConfluenceSignals(candles, confluenceZones, fvgs, obs) {
    const signals = [];
    if (!confluenceZones || confluenceZones.length === 0) return signals;

    const currentPrice = candles[candles.length - 1].close;

    confluenceZones.forEach(cz => {
        // Determine direction based on majority PD array type
        let bullishCount = 0;
        let bearishCount = 0;

        // Check FVGs
        fvgs?.forEach(fvg => {
            if (Math.abs(fvg.top - cz.centerPrice) < 0.001 || Math.abs(fvg.bottom - cz.centerPrice) < 0.001) {
                if (fvg.type === 'bullish') bullishCount++;
                else bearishCount++;
            }
        });

        // Check OBs
        obs?.forEach(ob => {
            if (Math.abs(ob.top - cz.centerPrice) < 0.001 || Math.abs(ob.bottom - cz.centerPrice) < 0.001) {
                if (ob.type === 'bullish') bullishCount++;
                else bearishCount++;
            }
        });

        const isBullish = bullishCount > bearishCount;
        const entry = cz.centerPrice;
        const stop = isBullish ? entry - 0.0010 : entry + 0.0010; // 10 pips

        // Find next opposing liquidity (simplified - use 50 pip projection)
        const target = isBullish ? entry + 0.0050 : entry - 0.0050;
        const risk = Math.abs(entry - stop);
        const reward = Math.abs(target - entry);
        const rr = reward / risk;

        // Map confidence
        let confidenceScore = 'MEDIUM';
        if (cz.confluenceCount === 3) confidenceScore = 'HIGH';
        if (cz.confluenceCount === 4) confidenceScore = 'VERY HIGH';
        if (cz.confluenceCount >= 5) confidenceScore = 'INSTITUTIONAL';

        signals.push({
            index: cz.centerIndex,
            price: entry,
            type: isBullish ? 'buy' : 'sell',
            strategy: 'Confluence Zone',
            timeframe: 'Multi',
            entry,
            stopLoss: stop,
            takeProfit: target,
            riskReward: rr.toFixed(2),
            confidence: confidenceScore,
            explanation: `${isBullish ? 'Bullish' : 'Bearish'} confluence with ${cz.confluenceCount} overlapping PD arrays (${cz.elements.join(', ')}). ${cz.confidenceLevel.toUpperCase()} confidence zone. RR: 1:${rr.toFixed(1)}`
        });
    });

    return signals;
}

/**
 * Generate Trendline Reversal Signals
 */
export function generateTrendlineSignals(candles, trendlines, fvgs, swings, structure) {
    const signals = [];
    if (!trendlines || trendlines.length === 0) return signals;

    const recentCandles = candles.slice(-20);
    const currentIndex = candles.length - 1;

    trendlines.forEach(tl => {
        if (tl.touchPoints.length < 3) return;

        const lastTouch = tl.touchPoints[tl.touchPoints.length - 1];
        const isAscending = tl.type === 'ascending';

        // Check for violation in recent candles
        recentCandles.forEach((c, idx) => {
            const realIdx = candles.length - recentCandles.length + idx;

            // Ascending trendline violation = sweep below then close above
            if (isAscending && c.low < lastTouch.price && c.close > lastTouch.price) {
                // Look for MSS confirmation
                const hasMSS = structure?.some(s => s.index >= realIdx && s.index <= realIdx + 5 && s.type === 'bullish');

                if (hasMSS) {
                    // Find FVG created during reversal
                    const reversalFVG = fvgs?.find(fvg =>
                        fvg.startIndex >= realIdx &&
                        fvg.startIndex <= realIdx + 3 &&
                        fvg.type === 'bullish'
                    );

                    const entry = reversalFVG ? (reversalFVG.top + reversalFVG.bottom) / 2 : c.close;
                    const stop = c.low - 0.0010;
                    const target = entry + Math.abs(entry - stop) * 3; // 1:3 RR minimum
                    const rr = 3;

                    signals.push({
                        index: realIdx,
                        price: entry,
                        type: 'buy',
                        strategy: 'Trendline Reversal',
                        timeframe: 'Any',
                        entry,
                        stopLoss: stop,
                        takeProfit: target,
                        riskReward: rr.toFixed(2),
                        confidence: 'HIGH',
                        explanation: `Bullish trendline liquidity trap. Ascending trendline violated then price rejected back above with MSS confirmation. Entry at ${reversalFVG ? 'FVG' : 'reversal'} level. RR: 1:${rr}`
                    });
                }
            }

            // Descending trendline violation = sweep above then close below
            if (!isAscending && c.high > lastTouch.price && c.close < lastTouch.price) {
                const hasMSS = structure?.some(s => s.index >= realIdx && s.index <= realIdx + 5 && s.type === 'bearish');

                if (hasMSS) {
                    const reversalFVG = fvgs?.find(fvg =>
                        fvg.startIndex >= realIdx &&
                        fvg.startIndex <= realIdx + 3 &&
                        fvg.type === 'bearish'
                    );

                    const entry = reversalFVG ? (reversalFVG.top + reversalFVG.bottom) / 2 : c.close;
                    const stop = c.high + 0.0010;
                    const target = entry - Math.abs(stop - entry) * 3;
                    const rr = 3;

                    signals.push({
                        index: realIdx,
                        price: entry,
                        type: 'sell',
                        strategy: 'Trendline Reversal',
                        timeframe: 'Any',
                        entry,
                        stopLoss: stop,
                        takeProfit: target,
                        riskReward: rr.toFixed(2),
                        confidence: 'HIGH',
                        explanation: `Bearish trendline liquidity trap. Descending trendline violated then price rejected back below with MSS confirmation. Entry at ${reversalFVG ? 'FVG' : 'reversal'} level. RR: 1:${rr}`
                    });
                }
            }
        });
    });

    return signals;
}

/**
 * Generate BPR Continuation Signals
 */
export function generateBPRSignals(candles, bprs) {
    const signals = [];
    if (!bprs || bprs.length === 0) return signals;

    const currentPrice = candles[candles.length - 1].close;
    const currentIndex = candles.length - 1;

    bprs.forEach(bpr => {
        // Check if price is re-entering BPR from outside
        for (let i = bpr.endIndex + 1; i < candles.length; i++) {
            const c = candles[i];
            const prevC = candles[i - 1];

            // Bullish: Was above BPR, re-enters
            if (prevC.close > bpr.high && c.close >= bpr.low && c.close <= bpr.high) {
                const entry = c.close;
                const stop = bpr.low - 0.0005;
                const target = bpr.high + (bpr.high - bpr.low) * 0.5; // Project 0.5x range
                const risk = Math.abs(entry - stop);
                const reward = Math.abs(target - entry);
                const rr = reward / risk;

                signals.push({
                    index: i,
                    price: entry,
                    type: 'buy',
                    strategy: 'BPR Continuation',
                    timeframe: 'M15-H1',
                    entry,
                    stopLoss: stop,
                    takeProfit: target,
                    riskReward: rr.toFixed(2),
                    confidence: 'MEDIUM',
                    explanation: `Bullish BPR continuation. Price re-entered balanced range from above, expecting fast pass-through to upside. RR: 1:${rr.toFixed(1)}`
                });
                break;
            }

            // Bearish: Was below BPR, re-enters
            if (prevC.close < bpr.low && c.close >= bpr.low && c.close <= bpr.high) {
                const entry = c.close;
                const stop = bpr.high + 0.0005;
                const target = bpr.low - (bpr.high - bpr.low) * 0.5;
                const risk = Math.abs(stop - entry);
                const reward = Math.abs(entry - target);
                const rr = reward / risk;

                signals.push({
                    index: i,
                    price: entry,
                    type: 'sell',
                    strategy: 'BPR Continuation',
                    timeframe: 'M15-H1',
                    entry,
                    stopLoss: stop,
                    takeProfit: target,
                    riskReward: rr.toFixed(2),
                    confidence: 'MEDIUM',
                    explanation: `Bearish BPR continuation. Price re-entered balanced range from below, expecting fast pass-through to downside. RR: 1:${rr.toFixed(1)}`
                });
                break;
            }
        }
    });

    return signals;
}

/**
 * Generate OPR Breakout Signals
 */
export function generateOPRSignals(candles, oprs) {
    const signals = [];
    if (!oprs || oprs.length === 0) return signals;

    oprs.forEach(opr => {
        // Check for breakouts within 2 hours (~8 candles on M15)
        const scanEnd = Math.min(candles.length - 1, opr.endIndex + 8);

        for (let i = opr.endIndex + 1; i <= scanEnd; i++) {
            const c = candles[i];

            // Bullish breakout
            if (c.close > opr.high) {
                const oprRange = opr.high - opr.low;
                const entry = c.close;
                const stop = opr.low;
                const target = opr.high + oprRange * 1.5; // 1.5x projection
                const risk = Math.abs(entry - stop);
                const reward = Math.abs(target - entry);
                const rr = reward / risk;

                signals.push({
                    index: i,
                    price: entry,
                    type: 'buy',
                    strategy: `${opr.type} OPR Breakout`,
                    timeframe: 'H1',
                    entry,
                    stopLoss: stop,
                    takeProfit: target,
                    riskReward: rr.toFixed(2),
                    confidence: 'HIGH',
                    explanation: `Bullish ${opr.type} OPR breakout confirmed. Price closed above opening range high. Targeting 1.5x OPR projection. RR: 1:${rr.toFixed(1)}`
                });
                break;
            }

            // Bearish breakout
            if (c.close < opr.low) {
                const oprRange = opr.high - opr.low;
                const entry = c.close;
                const stop = opr.high;
                const target = opr.low - oprRange * 1.5;
                const risk = Math.abs(stop - entry);
                const reward = Math.abs(entry - target);
                const rr = reward / risk;

                signals.push({
                    index: i,
                    price: entry,
                    type: 'sell',
                    strategy: `${opr.type} OPR Breakout`,
                    timeframe: 'H1',
                    entry,
                    stopLoss: stop,
                    takeProfit: target,
                    riskReward: rr.toFixed(2),
                    confidence: 'HIGH',
                    explanation: `Bearish ${opr.type} OPR breakout confirmed. Price closed below opening range low. Targeting 1.5x OPR projection. RR: 1:${rr.toFixed(1)}`
                });
                break;
            }
        }
    });

    return signals;
}

/**
 * Generate Institutional Candle Confirmation Signals
 */
export function generateInstitutionalCandleSignals(candles, institutionalCandles, obs, fvgs) {
    const signals = [];
    if (!institutionalCandles || institutionalCandles.length === 0) return signals;

    institutionalCandles.forEach(ic => {
        // Check if IC appears at a PD array
        const atPDArray = obs?.some(ob =>
            Math.abs(ic.price - ob.bottom) < 0.001 ||
            Math.abs(ic.price - ob.top) < 0.001
        ) || fvgs?.some(fvg =>
            Math.abs(ic.price - fvg.bottom) < 0.001 ||
            Math.abs(ic.price - fvg.top) < 0.001
        );

        if (atPDArray) {
            const candle = candles[ic.index];
            const isBullish = ic.type === 'bullish';
            const entry = candle.close;
            const stop = isBullish ? candle.low - 0.0005 : candle.high + 0.0005;
            const risk = Math.abs(entry - stop);
            const target = isBullish ? entry + risk * 2.5 : entry - risk * 2.5; // 1:2.5 RR
            const rr = 2.5;

            signals.push({
                index: ic.index,
                price: entry,
                type: isBullish ? 'buy' : 'sell',
                strategy: 'Institutional Candle',
                timeframe: 'Any',
                entry,
                stopLoss: stop,
                takeProfit: target,
                riskReward: rr.toFixed(2),
                confidence: 'HIGH',
                explanation: `${isBullish ? 'Bullish' : 'Bearish'} Institutional Candle at PD Array support/resistance. Long wick with rejection confirms ${isBullish ? 'accumulation' : 'distribution'}. RR: 1:${rr}`
            });
        }
    });

    return signals;
}

/**
 * Apply Weekly Profile Bias Filter
 */
export function applyWeeklyBias(signals, weeklyProfile, currentIndex) {
    if (!weeklyProfile || weeklyProfile.length === 0) return signals;

    // Find current day's profile
    const currentDay = weeklyProfile.find(wp => wp.index === currentIndex);
    if (!currentDay) return signals;

    return signals.map(signal => {
        let adjustedConfidence = signal.confidence;
        let biasNote = '';

        switch (currentDay.role) {
            case 'Judas Swing':
                // Monday: Reduce confidence
                adjustedConfidence = adjustConfidence(signal.confidence, -1);
                biasNote = ' [Monday: Low confidence, manipulation day]';
                break;
            case 'Direction Day':
                // Tuesday: Increase trend-aligned trades
                if (signal.strategy.includes('Trend') || signal.strategy.includes('OPR')) {
                    adjustedConfidence = adjustConfidence(signal.confidence, +1);
                    biasNote = ' [Tuesday: Direction day, high confidence]';
                }
                break;
            case 'Retracement':
                // Wednesday: Favor counter-trend
                if (signal.strategy.includes('Confluence') || signal.strategy.includes('Gap')) {
                    adjustedConfidence = adjustConfidence(signal.confidence, +1);
                    biasNote = ' [Wednesday: Retracement day, good for pullbacks]';
                }
                break;
            case 'Expansion':
                // Thursday: Favor breakouts
                if (signal.strategy.includes('OPR') || signal.strategy.includes('BPR')) {
                    adjustedConfidence = adjustConfidence(signal.confidence, +1);
                    biasNote = ' [Thursday: Expansion day, good for breakouts]';
                }
                break;
            case 'Consolidation':
                // Friday: Reduce confidence
                adjustedConfidence = adjustConfidence(signal.confidence, -1);
                biasNote = ' [Friday: Avoid new positions]';
                break;
        }

        return {
            ...signal,
            confidence: adjustedConfidence,
            explanation: signal.explanation + biasNote
        };
    });
}

/**
 * Apply Quarterly Theory Bias
 */
export function applyQuarterlyBias(signals, quarterlyInfo, currentIndex) {
    if (!quarterlyInfo || quarterlyInfo.length === 0) return signals;

    const currentQuarter = quarterlyInfo.find(qi => qi.index === currentIndex);
    if (!currentQuarter) return signals;

    return signals.map(signal => {
        let biasNote = '';
        let adjustedConfidence = signal.confidence;

        // Month role adjustment
        if (currentQuarter.monthRole === 'accumulation') {
            biasNote += ' [Q Month 1: Reversal risk, use smaller size]';
            adjustedConfidence = adjustConfidence(signal.confidence, -1);
        } else if (currentQuarter.monthRole === 'expansion') {
            biasNote += ' [Q Month 2: Expansion, full size recommended]';
            adjustedConfidence = adjustConfidence(signal.confidence, +1);
        } else {
            biasNote += ' [Q Month 3: Distribution, reduce risk]';
        }

        // Seasonal bias
        if (currentQuarter.seasonalBias === 'bullish' && signal.type === 'buy') {
            biasNote += ' [Seasonal: Bullish]';
            adjustedConfidence = adjustConfidence(adjustedConfidence, +1);
        } else if (currentQuarter.seasonalBias === 'bearish' && signal.type === 'sell') {
            biasNote += ' [Seasonal: Bearish]';
            adjustedConfidence = adjustConfidence(adjustedConfidence, +1);
        }

        return {
            ...signal,
            confidence: adjustedConfidence,
            explanation: signal.explanation + biasNote
        };
    });
}

/**
 * Helper: Adjust confidence level
 */
function adjustConfidence(current, delta) {
    const levels = ['LOW', 'MEDIUM', 'HIGH', 'VERY HIGH', 'INSTITUTIONAL'];
    const currentIdx = levels.indexOf(current);
    if (currentIdx === -1) return current;

    const newIdx = Math.max(0, Math.min(levels.length - 1, currentIdx + delta));
    return levels[newIdx];
}

// ============================================================================
// UMAR PUNJABI GOLD STRATEGY (London Session Breakout)
// ============================================================================

/**
 * Detect Asia Session (00:00-07:00 UTC)
 * Establishes liquidity levels for sweep detection
 */
export function detectAsiaSession(candles) {
    const sessions = [];
    let currentSession = null;

    candles.forEach((c, i) => {
        const date = new Date(c.timestamp);
        const hour = date.getUTCHours();

        // Asia session: 00:00-07:00 UTC
        if (hour === 0 && !currentSession) {
            currentSession = {
                startIndex: i,
                high: c.high,
                low: c.low,
                startTime: c.timestamp
            };
        }

        if (currentSession) {
            // Update high/low
            currentSession.high = Math.max(currentSession.high, c.high);
            currentSession.low = Math.min(currentSession.low, c.low);

            // End at 07:00 UTC
            if (hour === 7) {
                currentSession.endIndex = i;
                currentSession.endTime = c.timestamp;
                sessions.push(currentSession);
                currentSession = null;
            }
        }
    });

    return sessions;
}

/**
 * Detect Pre-London Window (05:00-07:00 UTC - 2 hours before London open)
 * Monitor for Asia High/Low liquidity sweeps
 */
export function detectPreLondonWindow(candles, asiaSession) {
    if (!asiaSession) return null;

    const window = {
        startIndex: null,
        endIndex: null,
        asiaHighSwept: false,
        asiaLowSwept: false,
        sweepIndex: null,
        sweepDirection: null,
        sweepPrice: null
    };

    // Find Pre-London window: 05:00-07:00 UTC
    for (let i = asiaSession.endIndex - 1; i >= asiaSession.startIndex; i--) {
        const date = new Date(candles[i].timestamp);
        const hour = date.getUTCHours();

        if (hour === 5 && window.startIndex === null) {
            window.startIndex = i;
        }
        if (hour === 7) {
            window.endIndex = i;
            break;
        }
    }

    if (!window.startIndex || !window.endIndex) return null;

    // Check for liquidity sweeps in Pre-London window
    for (let i = window.startIndex; i <= window.endIndex; i++) {
        const c = candles[i];

        // Check Asia High sweep (Any move above Asia High is a potential liquidity grab)
        // We rely on the subsequent BOS to confirm rejection vs breakout.
        if (c.high > asiaSession.high) {
            window.asiaHighSwept = true;
            window.sweepDirection = 'high';
            window.sweepIndex = i;
            window.sweepPrice = c.high;
            break; // First sweep is enough to activate the idea
        }

        // Check Asia Low sweep
        if (c.low < asiaSession.low) {
            window.asiaLowSwept = true;
            window.sweepDirection = 'low';
            window.sweepIndex = i;
            window.sweepPrice = c.low;
            break;
        }
    }

    return window;
}

/**
 * Detect London Entry Window (08:00-09:00 UTC - First 60 minutes)
 * Look for Break of Structure confirmation
 */
export function detectLondonEntryWindow(candles, preLondonWindow, swings) {
    if (!preLondonWindow || !preLondonWindow.sweepDirection) return null;

    const window = {
        startIndex: null,
        endIndex: null,
        bosDetected: false,
        bosDirection: null,
        bosIndex: null,
        bosPrice: null,
        recentSwing: null
    };

    // Find London window: 08:00-09:00 UTC
    for (let i = preLondonWindow.endIndex; i < candles.length; i++) {
        const date = new Date(candles[i].timestamp);
        const hour = date.getUTCHours();

        if (hour === 8 && window.startIndex === null) {
            window.startIndex = i;
        }
        if (hour === 9 && window.startIndex) {
            window.endIndex = i;
            break;
        }
    }

    if (!window.startIndex || !window.endIndex) return null;

    // Get swings before London window for BOS detection
    const recentSwings = swings.filter(s => s.index < window.startIndex && s.index >= preLondonWindow.startIndex - 20);

    // LONG Setup: Asia Low swept → Look for Higher High in London
    if (preLondonWindow.sweepDirection === 'low') {
        const recentHighs = recentSwings.filter(s => s.type === 'high').sort((a, b) => b.index - a.index);
        const previousHigh = recentHighs[0];

        if (previousHigh) {
            for (let i = window.startIndex; i <= window.endIndex; i++) {
                const c = candles[i];

                // Higher High = close above previous swing high
                if (c.close > previousHigh.price) {
                    window.bosDetected = true;
                    window.bosDirection = 'bullish';
                    window.bosIndex = i;
                    window.bosPrice = c.close;

                    // Find recent swing low for stop loss
                    const recentLows = recentSwings.filter(s => s.type === 'low').sort((a, b) => b.index - a.index);
                    window.recentSwing = recentLows[0] ? recentLows[0].price : c.low;
                    break;
                }
            }
        }
    }

    // SHORT Setup: Asia High swept → Look for Lower Low in London
    if (preLondonWindow.sweepDirection === 'high') {
        const recentLows = recentSwings.filter(s => s.type === 'low').sort((a, b) => b.index - a.index);
        const previousLow = recentLows[0];

        if (previousLow) {
            for (let i = window.startIndex; i <= window.endIndex; i++) {
                const c = candles[i];

                // Lower Low = close below previous swing low
                if (c.close < previousLow.price) {
                    window.bosDetected = true;
                    window.bosDirection = 'bearish';
                    window.bosIndex = i;
                    window.bosPrice = c.close;

                    // Find recent swing high for stop loss
                    const recentHighs = recentSwings.filter(s => s.type === 'high').sort((a, b) => b.index - a.index);
                    window.recentSwing = recentHighs[0] ? recentHighs[0].price : c.high;
                    break;
                }
            }
        }
    }

    return window;
}

/**
 * Detect Trending Ranges (Skip trade filter)
 * If Asia and Pre-London both strongly trending, skip
 */
export function detectTrendingRanges(asiaCandles, preLondonCandles) {
    if (!asiaCandles || !preLondonCandles || asiaCandles.length < 5 || preLondonCandles.length < 5) {
        return { isTrending: false, skipTrade: false };
    }

    // Calculate Asia range and ATR
    const asiaHigh = Math.max(...asiaCandles.map(c => c.high));
    const asiaLow = Math.min(...asiaCandles.map(c => c.low));
    const asiaRange = asiaHigh - asiaLow;

    // Simple ATR calculation
    const asiaATR = asiaCandles.reduce((sum, c, i) => {
        if (i === 0) return 0;
        return sum + (c.high - c.low);
    }, 0) / asiaCandles.length;

    // Pre-London range and ATR
    const plHigh = Math.max(...preLondonCandles.map(c => c.high));
    const plLow = Math.min(...preLondonCandles.map(c => c.low));
    const plRange = plHigh - plLow;

    const plATR = preLondonCandles.reduce((sum, c, i) => {
        if (i === 0) return 0;
        return sum + (c.high - c.low);
    }, 0) / preLondonCandles.length;

    // If ATR > 2x range, it's trending
    const asiaTrending = asiaATR > asiaRange * 2;
    const plTrending = plATR > plRange * 2;

    // Skip if BOTH are trending
    const skipTrade = asiaTrending && plTrending;

    return {
        isTrending: asiaTrending || plTrending,
        skipTrade,
        asiaATR,
        plATR
    };
}

/**
 * Generate Umar Punjabi Gold Signals
 */
export function generateUmarPunjabiSignals(candles, asiaSessions, preLondonWindows, londonWindows, skipMonday = false) {
    const signals = [];
    console.log(`[UmarPunjabi] Analysis Start. AsiaSessions: ${asiaSessions.length}, PreLondon: ${preLondonWindows.length}, London: ${londonWindows.length}`);

    // Iterate through each potential setup day
    preLondonWindows.forEach((preLondon, idx) => {

        // RULE 1: LIQUIDITY SWEEP REQUIREMENT (Critical - "No sweep, no setup")
        // Pre-London session MUST sweep Asia session high OR low
        if (!preLondon.asiaHighSwept && !preLondon.asiaLowSwept) {
            console.log(`[UmarPunjabi] Day ${idx}: NO SWEEP - No valid setup (Rule: No sweep, no setup)`);
            return;
        }

        // Determine bias based on sweep direction
        // If Asia LOW swept → Bullish bias expected
        // If Asia HIGH swept → Bearish bias expected
        const bias = preLondon.asiaLowSwept ? 'bullish' : 'bearish';
        console.log(`[UmarPunjabi] Day ${idx}: Sweep Confirmed! Asia ${preLondon.asiaLowSwept ? 'LOW' : 'HIGH'} swept → ${bias.toUpperCase()} bias`);

        // RULE 2: FIND LONDON SESSION WINDOW
        // Trade must be taken in FIRST HOUR of London session only
        const london = londonWindows.find(l => l.startIndex >= preLondon.endIndex && l.startIndex <= preLondon.endIndex + 20);

        if (!london) {
            console.log(`[UmarPunjabi] Day ${idx}: No London session window found after Pre-London`);
            return;
        }

        // RULE 3: BREAK OF STRUCTURE (BOS) ON 5-MINUTE CHART
        // Must have BOS in the SAME direction as the bias
        // Bullish BOS = Higher High, Bearish BOS = Lower Low
        if (!london.bosDetected) {
            console.log(`[UmarPunjabi] Day ${idx}: No BOS detected in London session`);
            return;
        }

        // Validate BOS matches the expected bias
        if (london.bosDirection !== bias) {
            console.log(`[UmarPunjabi] Day ${idx}: BOS direction (${london.bosDirection}) does NOT match sweep bias (${bias}). Setup invalid.`);
            return;
        }

        console.log(`[UmarPunjabi] Day ${idx}: BOS confirmed in ${bias} direction!`);

        // RULE 4: TRENDING RANGE FILTER
        // If Asia + Pre-London sessions are strongly trending, skip trade
        // Strategy note: "If Asia and Pre-London are strongly trending, London often fails to produce significant move"
        const asiaSession = asiaSessions[idx];
        if (asiaSession) {
            const asiaCandles = candles.slice(asiaSession.startIndex, asiaSession.endIndex + 1);
            const plCandles = candles.slice(preLondon.startIndex, preLondon.endIndex + 1);
            const trendingCheck = detectTrendingRangesNew(asiaCandles, plCandles);

            if (trendingCheck.skipTrade) {
                console.log(`[UmarPunjabi] Day ${idx}: SKIPPED - Asia/Pre-London strongly trending (low probability setup)`);
                return;
            }
        }

        // RULE 5: MONDAY FILTER (Optional)
        // Can skip Monday trades if backtesting shows consistent losses
        const signalDate = new Date(candles[london.bosIndex].timestamp);
        const dayOfWeek = signalDate.getUTCDay(); // 0=Sunday, 1=Monday
        if (skipMonday && dayOfWeek === 1) {
            console.log(`[UmarPunjabi] Day ${idx}: SKIPPED - Monday filter enabled`);
            return;
        }

        // RULE 6: ENTRY, STOP LOSS, AND TAKE PROFIT CALCULATION
        console.log(`[UmarPunjabi] Day ${idx}: ✓ ALL CRITERIA MET - GENERATING SIGNAL`);

        const isBullish = bias === 'bullish';

        // Entry: At the break of structure price
        const entry = london.bosPrice;

        // Stop Loss: Just below/above previous swing low/high
        const buffer = 0.50; // $0.50 buffer for Gold price action
        const stopLoss = isBullish
            ? london.recentSwing - buffer  // Below swing low for long
            : london.recentSwing + buffer; // Above swing high for short

        // Take Profit: Risk-to-Reward ratio of 1:2
        const risk = Math.abs(entry - stopLoss);
        const takeProfit = isBullish
            ? entry + (risk * 2)  // 2x risk upward
            : entry - (risk * 2); // 2x risk downward

        // RULE 7: GENERATE TRADE SIGNAL
        signals.push({
            index: london.bosIndex,
            timestamp: candles[london.bosIndex].timestamp,
            price: entry,
            type: isBullish ? 'buy' : 'sell',
            strategy: 'Umar Punjabi Gold Strategy',
            asset: 'XAUUSD (Gold)',
            timeframe: '5M',
            session: 'London (First Hour)',

            // Trade Parameters
            entry: entry,
            stopLoss: stopLoss,
            takeProfit: takeProfit,
            riskReward: '1:2',

            // Setup Details
            sweepType: preLondon.asiaLowSwept ? 'Asia Low Swept' : 'Asia High Swept',
            bias: bias,
            bosDirection: london.bosDirection,

            // Metadata
            confidence: 'HIGH',
            expectedWinRate: '70-80%',
            skipTrade: false,

            // Explanation
            explanation: `${isBullish ? 'LONG' : 'SHORT'} Signal: Asia ${preLondon.asiaLowSwept ? 'Low' : 'High'} swept during Pre-London → ${bias} bias confirmed. London BOS detected at ${entry.toFixed(2)}. Entry: ${entry.toFixed(2)}, SL: ${stopLoss.toFixed(2)}, TP: ${takeProfit.toFixed(2)} (R:R 1:2).`
        });

        console.log(`[UmarPunjabi] Day ${idx}: Signal generated - ${isBullish ? 'LONG' : 'SHORT'} at ${entry.toFixed(2)}`);
    });

    console.log(`[UmarPunjabi] Analysis Complete. Total Signals: ${signals.length}`);
    return signals;
}

// Helper function to detect if Asia + Pre-London are strongly trending
function detectTrendingRangesNew(asiaCandles, preLondonCandles) {
    // Simple trending detection logic
    // If both sessions show strong directional movement, it's trending

    const asiaRange = Math.abs(
        Math.max(...asiaCandles.map(c => c.high)) -
        Math.min(...asiaCandles.map(c => c.low))
    );

    const plRange = Math.abs(
        Math.max(...preLondonCandles.map(c => c.high)) -
        Math.min(...preLondonCandles.map(c => c.low))
    );

    // Get net movement direction
    const asiaNetMove = asiaCandles[asiaCandles.length - 1].close - asiaCandles[0].open;
    const plNetMove = preLondonCandles[preLondonCandles.length - 1].close - preLondonCandles[0].open;

    // If both sessions moved significantly in same direction (>60% of range), consider it trending
    const asiaTrending = Math.abs(asiaNetMove) > (asiaRange * 0.6);
    const plTrending = Math.abs(plNetMove) > (plRange * 0.6);
    const sameDirection = (asiaNetMove > 0 && plNetMove > 0) || (asiaNetMove < 0 && plNetMove < 0);

    const skipTrade = asiaTrending && plTrending && sameDirection;

    return {
        skipTrade,
        reason: skipTrade ? 'Both Asia and Pre-London sessions strongly trending in same direction' : null
    };
}

// ============================================================================
// 200 EMA & CURRENCY POLARITY STRATEGY
// ============================================================================

/**
 * Calculate 200-period EMA
 */
export function calculate200EMA(candles) {
    const period = 200;
    if (candles.length < period) return [];

    const multiplier = 2 / (period + 1);
    const emaValues = [];

    // Initial SMA
    let sum = 0;
    for (let i = 0; i < period; i++) {
        sum += candles[i].close;
    }
    let ema = sum / period;
    emaValues.push({ index: period - 1, value: ema });

    // Calculate EMA
    for (let i = period; i < candles.length; i++) {
        ema = (candles[i].close - ema) * multiplier + ema;
        emaValues.push({ index: i, value: ema });
    }

    return emaValues;
}

/**
 * Calculate simplified currency strength (price-based)
 * Without external API, approximate from pair's price movement
 */
export function calculateCurrencyStrength(candles, symbol) {
    if (candles.length < 20) return { base: 5, quote: 5 }; // Neutral

    // Calculate % change over last 20 candles
    const recentCandles = candles.slice(-20);
    const startPrice = recentCandles[0].close;
    const endPrice = recentCandles[recentCandles.length - 1].close;
    const percentChange = ((endPrice - startPrice) / startPrice) * 100;

    // Parse pair (e.g., "EURUSD" -> base: EUR, quote: USD)
    const baseCurrency = symbol.substring(0, 3);
    const quoteCurrency = symbol.substring(3, 6);

    // Simplified strength calculation
    // Positive % change = base strong, quote weak
    // Negative % change = base weak, quote strong

    let baseStrength = 5; // Default neutral
    let quoteStrength = 5;

    if (percentChange > 0) {
        // Bullish pair movement
        baseStrength = Math.min(10, 5 + Math.floor(percentChange * 2));
        quoteStrength = Math.max(0, 5 - Math.floor(percentChange * 2));
    } else {
        // Bearish pair movement
        baseStrength = Math.max(0, 5 + Math.floor(percentChange * 2));
        quoteStrength = Math.min(10, 5 - Math.floor(percentChange * 2));
    }

    return {
        base: Math.round(baseStrength),
        quote: Math.round(quoteStrength),
        baseCurrency,
        quoteCurrency
    };
}

/**
 * Calculate pair polarity
 */
export function calculatePairPolarity(currencyStrength) {
    const { base, quote, baseCurrency, quoteCurrency } = currencyStrength;
    const polarity = base - quote;

    return {
        baseStrength: base,
        quoteStrength: quote,
        polarity,
        bias: polarity >= 3 ? 'bullish' : polarity <= -3 ? 'bearish' : 'neutral',
        tradeable: Math.abs(polarity) >= 3,
        baseCurrency,
        quoteCurrency
    };
}

/**
 * Detect EMA crosses
 */
export function detectEMACross(candles, ema200) {
    const crosses = [];

    for (let i = 1; i < candles.length; i++) {
        const currentEMA = ema200.find(e => e.index === i)?.value;
        const previousEMA = ema200.find(e => e.index === i - 1)?.value;

        if (!currentEMA || !previousEMA) continue;

        const currentClose = candles[i].close;
        const previousClose = candles[i - 1].close;

        // Bullish cross: was below, now above
        if (previousClose < previousEMA && currentClose > currentEMA) {
            crosses.push({
                index: i,
                direction: 'bullish',
                crossPrice: currentClose,
                emaLevel: currentEMA
            });
        }

        // Bearish cross: was above, now below
        if (previousClose > previousEMA && currentClose < currentEMA) {
            crosses.push({
                index: i,
                direction: 'bearish',
                crossPrice: currentClose,
                emaLevel: currentEMA
            });
        }
    }

    return crosses;
}

/**
 * Detect EMA pullbacks (Entry Model A)
 */
export function detectEMAPullback(candles, ema200, crosses, polarity) {
    const pullbacks = [];

    crosses.forEach(cross => {
        // Look for pullback within next 20 candles
        for (let i = cross.index + 1; i < Math.min(cross.index + 20, candles.length); i++) {
            const c = candles[i];
            const ema = ema200.find(e => e.index === i)?.value;
            if (!ema) continue;

            // Bullish pullback: price touches EMA from above, then reversal candle
            if (cross.direction === 'bullish' && polarity.bias === 'bullish') {
                // Touch EMA
                if (c.low <= ema && c.close > ema) {
                    // Next candle is reversal (green candle)
                    if (i + 1 < candles.length) {
                        const nextCandle = candles[i + 1];
                        if (nextCandle.close > nextCandle.open) {
                            pullbacks.push({
                                type: 'pullback',
                                direction: 'bullish',
                                entryIndex: i + 1,
                                entryPrice: nextCandle.close,
                                emaLevel: ema,
                                touchIndex: i
                            });
                            break;
                        }
                    }
                }
            }

            // Bearish pullback
            if (cross.direction === 'bearish' && polarity.bias === 'bearish') {
                if (c.high >= ema && c.close < ema) {
                    if (i + 1 < candles.length) {
                        const nextCandle = candles[i + 1];
                        if (nextCandle.close < nextCandle.open) {
                            pullbacks.push({
                                type: 'pullback',
                                direction: 'bearish',
                                entryIndex: i + 1,
                                entryPrice: nextCandle.close,
                                emaLevel: ema,
                                touchIndex: i
                            });
                            break;
                        }
                    }
                }
            }
        }
    });

    return pullbacks;
}

/**
 * Detect consolidation ranges and breaks (Entry Model B)
 */
export function detectRangeBreak(candles, ema200, polarity) {
    const breaks = [];

    // Scan for consolidation patterns (3+ candles within tight range)
    for (let i = 3; i < candles.length - 1; i++) {
        const ema = ema200.find(e => e.index === i)?.value;
        if (!ema) continue;

        // Check if price is trending on one side of EMA
        const recentCandles = candles.slice(Math.max(0, i - 10), i);
        const aboveEMA = recentCandles.every(c => c.close > ema);
        const belowEMA = recentCandles.every(c => c.close < ema);

        if (!aboveEMA && !belowEMA) continue;

        // Look for consolidation (3 candles)
        const consolidation = candles.slice(i - 2, i + 1);
        const high = Math.max(...consolidation.map(c => c.high));
        const low = Math.min(...consolidation.map(c => c.low));
        const range = high - low;

        // Calculate ATR for range comparison
        const atr = consolidation.reduce((sum, c) => sum + (c.high - c.low), 0) / consolidation.length;

        // Range should be tight (< 50% of ATR)
        if (range > atr * 0.5) continue;

        // Check next candle for break
        if (i + 1 < candles.length) {
            const breakCandle = candles[i + 1];

            // Bullish break: close above range high
            if (aboveEMA && breakCandle.close > high && polarity.bias === 'bullish') {
                breaks.push({
                    type: 'range_break',
                    direction: 'bullish',
                    entryIndex: i + 1,
                    entryPrice: breakCandle.close,
                    rangeHigh: high,
                    rangeLow: low,
                    consolidationStart: i - 2
                });
            }

            // Bearish break: close below range low
            if (belowEMA && breakCandle.close < low && polarity.bias === 'bearish') {
                breaks.push({
                    type: 'range_break',
                    direction: 'bearish',
                    entryIndex: i + 1,
                    entryPrice: breakCandle.close,
                    rangeHigh: high,
                    rangeLow: low,
                    consolidationStart: i - 2
                });
            }
        }
    }

    return breaks;
}

/**
 * Check if within trading time window
 */
export function isWithinTradingWindow(timestamp) {
    const date = new Date(timestamp);
    const utcHour = date.getUTCHours();
    const utcMinute = date.getUTCMinutes();

    // Convert to EST (UTC - 5)
    let estHour = utcHour - 5;
    if (estHour < 0) estHour += 24;

    const estTime = estHour + utcMinute / 60;

    // Trading window: 12:00 PM - 9:00 PM EST (12.0 - 21.0)
    const isTradeable = estTime >= 12.0 && estTime < 21.0;

    // Sweet spot: 4:30 PM - 8:00 PM EST (16.5 - 20.0)
    const isSweetSpot = estTime >= 16.5 && estTime < 20.0;

    return { isTradeable, isSweetSpot, estHour: Math.floor(estTime) };
}

/**
 * Check for parabolic move (skip filter)
 */
export function checkParabolicMove(candles, ema200) {
    const currentCandle = candles[candles.length - 1];
    const currentEMA = ema200[ema200.length - 1]?.value;

    if (!currentEMA) return { parabolic: false, skip: false };

    const distance = Math.abs(currentCandle.close - currentEMA);
    const maxDistance = currentCandle.close * 0.02; // 2% max distance

    if (distance > maxDistance) {
        return { parabolic: true, skip: true, distance };
    }

    return { parabolic: false, skip: false, distance };
}

/**
 * Generate 200 EMA Polarity Signals
 */
export function generate200EMASignals(candles, ema200, symbol) {
    const signals = [];
    console.log(`[200EMA] Analysis Start for ${symbol}`);

    // Calculate currency strength and polarity
    const currencyStrength = calculateCurrencyStrength(candles, symbol);
    const polarity = calculatePairPolarity(currencyStrength);

    console.log(`[200EMA] Strength: ${polarity.baseCurrency}=${polarity.baseStrength}, ${polarity.quoteCurrency}=${polarity.quoteStrength}, Polarity=${polarity.polarity}`);

    // Skip if not tradeable (polarity < 1 for debugging)
    // if (!polarity.tradeable) { ... } 
    // Relaxed to ANY polarity difference > 0 for now
    if (Math.abs(polarity.polarity) < 1) {
        console.log(`[200EMA] Skipped: Polarity too low (${Math.abs(polarity.polarity)} < 1)`);
        return signals;
    }

    // Detect crosses, pullbacks, and range breaks
    const crosses = detectEMACross(candles, ema200);
    const pullbacks = detectEMAPullback(candles, ema200, crosses, polarity);
    const rangeBreaks = detectRangeBreak(candles, ema200, polarity);

    console.log(`[200EMA] Crosses: ${crosses.length}, Pullbacks: ${pullbacks.length}, Ranges: ${rangeBreaks.length}`);

    // Combine all entries
    const entries = [...pullbacks, ...rangeBreaks];

    entries.forEach(entry => {
        const timestamp = candles[entry.entryIndex].timestamp;

        // Check time window (DISABLED FOR DEBUGGING TO SHOW HISTORICAL SIGNALS)
        /*
        const timeCheck = isWithinTradingWindow(timestamp);
        if (!timeCheck.isTradeable) {
             // console.log(`[200EMA] Entry skipped: Outside Time Window (Hour: ${timeCheck.estHour} EST)`);
             return;
        }
        */
        // Mock time check for confidence
        const timeCheck = { isTradeable: true, isSweetSpot: true };

        // Check parabolic move
        const parabolicCheck = checkParabolicMove(candles.slice(0, entry.entryIndex + 1), ema200);
        if (parabolicCheck.skip) {
            console.log(`[200EMA] Entry skipped: Parabolic Move`);
            return;
        }

        // Calculate stop loss
        const isBullish = entry.direction === 'bullish';
        const entryCandle = candles[entry.entryIndex];
        const ema = entry.emaLevel || ema200.find(e => e.index === entry.entryIndex)?.value;
        const buffer = 0.0010; // 10 pips

        const emaDistance = Math.abs(entry.entryPrice - ema);
        const maxEmaDistance = entry.entryPrice * 0.005;

        let stopLoss;
        if (emaDistance <= maxEmaDistance) {
            stopLoss = isBullish ? ema - buffer : ema + buffer;
        } else {
            stopLoss = isBullish ? entryCandle.low - buffer : entryCandle.high + buffer;
        }

        // Calculate take profit (1:2 RR minimum)
        const risk = Math.abs(entry.entryPrice - stopLoss);
        const reward = risk * 2.0;
        const takeProfit = isBullish ? entry.entryPrice + reward : entry.entryPrice - reward;

        console.log(`[200EMA] SIGNAL GENERATED at index ${entry.entryIndex}`);

        signals.push({
            index: entry.entryIndex,
            price: entry.entryPrice,
            type: isBullish ? 'buy' : 'sell',
            strategy: '200 EMA Polarity',
            asset: symbol,
            timeframe: '15M',

            // Polarity info
            baseStrength: polarity.baseStrength,
            quoteStrength: polarity.quoteStrength,
            polarity: polarity.polarity,

            // Entry details
            entryModel: entry.type,
            entry: entry.entryPrice,
            stopLoss,
            takeProfit,
            riskReward: '2.00',
            confidence: timeCheck.isSweetSpot ? 'HIGH' : 'MEDIUM',

            explanation: `${symbol} ${isBullish ? 'Bullish' : 'Bearish'}: ${polarity.baseCurrency} strength ${polarity.baseStrength} vs ${polarity.quoteCurrency} ${polarity.quoteStrength} (polarity ${polarity.polarity > 0 ? '+' : ''}${polarity.polarity}). ${entry.type === 'pullback' ? 'EMA pullback' : 'Range break'} entry at ${entry.entryPrice.toFixed(5)}. SL ${stopLoss.toFixed(5)}, TP ${takeProfit.toFixed(5)}. RR 1:2`
        });
    });

    return signals;
}


export function analyzeSMC(candles, symbol = null) {
    const swings = findSwingPoints(candles);
    const fvgs = findFairValueGaps(candles);
    const obs = findOrderBlocks(candles, swings);
    const structure = findMarketStructure(candles, swings);
    const killZones = identifyKillZones(candles);

    const currentPrice = candles.length > 0 ? candles[candles.length - 1].close : 0;
    const pdZones = getPremiumDiscountZones(swings, currentPrice);

    const pools = findLiquidityPools(swings, currentPrice);
    const breakers = findBreakerBlocks(obs, candles);
    const openingPrices = getOpeningPrices(candles);

    // NEW FEATURES
    const ifvgs = findInversionFVGs(fvgs, candles);
    const mitigationBlocks = findMitigationBlocks(obs, breakers, candles);
    const qualitySwings = analyzeStructureQuality(swings, structure); // Enhanced swings
    const irps = calculateIRPs(candles);

    // NEW PART 2
    const volumeImbalances = findVolumeImbalance(candles);
    const asianRanges = getAsianRange(candles);
    const amdPatterns = detectAMDPattern(candles, asianRanges);

    // NEW PART 3 (Extensions)
    const majorSwings = findMajorSwings(candles);
    const sdLevels = calculateStandardDeviations(pdZones);

    // === ADVANCED ICT VOL 2 STRATEGIES ===
    const nwogs = findNWOG(candles);
    const ndogs = findNDOG(candles);
    const trendlines = detectTrendlines(swings);
    const bprs = detectBPR(candles, fvgs);
    const oprs = detectOPR(candles);
    const institutionalCandles = detectInstitutionalCandles(candles);
    const weeklyProfile = classifyWeeklyProfile(candles);
    const quarterlyInfo = getQuarterInfo(candles);

    // Confluence Detection (needs all PD arrays)
    const allPDArrays = {
        fvgs,
        obs,
        gaps: [...nwogs, ...ndogs],
    };
    const confluenceZones = detectConfluenceZones(candles, allPDArrays);

    // combine signals
    const baseSignals = detectAdvancedSetups(candles, fvgs, swings, structure);
    const soupSignals = detectTurtleSoup(candles, swings);

    // Add AMD Signals
    const amdSignals = amdPatterns.map(amd => ({
        index: amd.manipulationIndex,
        price: amd.startPrice,
        type: amd.type === 'bullish' ? 'buy' : 'sell',
        strategy: 'AMD Power of 3',
        timeframe: 'Session',
        explanation: `${amd.type === 'bullish' ? 'Bullish' : 'Bearish'} AMD: Manipulation of Asian Range complete.`
    }));

    const sfpSignals = detectSwingFailurePattern(candles, swings);

    // === VOL 2 SIGNAL GENERATION ===
    const gapFillSignals = generateGapFillSignals(candles, [...nwogs, ...ndogs]);
    const confluenceEntriesSignals = generateConfluenceSignals(candles, confluenceZones, fvgs, obs);
    const trendlineReversalSignals = generateTrendlineSignals(candles, trendlines, fvgs, swings, structure);
    const bprContinuationSignals = generateBPRSignals(candles, bprs);
    const oprBreakoutSignals = generateOPRSignals(candles, oprs);
    const institutionalCandleSignals = generateInstitutionalCandleSignals(candles, institutionalCandles, obs, fvgs);

    // === UMAR PUNJABI GOLD STRATEGY ===
    const asiaSessions = detectAsiaSession(candles);
    const preLondonWindows = asiaSessions.map(asia => detectPreLondonWindow(candles, asia)).filter(Boolean);
    const londonWindows = preLondonWindows.map(pl => detectLondonEntryWindow(candles, pl, swings)).filter(Boolean);
    const umarPunjabiSignals = generateUmarPunjabiSignals(candles, asiaSessions, preLondonWindows, londonWindows, false); // skipMonday = false by default

    // === 200 EMA POLARITY STRATEGY ===
    // Use provided symbol parameter or default to 'UNKNOWN'
    const pairSymbol = symbol || 'UNKNOWN';
    const ema200 = calculate200EMA(candles);
    const ema200Signals = ema200.length > 0 && pairSymbol !== 'UNKNOWN'
        ? generate200EMASignals(candles, ema200, pairSymbol)
        : [];


    // Combine all signals
    let allSignals = [
        ...baseSignals,
        ...soupSignals,
        ...amdSignals,
        ...sfpSignals,
        ...gapFillSignals,
        ...confluenceEntriesSignals,
        ...trendlineReversalSignals,
        ...bprContinuationSignals,
        ...oprBreakoutSignals,
        ...institutionalCandleSignals,
        ...umarPunjabiSignals,
        ...ema200Signals
    ];

    // Apply bias filters
    const currentIndex = candles.length - 1;
    allSignals = applyWeeklyBias(allSignals, weeklyProfile, currentIndex);
    allSignals = applyQuarterlyBias(allSignals, quarterlyInfo, currentIndex);

    const signals = allSignals;

    return {
        swings: qualitySwings, // Return enriched swings
        majorSwings, // HTF Structure
        sdLevels, // Standard Deviations
        fvgs,
        ifvgs,
        obs,
        structure,
        killZones,
        pdZones,
        pools,
        breakers,
        mitigationBlocks,
        openingPrices,
        irps,
        volumeImbalances,
        asianRanges,
        amdPatterns,

        // === VOL 2 ADDITIONS ===
        nwogs,
        ndogs,
        trendlines,
        bprs,
        oprs,
        institutionalCandles,
        weeklyProfile,
        quarterlyInfo,
        confluenceZones,

        // === UMAR PUNJABI ADDITIONS ===
        asiaSessions,
        preLondonWindows,
        londonWindows,

        // === 200 EMA POLARITY ===
        ema200,

        signals
    };
}
