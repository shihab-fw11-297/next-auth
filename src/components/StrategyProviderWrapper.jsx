"use client";
import { StrategyProvider } from '@/contexts/StrategyContext';

export function StrategyProviderWrapper({ children }) {
    return (
        <StrategyProvider>
            {children}
        </StrategyProvider>
    );
}
