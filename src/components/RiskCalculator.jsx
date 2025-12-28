"use client";
import React, { useState, useEffect } from 'react';

const RiskCalculator = () => {
  const [balance, setBalance] = useState(10000);
  const [riskPercent, setRiskPercent] = useState(1.0);
  const [stopLossPips, setStopLossPips] = useState(10);
  const [pair, setPair] = useState('EURUSD');
  const [results, setResults] = useState(null);

  // Standard lot values per pip for standard pairs (approximate)
  // For precise calc, we'd need live exchange rates, but this is a close approximation for major pairs
  const PIP_VALUES = {
    'EURUSD': 10,
    'GBPUSD': 10,
    'USDJPY': 9.09, // Changes with price
    'AUDUSD': 10,
    'USDCAD': 7.5,
    'XAUUSD': 10, // Gold 1 pip = $10 on standard lot? Varies heavily by broker. Usually 0.10 moves. 
                  // Let's assume standard Forex pip definition for simplicity or user manual input.
  };

  const calculateRisk = () => {
    const riskAmount = balance * (riskPercent / 100);
    // Formula: LotSize = RiskAmount / (SL_Pips * PipValue)
    // Assuming 1 Standard Lot = $10 per pip for EURUSD
    
    // Default to $10 per pip if unknown (Standard Lot)
    const pipValueStandard = PIP_VALUES[pair] || 10; 
    
    const lots = riskAmount / (stopLossPips * pipValueStandard); // This is standard lots
    const units = lots * 100000;

    setResults({
      riskAmount: riskAmount.toFixed(2),
      lots: lots.toFixed(2),
      units: Math.round(units).toLocaleString()
    });
  };

  useEffect(() => {
    calculateRisk();
  }, [balance, riskPercent, stopLossPips, pair]);

  return (
    <div className="p-4 bg-gray-900 rounded-lg border border-gray-700 text-sm font-sans">
      <h3 className="text-gold font-bold mb-4 uppercase tracking-wider text-xs border-b border-gray-700 pb-2">Risk Calculator</h3>
      
      <div className="space-y-3">
        <div>
          <label className="block text-gray-400 text-xs mb-1">Account Balance ($)</label>
          <input 
            type="number" 
            value={balance}
            onChange={(e) => setBalance(parseFloat(e.target.value) || 0)}
            className="w-full bg-gray-800 border border-gray-600 rounded px-2 py-1 text-white focus:border-blue-500 outline-none"
          />
        </div>

        <div className="flex gap-2">
          <div className="flex-1">
            <label className="block text-gray-400 text-xs mb-1">Risk (%)</label>
            <input 
              type="number" 
              step="0.1"
              value={riskPercent}
              onChange={(e) => setRiskPercent(parseFloat(e.target.value) || 0)}
              className="w-full bg-gray-800 border border-gray-600 rounded px-2 py-1 text-white outline-none"
            />
          </div>
          <div className="flex-1">
             <label className="block text-gray-400 text-xs mb-1">SL (Pips)</label>
            <input 
              type="number" 
              value={stopLossPips}
              onChange={(e) => setStopLossPips(parseFloat(e.target.value) || 0)}
              className="w-full bg-gray-800 border border-gray-600 rounded px-2 py-1 text-white outline-none"
            />
          </div>
        </div>

        {results && (
          <div className="mt-4 bg-gray-800 p-3 rounded border border-gray-600">
            <div className="flex justify-between mb-1">
              <span className="text-gray-400">Risk ($):</span>
              <span className="text-red-400 font-bold">${results.riskAmount}</span>
            </div>
            <div className="flex justify-between mb-1">
              <span className="text-gray-400">Position (Lots):</span>
              <span className="text-blue-400 font-bold">{results.lots}</span>
            </div>
             <div className="flex justify-between">
              <span className="text-gray-400">Units:</span>
              <span className="text-gray-300">{results.units}</span>
            </div>
          </div>
        )}
        
        <div className="text-[10px] text-gray-500 italic mt-2 text-center">
            *Approximate values for Standard Lots ($10/pip).
        </div>
      </div>
    </div>
  );
};

export default RiskCalculator;
