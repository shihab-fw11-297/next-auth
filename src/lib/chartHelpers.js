// @ts-nocheck
import { formatTimestampForAxis, formatTimestampForTooltip } from './dateHelpers';

const GRID_COLOR = 'hsla(var(--foreground), 0.1)';
const AXIS_LABEL_COLOR = '#FFFFFF';
const TOOLTIP_TEXT_COLOR = '#FFFFFF';
const FONT = '12px Inter';
const BULL_COLOR = '#26a69a';
const BEAR_COLOR = '#ef5350';
const CROSSHAIR_COLOR = 'hsla(var(--foreground), 0.4)';
const TOOLTIP_BG_COLOR = 'hsla(var(--background), 0.85)';
const TOOLTIP_BORDER_COLOR = 'hsla(var(--border))';
const Y_AXIS_WIDTH = 80;
const X_AXIS_HEIGHT = 30;

// SMC Colors
const FVG_BULL_COLOR = 'rgba(38, 166, 154, 0.2)';
const FVG_BEAR_COLOR = 'rgba(239, 83, 80, 0.2)';
const OB_BULL_COLOR = 'rgba(38, 166, 154, 0.3)';
const OB_BEAR_COLOR = 'rgba(239, 83, 80, 0.3)';
const SWING_HIGH_COLOR = '#FFFFFF';
const SWING_LOW_COLOR = '#FFFFFF';

export function drawGrid(ctx, width, height, priceToY) {
  ctx.strokeStyle = GRID_COLOR;
  ctx.lineWidth = 1;
  ctx.beginPath();

  const priceLevels = getNicePriceLevels(priceToY.minPrice, priceToY.maxPrice);
  priceLevels.forEach(price => {
    const y = priceToY(price);
    ctx.moveTo(0, y);
    ctx.lineTo(width, y);
  });

  ctx.stroke();
}

export function drawAxes(ctx, width, height, chartWidth, chartHeight, visibleCandles, timeframe, priceToY, candleWidth) {
  ctx.fillStyle = AXIS_LABEL_COLOR;
  ctx.font = FONT;

  const priceLevels = getNicePriceLevels(priceToY.minPrice, priceToY.maxPrice);
  priceLevels.forEach(price => {
    const y = priceToY(price);
    ctx.fillText(price.toFixed(getDecimalPlaces(price)), chartWidth + 10, y + 4);
  });

  const numLabels = Math.floor(chartWidth / 150);
  for (let i = 0; i <= numLabels; i++) {
    const index = Math.floor((visibleCandles.length / numLabels) * i);
    const candle = visibleCandles[index];
    if (candle) {
      const x = index * candleWidth + candleWidth / 2;
      const label = formatTimestampForAxis(candle.timestamp, timeframe);
      const textWidth = ctx.measureText(label).width;
      ctx.fillText(label, x - textWidth / 2, chartHeight + 20);
    }
  }
}

export function drawCandles(ctx, visibleCandles, chartHeight, priceToY, candleWidth) {
  const candleBodyWidth = Math.max(1, candleWidth * 0.7);

  visibleCandles.forEach((candle, index) => {
    const { open, high, low, close } = candle;
    const x = index * candleWidth + (candleWidth / 2);

    const isBull = close >= open;
    ctx.strokeStyle = isBull ? BULL_COLOR : BEAR_COLOR;

    // Wick
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(x, priceToY(high));
    ctx.lineTo(x, priceToY(low));
    ctx.stroke();

    // Body
    ctx.lineWidth = candleBodyWidth;
    ctx.beginPath();
    ctx.moveTo(x, priceToY(open));
    ctx.lineTo(x, priceToY(close));
    ctx.stroke();
  });
}

export function drawCrosshair(ctx, width, height, mousePosition) {
  if (!mousePosition) return;
  const { x, y } = mousePosition;

  ctx.strokeStyle = CROSSHAIR_COLOR;
  ctx.lineWidth = 1;
  ctx.setLineDash([3, 3]);

  ctx.beginPath();
  ctx.moveTo(x, 0);
  ctx.lineTo(x, height);
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(0, y);
  ctx.lineTo(width, y);
  ctx.stroke();

  ctx.setLineDash([]);
}

export function drawTooltip(ctx, width, height, mousePosition, candle, yToPrice) {
  if (!mousePosition || !candle) return;
  const { x, y } = mousePosition;

  const price = yToPrice(y);
  const decimalPlaces = getDecimalPlaces(price);

  const lines = [
    `T: ${formatTimestampForTooltip(candle.timestamp)}`,
    `O: ${candle.open.toFixed(decimalPlaces)}`,
    `H: ${candle.high.toFixed(decimalPlaces)}`,
    `L: ${candle.low.toFixed(decimalPlaces)}`,
    `C: ${candle.close.toFixed(decimalPlaces)}`,
    `P: ${price.toFixed(decimalPlaces)}`,
  ];

  ctx.font = FONT;
  const textWidth = Math.max(...lines.map(l => ctx.measureText(l).width)) + 20;
  const textHeight = lines.length * 18 + 10;

  let rectX = x + 20;
  let rectY = y - (textHeight / 2);

  if (rectX + textWidth > width - Y_AXIS_WIDTH) rectX = x - textWidth - 20;
  if (rectY < 0) rectY = 5;
  if (rectY + textHeight > height - X_AXIS_HEIGHT) rectY = height - X_AXIS_HEIGHT - textHeight - 5;

  ctx.fillStyle = "rgba(0, 0, 0, 0.5)";
  ctx.strokeStyle = TOOLTIP_BORDER_COLOR;
  ctx.lineWidth = 1;

  ctx.beginPath();
  ctx.roundRect(rectX, rectY, textWidth, textHeight, 5);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = TOOLTIP_TEXT_COLOR;
  lines.forEach((line, i) => {
    ctx.fillText(line, rectX + 10, rectY + 20 + i * 18);
  });
}

export function drawSMC(ctx, smcData, startIndex, endIndex, chartHeight, priceToY, candleWidth, strategyConfig = {}) {
  if (!smcData) return;
  const { fvgs, ifvgs, obs, swings, structure, killZones, pdZones, pools, breakers, mitigationBlocks, openingPrices, irps, signals } = smcData;

  // Draw Kill Zones (Background)
  if (strategyConfig.showKillZones && killZones && killZones.length > 0) {
    killZones.forEach(zone => {
      if (zone.index >= startIndex && zone.index <= endIndex) {
        const x = (zone.index - startIndex) * candleWidth;
        ctx.fillStyle = zone.color;
        ctx.fillRect(x, 0, candleWidth, chartHeight);
      }
    });
  }

  // Draw IRPs (PDH/PDL)
  if (strategyConfig.showIRPs && irps) {
    ctx.font = '10px Inter';
    ctx.textAlign = 'right';
    irps.forEach(irr => {
      const y = priceToY(irr.price);
      ctx.strokeStyle = irr.type === 'resistance' ? BEAR_COLOR : BULL_COLOR;
      ctx.lineWidth = 1.5;
      ctx.setLineDash([8, 4]); // Long dashes
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(ctx.canvas.width, y);
      ctx.stroke();
      ctx.setLineDash([]);

      ctx.fillStyle = irr.type === 'resistance' ? BEAR_COLOR : BULL_COLOR;
      ctx.fillText(irr.label, ctx.canvas.width - 5, y - 5);
    });
  }

  // Draw Opening Prices
  if (strategyConfig.showOpeningPrices && openingPrices) {
    ctx.font = '10px Inter';
    ctx.textAlign = 'right';
    openingPrices.forEach(op => {
      const y = priceToY(op.price);

      // Draw horizontal line across chart
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.5)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(ctx.canvas.width, y);
      ctx.stroke();

      // Label
      ctx.fillStyle = 'rgba(255, 255, 255, 0.8)';
      ctx.fillText(op.label, ctx.canvas.width - 50, y - 5);
    });
  }

  // Draw FVGs & Inversion FVGs
  const drawFVG = (fvg, isInversion) => {
    // For IFVGs, start index is the break index
    const startIdx = isInversion ? fvg.startIndex : fvg.startIndex;
    const endIdx = 1000000; // IFVGs usually extend indefinitely or until re-broken

    if (endIdx >= startIndex && startIdx <= endIndex) {
      const x1 = (startIdx - startIndex) * candleWidth;

      // Calculate Width
      // For normal FVGs, width is until mitigation or end of chart
      // For IFVGs, extend to end
      let width = (endIndex - startIndex) * candleWidth + 100 - x1;
      if (!isInversion && fvg.mitigated) {
        const midEnd = Math.min(fvg.mitigationIndex, endIndex);
        width = (midEnd - startIndex) * candleWidth + candleWidth - x1;
      }

      const y1 = priceToY(fvg.top);
      const y2 = priceToY(fvg.bottom);
      const height = y2 - y1;

      // Style
      if (isInversion) {
        // Dashed border, no fill or light fill
        ctx.strokeStyle = fvg.type === 'bullish' ? BULL_COLOR : BEAR_COLOR; // Polarity is already flipped in logic
        ctx.lineWidth = 1;
        ctx.setLineDash([4, 4]);
        ctx.strokeRect(x1, y1, width, height);
        ctx.setLineDash([]);

        ctx.fillStyle = fvg.type === 'bullish' ? 'rgba(38, 166, 154, 0.05)' : 'rgba(239, 83, 80, 0.05)';
        ctx.fillRect(x1, y1, width, height);

        if (startIdx >= startIndex) {
          ctx.fillStyle = fvg.type === 'bullish' ? BULL_COLOR : BEAR_COLOR;
          ctx.fillText("IFVG", x1 + 2, y1 - 2);
        }
      } else {
        // Standard FVG
        ctx.fillStyle = fvg.type === 'bullish' ? FVG_BULL_COLOR : FVG_BEAR_COLOR;
        ctx.fillRect(x1 + candleWidth, y1, width, height);
        ctx.strokeStyle = fvg.type === 'bullish' ? BULL_COLOR : BEAR_COLOR;
        ctx.lineWidth = 0.5;
        ctx.strokeRect(x1 + candleWidth, y1, width, height);
      }
    }
  };

  if (strategyConfig.showFVGs && fvgs) fvgs.forEach(f => drawFVG(f, false));
  if (strategyConfig.showInversionFVGs && ifvgs) ifvgs.forEach(f => drawFVG(f, true));


  // Draw Order Blocks (Standard) + Breakers (Failed OBs) + Mitigation Blocks
  const drawOB = (ob, type) => {
    // type: 'standard', 'breaker', 'mitigation'
    const obEndIndex = ob.mitigated ? ob.mitigationIndex : 1000000;

    if (obEndIndex >= startIndex && ob.startIndex <= endIndex) {
      const x1 = (ob.startIndex - startIndex) * candleWidth;
      let width;
      if (!ob.mitigated && obEndIndex > endIndex) {
        width = (endIndex - startIndex + 1) * candleWidth - x1 + 100;
      } else {
        width = (Math.min(obEndIndex, endIndex) - startIndex) * candleWidth - x1 + candleWidth;
      }

      const y1 = priceToY(ob.top);
      const y2 = priceToY(ob.bottom);

      // Color Logic
      if (type === 'breaker') {
        ctx.fillStyle = ob.type === 'bullish' ? 'rgba(0, 255, 255, 0.15)' : 'rgba(255, 0, 255, 0.15)';
      } else if (type === 'mitigation') {
        ctx.fillStyle = ob.type === 'bullish' ? 'rgba(100, 100, 255, 0.15)' : 'rgba(255, 100, 100, 0.15)';
      } else {
        ctx.fillStyle = ob.type === 'bullish' ? OB_BULL_COLOR : OB_BEAR_COLOR;
      }

      ctx.fillRect(x1, y1, width, y2 - y1);

      // Mean Threshold
      const midY = (y1 + y2) / 2;
      ctx.strokeStyle = ob.type === 'bullish' ? BULL_COLOR : BEAR_COLOR;
      ctx.setLineDash([2, 2]);
      ctx.beginPath();
      ctx.moveTo(x1, midY);
      ctx.lineTo(x1 + width, midY);
      ctx.stroke();
      ctx.setLineDash([]);

      if (x1 > 0) {
        ctx.fillStyle = 'rgba(255, 255, 255, 0.6)';
        ctx.font = '9px Inter';
        let label = '';
        if (type === 'breaker') label = 'Breaker';
        if (type === 'mitigation') label = 'Mitigation';
        if (label) ctx.fillText(label, x1 + 5, y1 - 5);
      }
    }
  };

  if (strategyConfig.showOrderBlocks && obs) obs.forEach(ob => drawOB(ob, 'standard'));
  if (strategyConfig.showBreakers && breakers) breakers.forEach(bb => drawOB(bb, 'breaker'));
  if (strategyConfig.showMitigationBlocks && mitigationBlocks) mitigationBlocks.forEach(mb => drawOB(mb, 'mitigation'));

  // Draw Liquidity Pools
  if (strategyConfig.showLiquidity && pools) {
    ctx.font = '10px Inter';
    ctx.textAlign = 'right';
    pools.forEach(pool => {
      if (pool.startIndex >= startIndex || pool.endIndex >= startIndex) {
        const y = priceToY(pool.price);
        const xStart = (pool.startIndex - startIndex) * candleWidth;

        // Draw dashed line extending right
        ctx.strokeStyle = pool.type === 'BSL' ? BULL_COLOR : BEAR_COLOR;
        ctx.lineWidth = 1;
        ctx.setLineDash([5, 5]);
        ctx.beginPath();
        ctx.moveTo(xStart, y);
        ctx.lineTo(ctx.canvas.width, y);
        ctx.stroke();
        ctx.setLineDash([]);

        ctx.fillStyle = pool.type === 'BSL' ? BULL_COLOR : BEAR_COLOR;
        ctx.fillText(`$ ${pool.label}`, ctx.canvas.width - 50, y - 5);
      }
    });
  }

  // Draw Market Structure Breaks (BOS/MSS)
  if ((strategyConfig.showBOS || strategyConfig.showMSS) && structure && structure.length > 0) {
    ctx.font = '10px Inter';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    structure.forEach(event => {
      if (event.index >= startIndex && event.index <= endIndex) {
        const x = (event.index - startIndex) * candleWidth + candleWidth / 2;
        const y = priceToY(event.price);

        ctx.strokeStyle = event.type === 'bullish' ? BULL_COLOR : BEAR_COLOR;
        ctx.lineWidth = 1;
        ctx.setLineDash([4, 4]);

        // Draw horizontal line from swing to break
        const swingX = (event.swingIndex - startIndex) * candleWidth + candleWidth / 2;

        ctx.beginPath();
        ctx.moveTo(swingX, y); // Start from the swing point (might be offscreen left)
        ctx.lineTo(x + candleWidth * 2, y); // Extend slightly past break
        ctx.stroke();

        ctx.fillStyle = event.type === 'bullish' ? BULL_COLOR : BEAR_COLOR;
        ctx.fillText(event.label, x + 5, y - 5);
        ctx.setLineDash([]);
      }
    });
  }

  // Draw Swing Points
  if (strategyConfig.showSwings && swings) {
    ctx.font = '10px Inter';
    ctx.textAlign = 'center';
    swings.forEach(swing => {
      if (swing.index >= startIndex && swing.index <= endIndex) {
        const x = (swing.index - startIndex) * candleWidth + candleWidth / 2;
        const y = priceToY(swing.price);

        // Quality Check (Strong vs Weak)
        const isStrong = swing.quality === 'Strong';

        ctx.fillStyle = swing.type === 'high' ? SWING_HIGH_COLOR : SWING_LOW_COLOR;
        const label = swing.type === 'high' ? 'H' : 'L';
        const suffix = isStrong ? ' (S)' : ''; // Mark only strong? or both

        if (swing.type === 'high') {
          ctx.fillText(label + suffix, x, y - 10);
        } else {
          ctx.fillText(label + suffix, x, y + 15);
        }
      }
    });
  }

  // Draw Signal Titles (Buy/Sell)
  if (strategyConfig.showSignals && signals) {
    ctx.font = 'bold 12px Inter';
    ctx.textAlign = 'center';
    signals.forEach(sig => {
      if (sig.index >= startIndex && sig.index <= endIndex) {
        const x = (sig.index - startIndex) * candleWidth + candleWidth / 2;
        const y = priceToY(sig.price);

        const isBuy = sig.type === 'buy';
        ctx.fillStyle = isBuy ? BULL_COLOR : BEAR_COLOR;

        // Draw Arrow
        ctx.beginPath();
        if (isBuy) {
          ctx.moveTo(x, y + 20);
          ctx.lineTo(x - 6, y + 30);
          ctx.lineTo(x + 6, y + 30);
          ctx.fillText("BUY", x, y + 42);
        } else {
          ctx.moveTo(x, y - 20);
          ctx.lineTo(x - 6, y - 30);
          ctx.lineTo(x + 6, y - 30);
          ctx.fillText("SELL", x, y - 42);
        }
        ctx.fill();
      }
    });
  }

  // Draw Volume Imbalances (VI)
  if (smcData.volumeImbalances) {
    smcData.volumeImbalances.forEach(vi => {
      if (vi.index >= startIndex && vi.index <= endIndex) {
        const x = (vi.index - startIndex) * candleWidth;
        const y1 = priceToY(vi.top);
        const y2 = priceToY(vi.bottom);
        const height = y2 - y1;

        ctx.fillStyle = 'rgba(255, 165, 0, 0.15)'; // Orange tint for VI
        ctx.fillRect(x - candleWidth / 2, y1, candleWidth * 2, height); // Span between candles

        // Only draw borders if detailed view
        if (candleWidth > 10) {
          ctx.strokeStyle = 'rgba(255, 165, 0, 0.5)';
          ctx.lineWidth = 0.5;
          ctx.strokeRect(x - candleWidth / 2, y1, candleWidth * 2, height);
        }
      }
    });
  }

  // Draw Asian Ranges
  if (smcData.asianRanges) {
    smcData.asianRanges.forEach(range => {
      if (range.endIndex >= startIndex && range.startIndex <= endIndex) {
        const x1 = (range.startIndex - startIndex) * candleWidth;
        const x2 = (range.endIndex - startIndex) * candleWidth + candleWidth;
        const y1 = priceToY(range.high);
        const y2 = priceToY(range.low);

        ctx.fillStyle = 'rgba(128, 0, 128, 0.05)'; // Purple tint
        ctx.strokeStyle = 'rgba(128, 0, 128, 0.4)';
        ctx.lineWidth = 1;
        ctx.setLineDash([2, 2]);

        // Only draw if width is positive (visible)
        if (x2 > x1) {
          ctx.fillRect(x1, y1, x2 - x1, y2 - y1);
          ctx.strokeRect(x1, y1, x2 - x1, y2 - y1);
          ctx.fillStyle = 'rgba(128, 0, 128, 0.8)';
          ctx.font = '10px Inter';
          ctx.fillText("Asian Range", x1 + 5, y1 - 5);
        }
        ctx.setLineDash([]);
      }
    });
  }

  // AMD Labels are handled via Signals usually, but we can annotate the manipulation point
  if (smcData.amdPatterns) {
    smcData.amdPatterns.forEach(amd => {
      if (amd.manipulationIndex >= startIndex && amd.manipulationIndex <= endIndex) {
        const x = (amd.manipulationIndex - startIndex) * candleWidth + candleWidth / 2;
        const y = priceToY(amd.startPrice);

        ctx.fillStyle = '#FFFFFF';
        ctx.font = 'bold 10px Inter';
        ctx.fillText("AMD Manipulation", x, y + (amd.type === 'bullish' ? 25 : -25));

        // Draw little connector to range?
        // Simplified: Just the label is enough context with the signal.
      }
    });
  }

  // Draw Volume Imbalances (VI)
  if (strategyConfig.showVolumeImbalance && smcData.volumeImbalances) {
    smcData.volumeImbalances.forEach(vi => {
      if (vi.index >= startIndex && vi.index <= endIndex) {
        const x = (vi.index - startIndex) * candleWidth;
        const y1 = priceToY(vi.top);
        const y2 = priceToY(vi.bottom);
        const height = y2 - y1;

        ctx.fillStyle = 'rgba(255, 165, 0, 0.15)'; // Orange tint for VI
        ctx.fillRect(x - candleWidth / 2, y1, candleWidth * 2, height); // Span between candles

        // Only draw borders if detailed view
        if (candleWidth > 10) {
          ctx.strokeStyle = 'rgba(255, 165, 0, 0.5)';
          ctx.lineWidth = 0.5;
          ctx.strokeRect(x - candleWidth / 2, y1, candleWidth * 2, height);
        }
      }
    });
  }

  // Draw Asian Ranges
  if (strategyConfig.showKillZones && smcData.asianRanges) {
    smcData.asianRanges.forEach(range => {
      if (range.endIndex >= startIndex && range.startIndex <= endIndex) {
        const x1 = (range.startIndex - startIndex) * candleWidth;
        const x2 = (range.endIndex - startIndex) * candleWidth + candleWidth;
        const y1 = priceToY(range.high);
        const y2 = priceToY(range.low);

        ctx.fillStyle = 'rgba(128, 0, 128, 0.05)'; // Purple tint
        ctx.strokeStyle = 'rgba(128, 0, 128, 0.4)';
        ctx.lineWidth = 1;
        ctx.setLineDash([2, 2]);

        // Only draw if width is positive (visible)
        if (x2 > x1) {
          ctx.fillRect(x1, y1, x2 - x1, y2 - y1);
          ctx.strokeRect(x1, y1, x2 - x1, y2 - y1);
          ctx.fillStyle = 'rgba(128, 0, 128, 0.8)';
          ctx.font = '10px Inter';
          ctx.fillText("Asian Range", x1 + 5, y1 - 5);
        }
        ctx.setLineDash([]);
      }
    });
  }

  // AMD Labels are handled via Signals usually, but we can annotate the manipulation point
  if (smcData.amdPatterns) {
    smcData.amdPatterns.forEach(amd => {
      if (amd.manipulationIndex >= startIndex && amd.manipulationIndex <= endIndex) {
        const x = (amd.manipulationIndex - startIndex) * candleWidth + candleWidth / 2;
        const y = priceToY(amd.startPrice);

        ctx.fillStyle = '#FFFFFF';
        ctx.font = 'bold 10px Inter';
        ctx.fillText("AMD Manipulation", x, y + (amd.type === 'bullish' ? 25 : -25));
      }
    });
  }

  // Draw Premium/Discount Zones (Right Axis Overlay)
  if (pdZones) {
    const { high, low, equilibrium, ote62, ote705, ote79 } = pdZones;
    const width = (endIndex - startIndex) * candleWidth;
    const xStart = width - 60;

    const yHigh = priceToY(high);
    const yLow = priceToY(low);
    const yEq = priceToY(equilibrium);

    ctx.font = '9px Inter';

    // Premium Zone (Top 50%)
    ctx.fillStyle = 'rgba(255, 0, 0, 0.05)';
    ctx.fillRect(0, yHigh, width + 100, yEq - yHigh);

    // Discount Zone (Bottom 50%)
    ctx.fillStyle = 'rgba(0, 255, 0, 0.05)';
    ctx.fillRect(0, yEq, width + 100, yLow - yEq);

    ctx.fillStyle = 'rgba(255, 255, 255, 0.5)';
    ctx.fillText('Premium', width - 40, yHigh + 15);
    ctx.fillText('Discount', width - 40, yLow - 15);

    ctx.strokeStyle = 'rgba(255, 255, 255, 0.3)';
    ctx.setLineDash([2, 4]);
    ctx.beginPath();
    ctx.moveTo(0, yEq);
    ctx.lineTo(width + 100, yEq);
    ctx.stroke();

    // Draw OTE Levels
    if (strategyConfig.showOTE && ote62 && ote705 && ote79) {
      const levels = [
        { p: ote62, l: '0.62' },
        { p: ote705, l: 'OTE 0.705' },
        { p: ote79, l: '0.79' }
      ];

      levels.forEach(lvl => {
        const y = priceToY(lvl.p);
        ctx.strokeStyle = 'rgba(255, 215, 0, 0.4)'; // Gold color for OTE
        ctx.setLineDash([1, 2]);
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(width + 100, y);
        ctx.stroke();

        ctx.fillStyle = 'rgba(255, 215, 0, 0.8)';
        ctx.fillText(lvl.l, width - 40, y - 2);
      });
    }

    // Draw Standard Deviation Projections
    if (strategyConfig.showSDLevels && smcData.sdLevels) {
      const { sd1_high, sd2_high, sd25_high, sd4_high, sd1_low, sd2_low, sd25_low, sd4_low } = smcData.sdLevels;
      const sdColor = 'rgba(0, 191, 255, 0.4)'; // Deep Sky Blue

      const sdLevels = [
        { p: sd1_high, l: '+1 SD' }, { p: sd2_high, l: '+2 SD' }, { p: sd25_high, l: '+2.5 SD' }, { p: sd4_high, l: '+4 SD' },
        { p: sd1_low, l: '-1 SD' }, { p: sd2_low, l: '-2 SD' }, { p: sd25_low, l: '-2.5 SD' }, { p: sd4_low, l: '-4 SD' }
      ];

      sdLevels.forEach(sd => {
        const y = priceToY(sd.p);
        ctx.strokeStyle = sdColor;
        ctx.setLineDash([5, 5]);
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(width + 100, y);
        ctx.stroke();

        ctx.fillStyle = sdColor;
        ctx.fillText(sd.l, width - 40, y - 2);
      });
    }

    ctx.setLineDash([]);
  }

  // Draw Major Swings (HTF Structure)
  if (strategyConfig.showSwings && smcData.majorSwings) {
    smcData.majorSwings.forEach(swing => {
      if (swing.index >= startIndex && swing.index <= endIndex) {
        const x = (swing.index - startIndex) * candleWidth + candleWidth / 2;
        const y = priceToY(swing.price);

        // Draw a visual "Halo" or Circle around the pivot
        ctx.strokeStyle = '#FFD700'; // Gold
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(x, y, 6, 0, 2 * Math.PI);
        ctx.stroke();
      }
    });
  }

  // Draw SFP Markers
  if (smcData.signals) {
    smcData.signals.filter(s => s.strategy === 'SFP').forEach(sig => {
      if (sig.index >= startIndex && sig.index <= endIndex) {
        const x = (sig.index - startIndex) * candleWidth + candleWidth / 2;
        const y = priceToY(sig.price);

        ctx.fillStyle = '#FFFFFF';
        ctx.font = 'bold 11px Inter';
        ctx.fillText("X", x, y + (sig.type === 'buy' ? 15 : -15));
      }
    });
  }

  // ========================================================================
  // ADVANCED ICT VOL 2 VISUALIZATIONS
  // ========================================================================

  // Draw NWOG/NDOG
  if ((strategyConfig.showNWOG || strategyConfig.showNDOG) && (smcData.nwogs || smcData.ndogs)) {
    const gaps = [...(smcData.nwogs || []), ...(smcData.ndogs || [])];

    gaps.forEach(gap => {
      if (gap.endIndex >= startIndex) {
        const x1 = Math.max(0, (gap.startIndex - startIndex) * candleWidth);
        const x2 = (endIndex - startIndex + 1) * candleWidth;
        const y1 = priceToY(gap.top);
        const y2 = priceToY(gap.bottom);
        const yMid = priceToY(gap.ce50);

        ctx.fillStyle = gap.direction === 'up' ? 'rgba(38, 166, 154, 0.1)' : 'rgba(239, 83, 80, 0.1)';
        ctx.fillRect(x1, y1, x2 - x1, y2 - y1);

        ctx.strokeStyle = gap.direction === 'up' ? BULL_COLOR : BEAR_COLOR;
        ctx.lineWidth = 1;
        ctx.setLineDash([4, 4]);
        ctx.strokeRect(x1, y1, x2 - x1, y2 - y1);

        ctx.strokeStyle = 'rgba(255, 255, 255, 0.6)';
        ctx.setLineDash([2, 2]);
        ctx.beginPath();
        ctx.moveTo(x1, yMid);
        ctx.lineTo(x2, yMid);
        ctx.stroke();
        ctx.setLineDash([]);

        ctx.fillStyle = '#FFFFFF';
        ctx.font = '10px Inter';
        ctx.fillText(`${gap.type} (${gap.fillProbability}%)`, x1 + 5, y1 - 5);
      }
    });
  }

  // Draw Confluence Zones
  if (strategyConfig.showConfluenceZones && smcData.confluenceZones) {
    smcData.confluenceZones.forEach(cz => {
      if (cz.centerIndex >= startIndex && cz.centerIndex <= endIndex) {
        const x = (cz.centerIndex - startIndex) * candleWidth + candleWidth / 2;
        const y = priceToY(cz.centerPrice);
        const radius = cz.confluenceCount * 3;

        ctx.fillStyle = cz.confidenceLevel === 'super' ? 'rgba(255, 215, 0, 0.3)' : 'rgba(144, 238, 144, 0.3)';
        ctx.beginPath();
        ctx.arc(x, y, radius, 0, 2 * Math.PI);
        ctx.fill();

        ctx.strokeStyle = cz.confidenceLevel === 'super' ? '#FFD700' : '#90EE90';
        ctx.lineWidth = 2;
        ctx.stroke();

        ctx.fillStyle = cz.confidenceLevel === 'super' ? '#FFD700' : '#90EE90';
        ctx.font = 'bold 10px Inter';
        const label = cz.confidenceLevel === 'super' ? `SUPER (${cz.confluenceCount})` : `${cz.confluenceCount}`;
        ctx.fillText(label, x - 15, y - radius - 5);
      }
    });
  }


  // ===============================================
  // UMAR PUNJABI GOLD STRATEGY VISUALIZATION
  // ===============================================

  // Draw Asia Session Ranges
  if (strategyConfig.showAsiaSessions && smcData.asiaSessions) {
    ctx.fillStyle = 'rgba(128, 128, 128, 0.1)';
    ctx.strokeStyle = 'rgba(128, 128, 128, 0.4)';
    ctx.lineWidth = 1;

    smcData.asiaSessions.forEach(session => {
      // Check visibility
      if (session.endIndex >= startIndex || session.startIndex <= endIndex) {
        const x1 = Math.max((session.startIndex - startIndex) * candleWidth + candleWidth / 2, 0);
        const x2 = Math.min((session.endIndex - startIndex) * candleWidth + candleWidth / 2, ctx.canvas.width);

        // Skip if off screen
        if (x2 < 0 || x1 > ctx.canvas.width) return;

        const yTop = priceToY(session.high);
        const yBottom = priceToY(session.low);

        ctx.fillRect(x1, yTop, x2 - x1, yBottom - yTop);
        ctx.strokeRect(x1, yTop, x2 - x1, yBottom - yTop);

        // Label
        ctx.fillStyle = 'rgba(150, 150, 150, 0.8)';
        ctx.font = '10px Inter';
        ctx.fillText('Asia Session', x1 + 5, yTop - 5);
      }
    });
  }

  // Draw Pre-London Window (05:00-07:00 UTC)
  if (strategyConfig.showPreLondonWindow && smcData.preLondonWindows) {
    ctx.fillStyle = 'rgba(173, 216, 230, 0.15)'; // Light Blue

    smcData.preLondonWindows.forEach(win => {
      if (win.endIndex >= startIndex || win.startIndex <= endIndex) {
        const x1 = Math.max((win.startIndex - startIndex) * candleWidth + candleWidth / 2, 0);
        const x2 = Math.min((win.endIndex - startIndex) * candleWidth + candleWidth / 2, ctx.canvas.width);

        if (x2 < 0 || x1 > ctx.canvas.width) return;

        // Use full chart height for window shading
        ctx.fillRect(x1, 0, x2 - x1, chartHeight);

        ctx.fillStyle = 'rgba(173, 216, 230, 0.8)';
        ctx.font = '9px Inter';
        ctx.fillText('Pre-London', x1 + 2, 20);

        // Return fill style
        ctx.fillStyle = 'rgba(173, 216, 230, 0.15)';
      }
    });
  }

  // Draw London Entry Window (08:00-09:00 UTC)
  if (strategyConfig.showLondonEntryWindow && smcData.londonWindows) {
    ctx.fillStyle = 'rgba(144, 238, 144, 0.15)'; // Light Green

    smcData.londonWindows.forEach(win => {
      if (win.endIndex >= startIndex || win.startIndex <= endIndex) {
        const x1 = Math.max((win.startIndex - startIndex) * candleWidth + candleWidth / 2, 0);
        const x2 = Math.min((win.endIndex - startIndex) * candleWidth + candleWidth / 2, ctx.canvas.width);

        if (x2 < 0 || x1 > ctx.canvas.width) return;

        ctx.fillRect(x1, 0, x2 - x1, chartHeight);

        ctx.fillStyle = 'rgba(144, 238, 144, 0.8)';
        ctx.font = '9px Inter';
        ctx.fillText('London Entry', x1 + 2, 35);

        ctx.fillStyle = 'rgba(144, 238, 144, 0.15)';
      }
    });
  }

  // ===============================================
  // 200 EMA VISUALIZATION
  // ===============================================

  if (strategyConfig.show200EMA && smcData.ema200 && smcData.ema200.length > 0) {
    ctx.strokeStyle = '#0000FF'; // Blue
    ctx.lineWidth = 2;
    ctx.beginPath();

    let started = false;

    // Iterate through visible range to draw lines
    for (let i = Math.max(0, startIndex - 1); i <= Math.min(smcData.ema200.length - 1, endIndex + 1); i++) {
      const point = smcData.ema200.find(p => p.index === i);
      if (point) {
        const x = (point.index - startIndex) * candleWidth + candleWidth / 2;
        const y = priceToY(point.value);

        if (!started) {
          ctx.moveTo(x, y);
          started = true;
        } else {
          ctx.lineTo(x, y);
        }
      }
    }

    ctx.stroke();

    // Label for EMA at the last visible point
    const lastPoint = smcData.ema200.find(p => p.index === endIndex);
    if (lastPoint) {
      const x = (lastPoint.index - startIndex) * candleWidth + candleWidth / 2;
      const y = priceToY(lastPoint.value);
      ctx.fillStyle = '#0000FF';
      ctx.fillText('200 EMA', x + 5, y);
    }
  }
}




function getNicePriceLevels(min, max) {
  if (min === max || !isFinite(min) || !isFinite(max)) return [min];
  const range = max - min;
  const numTicks = 8;
  const roughStep = range / numTicks;
  if (roughStep === 0) return [min];

  const magnitude = Math.pow(10, Math.floor(Math.log10(roughStep)));
  const residual = roughStep / magnitude;

  let step;
  if (residual > 5) step = 10 * magnitude;
  else if (residual > 2) step = 5 * magnitude;
  else if (residual > 1) step = 2 * magnitude;
  else step = magnitude;

  const start = Math.floor(min / step) * step;

  const levels = [];
  for (let i = 0; i < numTicks * 2; i++) {
    const level = start + i * step;
    if (level > max + step) break;
    if (level >= min - step) levels.push(level);
  }
  return levels;
}

function getDecimalPlaces(num) {
  if (!isFinite(num)) return 2;
  if (Math.floor(num) === num) return 2;
  const str = String(num);
  const parts = str.split('.');
  if (parts.length < 2) return 2;
  return Math.max(2, Math.min(5, parts[1].length));
}
