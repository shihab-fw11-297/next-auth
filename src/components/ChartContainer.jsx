// @ts-nocheck
"use client"
import React, { useState, useEffect, useCallback, useRef, useMemo } from 'react';
import { Card, CardContent, CardHeader, CardFooter } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { CanvasChart } from './CanvasChart';
import { StrategySignals } from './StrategySignals';
import { Skeleton } from '@/components/ui/skeleton';
import { AlertCircle, ZoomIn, ZoomOut, RefreshCcw } from 'lucide-react';
import { fetchCandles } from '@/lib/finage';
import { formatDateForAPI } from '@/lib/dateHelpers';
import { useToast } from '@/hooks/use-toast';
import { analyzeSMC } from '@/lib/smc';
import { useStrategy } from '@/contexts/StrategyContext';

export function ChartContainer({
    chartId,
    initialTimeframe,
    symbol,
    dateRange,
    refreshKey
}) {
    const [timeframe, setTimeframe] = useState(initialTimeframe);
    const [candles, setCandles] = useState([]);
    const [smcData, setSmcData] = useState(null);
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState(null);
    const { toast } = useToast();
    const chartRef = useRef();
    const { config: strategyConfig } = useStrategy();

    useEffect(() => {
        setTimeframe(initialTimeframe);
    }, [initialTimeframe]);

    // Analyze candles whenever they change
    useEffect(() => {
        if (candles && candles.length > 0) {
            const analysis = analyzeSMC(candles, symbol);
            setSmcData(analysis);
        } else {
            setSmcData(null);
        }
    }, [candles, symbol]);


    const fetchData = useCallback(async (currentSymbol, currentTf, currentRange) => {
        if (!currentRange.from || !currentRange.to) return;

        setIsLoading(true);
        setError(null);
        try {
            const startDate = formatDateForAPI(currentRange.from);
            const endDate = formatDateForAPI(currentRange.to);
            const data = await fetchCandles(currentSymbol, currentTf, startDate, endDate);

            if (data.results) {
                const formattedCandles = data.results.map(c => ({
                    timestamp: c.t,
                    open: c.o,
                    high: c.h,
                    low: c.l,
                    close: c.c,
                })).sort((a, b) => a.timestamp - b.timestamp);
                setCandles(formattedCandles);
            } else {
                setCandles([]);
                toast({
                    title: `No data for ${currentTf}`,
                    description: `No candle data was returned for ${currentSymbol}.`,
                });
            }

            if (data.resultsCount >= 5000) {
                toast({
                    title: "Large Data Request",
                    description: `Timeframe ${currentTf} received ${data.resultsCount} candles. Data may be truncated.`,
                });
            }

        } catch (reason) {
            console.error(`Failed to fetch data for timeframe ${currentTf}:`, reason);
            setError(reason.message || 'Failed to load chart data.');
            setCandles([]); // Clear candles on error
            toast({
                variant: "destructive",
                title: `Error for ${currentTf}`,
                description: reason.message || 'Failed to load chart data.',
            });
        } finally {
            setIsLoading(false);
        }
    }, [toast]);

    useEffect(() => {
        fetchData(symbol, timeframe, dateRange);
    }, [symbol, timeframe, dateRange, refreshKey, fetchData]);

    const handleZoomIn = () => chartRef.current?.zoomIn();
    const handleZoomOut = () => chartRef.current?.zoomOut();
    const handleReset = () => chartRef.current?.resetView();

    const isDataAvailable = candles && candles.length > 0;

    // Filter signals based on strategy config
    const filteredSignals = useMemo(() => {
        if (!smcData?.signals) return [];

        return smcData.signals.filter(signal => {
            const strategy = signal.strategy;

            // Map strategy names to config keys
            if (strategy === 'Silver Bullet') return strategyConfig.showSilverBullet;
            if (strategy === 'AMD Power of 3') return strategyConfig.showAMDPattern;
            if (strategy === 'Turtle Soup') return strategyConfig.showTurtleSoup;
            if (strategy === 'SFP') return strategyConfig.showSwingFailure;

            // Vol 2 strategies
            if (strategy.includes('Gap Fill') || strategy === 'NWOG Gap Fill' || strategy === 'NDOG Gap Fill') {
                return strategy.includes('NWOG') ? strategyConfig.showNWOG : strategyConfig.showNDOG;
            }
            if (strategy === 'Confluence Zone') return strategyConfig.showConfluenceZones;
            if (strategy === 'Trendline Reversal') return strategyConfig.showTrendlineLiquidity;
            if (strategy === 'BPR Continuation') return strategyConfig.showBPR;
            if (strategy.includes('OPR Breakout')) return strategyConfig.showOPR;
            if (strategy === 'Institutional Candle') return strategyConfig.showInstitutionalCandles;
            if (strategy === '2022 Model') return strategyConfig.show2022Model;

            // Umar Punjabi
            if (strategy === 'Umar Punjabi Gold') return strategyConfig.showUmarPunjabi;

            // 200 EMA Polarity
            if (strategy === '200 EMA Polarity') return strategyConfig.show200EMA;

            // Default: show if no specific toggle (for backward compatibility)
            return true;
        });
    }, [smcData?.signals, strategyConfig]);

    // Create filtered SMC data
    const filteredSmcData = useMemo(() => {
        if (!smcData) return null;
        return {
            ...smcData,
            signals: filteredSignals
        };
    }, [smcData, filteredSignals]);

    return (
        <div className="space-y-4">
            <Card className="h-[550px] flex flex-col">
                <CardHeader className="py-3 px-4 flex-row items-center justify-between border-b">
                    <div className="font-semibold text-sm">
                        {symbol} - {timeframe}
                    </div>
                </CardHeader>
                <CardContent className="flex-grow p-0 relative">
                    {isLoading && (
                        <div className="absolute inset-0 flex items-center justify-center p-2">
                            <Skeleton className="w-full h-full" />
                        </div>
                    )}

                    {!isLoading && error && (
                        <div className="absolute inset-0 flex flex-col items-center justify-center text-destructive">
                            <AlertCircle className="h-12 w-12 mb-4" />
                            <p className="font-semibold">Error loading data</p>
                            <p className="text-sm">{error}</p>
                            <Button variant="outline" size="sm" onClick={() => fetchData(symbol, timeframe, dateRange)} className="mt-4">Retry</Button>
                        </div>
                    )}

                    {!isLoading && !error && !isDataAvailable && (
                        <div className="absolute inset-0 flex items-center justify-center text-muted-foreground">
                            <p>No data available for this symbol and timeframe.</p>
                        </div>
                    )}

                    {isDataAvailable && (
                        <CanvasChart
                            ref={chartRef}
                            candles={candles}
                            timeframe={timeframe}
                            smcData={filteredSmcData}
                            strategyConfig={strategyConfig}
                        />
                    )}
                </CardContent>
                <CardFooter className="py-2 px-4 flex justify-end gap-2 border-t">
                    <Button variant="ghost" size="icon" onClick={handleZoomOut} aria-label="Zoom Out" disabled={!isDataAvailable}>
                        <ZoomOut className="h-4 w-4" />
                    </Button>
                    <Button variant="ghost" size="icon" onClick={handleZoomIn} aria-label="Zoom In" disabled={!isDataAvailable}>
                        <ZoomIn className="h-4 w-4" />
                    </Button>
                    <Button variant="ghost" size="icon" onClick={handleReset} aria-label="Reset View" disabled={!isDataAvailable}>
                        <RefreshCcw className="h-4 w-4" />
                    </Button>
                </CardFooter>
            </Card>

            {isDataAvailable && filteredSmcData && (
                <StrategySignals smcData={filteredSmcData} currentPrice={candles[candles.length - 1].close} />
            )}
        </div>
    );
}
