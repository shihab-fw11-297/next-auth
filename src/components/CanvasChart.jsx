// @ts-nocheck
"use client";
import React, { useRef, useEffect, useState, useImperativeHandle, forwardRef, useCallback } from 'react';
import { drawGrid, drawAxes, drawCandles, drawCrosshair, drawTooltip, drawSMC } from '@/lib/chartHelpers';

const Y_AXIS_WIDTH = 80;
const X_AXIS_HEIGHT = 30;
const MIN_ZOOM = 20;
const MAX_ZOOM_FACTOR = 1000;

const CanvasChart = forwardRef(({ candles, timeframe, smcData, strategyConfig }, ref) => {
    const canvasRef = useRef(null);
    const animationFrameId = useRef();
    const [panOffset, setPanOffset] = useState(0);
    const [zoom, setZoom] = useState(100);
    const [mousePosition, setMousePosition] = useState(null);
    const [isDragging, setIsDragging] = useState(false);
    const [dragStart, setDragStart] = useState(null);
    const [dimensions, setDimensions] = useState({ width: 0, height: 0 });

    useImperativeHandle(ref, () => ({
        zoomIn: () => setZoom(prev => Math.max(MIN_ZOOM, prev / 1.5)),
        zoomOut: () => setZoom(prev => Math.min(MAX_ZOOM_FACTOR, prev * 1.5)),
        resetView: () => {
            setZoom(100);
            setPanOffset(0);
        }
    }));

    useEffect(() => {
        const canvas = canvasRef.current;
        const parent = canvas.parentElement;
        const resizeObserver = new ResizeObserver(entries => {
            if (entries.length > 0) {
                const { width, height } = entries[0].contentRect;
                setDimensions({ width, height });
            }
        });
        if (parent) resizeObserver.observe(parent);
        return () => resizeObserver.disconnect();
    }, []);

    useEffect(() => {
        setPanOffset(0);
        setZoom(100);
    }, [candles]);

    const drawChart = useCallback(() => {
        const canvas = canvasRef.current;
        if (!canvas) return;
        const ctx = canvas.getContext('2d');
        const dpr = window.devicePixelRatio || 1;

        const { width, height } = dimensions;

        if (canvas.width !== width * dpr || canvas.height !== height * dpr) {
            canvas.width = width * dpr;
            canvas.height = height * dpr;
            canvas.style.width = `${width}px`;
            canvas.style.height = `${height}px`;
            ctx.scale(dpr, dpr);
        }

        ctx.clearRect(0, 0, width, height);

        const chartWidth = width - Y_AXIS_WIDTH;
        const chartHeight = height - X_AXIS_HEIGHT;

        if (candles.length === 0 || chartWidth <= 0 || chartHeight <= 0) return;

        const numCandles = Math.floor(zoom);
        const startIndex = Math.max(0, candles.length - numCandles - Math.floor(panOffset));
        const endIndex = Math.min(candles.length, startIndex + numCandles);
        const visibleCandles = candles.slice(startIndex, endIndex);

        if (visibleCandles.length === 0) return;

        const minPrice = Math.min(...visibleCandles.map(c => c.low));
        const maxPrice = Math.max(...visibleCandles.map(c => c.high));
        const priceRange = maxPrice - minPrice;

        const priceToY = (price) => chartHeight * (1 - (price - minPrice) / priceRange);
        priceToY.minPrice = minPrice;
        priceToY.maxPrice = maxPrice;

        const yToPrice = (y) => maxPrice - (y / chartHeight) * priceRange;

        const candleWidth = chartWidth / numCandles;
        const xToCandleIndex = (x) => {
            const indexInVisible = Math.floor(x / candleWidth);
            return {
                candle: visibleCandles[indexInVisible],
                visibleIndex: indexInVisible,
            };
        };

        ctx.save();
        drawGrid(ctx, chartWidth, chartHeight, priceToY);

        // Draw SMC Overlays (Behind candles)
        if (smcData) {
            drawSMC(ctx, smcData, startIndex, endIndex, chartHeight, priceToY, candleWidth, strategyConfig || {});
        }

        drawAxes(ctx, width, height, chartWidth, chartHeight, visibleCandles, timeframe, priceToY, candleWidth);
        drawCandles(ctx, visibleCandles, chartHeight, priceToY, candleWidth);

        if (mousePosition) {
            const activeCandleData = xToCandleIndex(mousePosition.x);
            drawCrosshair(ctx, chartWidth, chartHeight, mousePosition);
            drawTooltip(ctx, width, height, mousePosition, activeCandleData?.candle, yToPrice);
        }

        ctx.restore();

    }, [candles, panOffset, zoom, mousePosition, dimensions, timeframe, smcData, strategyConfig]);


    useEffect(() => {
        animationFrameId.current = requestAnimationFrame(drawChart);
        return () => cancelAnimationFrame(animationFrameId.current);
    }, [drawChart]);

    const handleMouseMove = (e) => {
        const rect = e.currentTarget.getBoundingClientRect();
        const x = e.clientX - rect.left;
        const y = e.clientY - rect.top;
        if (x >= 0 && x <= dimensions.width - Y_AXIS_WIDTH && y >= 0 && y <= dimensions.height - X_AXIS_HEIGHT) {
            setMousePosition({ x, y });
        } else {
            setMousePosition(null);
        }

        if (isDragging) {
            const dx = e.clientX - dragStart.x;
            const candleWidth = (dimensions.width - Y_AXIS_WIDTH) / zoom;
            const panChange = dx / candleWidth;
            setPanOffset(Math.min(candles.length - zoom, dragStart.panOffset - panChange));
        }
    };

    const handleMouseLeave = () => {
        setMousePosition(null);
        setIsDragging(false);
    };

    const handleWheel = (e) => {
        e.preventDefault();
        const zoomFactor = e.deltaY > 0 ? 1.2 : 1 / 1.2;
        const newZoom = Math.max(MIN_ZOOM, Math.min(MAX_ZOOM_FACTOR, zoom * zoomFactor));

        if (mousePosition) {
            const chartWidth = dimensions.width - Y_AXIS_WIDTH;
            const mouseXAsRatio = mousePosition.x / chartWidth;
            const newPan = panOffset + (zoom - newZoom) * mouseXAsRatio;
            setPanOffset(newPan);
        }
        setZoom(newZoom);
    };

    const handleMouseDown = (e) => {
        setIsDragging(true);
        setDragStart({ x: e.clientX, panOffset });
    };

    const handleMouseUp = () => {
        setIsDragging(false);
        setDragStart(null);
    };

    return (
        <div className="w-full h-full cursor-crosshair" onWheel={handleWheel}>
            <canvas
                ref={canvasRef}
                onMouseMove={handleMouseMove}
                onMouseLeave={handleMouseLeave}
                onMouseDown={handleMouseDown}
                onMouseUp={handleMouseUp}
            />
        </div>
    );
});
CanvasChart.displayName = "CanvasChart";
export { CanvasChart };
